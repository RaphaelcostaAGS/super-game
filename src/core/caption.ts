/**
 * Gerador de legenda: a Anthropic escreve a legenda pronta pra postar, no tom de
 * voz da marca, + hashtags. Usada pelo pipeline pra salvar legenda.txt.
 */
import type { Carousel, NicheConfig } from "../types.js";
import { generateJson } from "../llm/anthropic.js";

interface CaptionResponse {
  caption: string;
  hashtags: string[];
}

const SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    caption: {
      type: "string",
      description: "Legenda pronta pra postar, no tom da marca, com quebras de linha.",
    },
    hashtags: {
      type: "array",
      items: { type: "string", description: "Hashtag começando com #." },
      description: "8 a 15 hashtags relevantes do nicho.",
    },
  },
  required: ["caption", "hashtags"],
};

function buildPrompt(carousel: Carousel, niche: NicheConfig): string {
  const resumoCards = carousel.cards
    .map((c) => `  ${String(c.n).padStart(2, "0")} ${c.label}: ${c.title}`)
    .join("\n");

  return `Você é o ghostwriter de ${niche.brand.handle} (${niche.brand.name}), nicho de ${niche.name}, em ${niche.language}.

PERFIL DE VOZ:
${niche.voice.description}

O CARROSSEL DE HOJE (já criado) cobre estes cards:
${resumoCards}

NOTÍCIA-BASE: ${carousel.news.title}

TAREFA:
Escreva a LEGENDA do post desse carrossel, pronta pra colar no Instagram.
REGRAS:
- 100% no tom de voz da marca. Português do Brasil.
- Comece com um gancho forte na 1ª linha (é o que aparece antes do "...mais").
- Desenvolva o porquê de importar e termine com um CTA pra salvar o post e seguir ${niche.brand.handle}.
- Tamanho de legenda de Instagram (nem curto demais, nem textão). Use quebras de linha pra respirar.
- NÃO repita os cards palavra por palavra; complemente.
- As hashtags vêm separadas no campo 'hashtags' (não jogue elas no meio da legenda).`;
}

export async function generateCaption(
  carousel: Carousel,
  niche: NicheConfig,
): Promise<string> {
  const res = await generateJson<CaptionResponse>({
    system:
      "Você escreve legendas de Instagram que convertem, no tom exato da marca. Responde no formato estruturado pedido.",
    user: buildPrompt(carousel, niche),
    schema: SCHEMA,
    maxTokens: 2000,
  });

  const tags = res.hashtags
    .map((h) => (h.startsWith("#") ? h : `#${h}`))
    .join(" ");
  return `${res.caption.trim()}\n\n${tags}\n`;
}
