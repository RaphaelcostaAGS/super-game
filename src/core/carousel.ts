/**
 * Gerador de carrossel: a partir da notícia + perfil de voz do nicho, a Anthropic
 * escreve o conteúdo dos N cards seguindo o arco narrativo configurado
 * (ARRASTA -> ... -> BORA?). Saída estruturada (garantida pelo JSON Schema).
 */
import type { Carousel, CarouselCard, NewsItem, NicheConfig } from "../types.js";
import { generateJson } from "../llm/anthropic.js";

interface CardsResponse {
  cards: Array<{ n: number; label: string; title: string; body: string; highlight: string }>;
}

function buildSchema(niche: NicheConfig): Record<string, unknown> {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      cards: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            n: { type: "integer", description: "Número do card, 1 a N." },
            label: { type: "string", description: "Rótulo do topo (ex: ARRASTA)." },
            title: { type: "string", description: "Título grande do card. Curto e de impacto." },
            body: { type: "string", description: "Corpo de apoio. Pode ser vazio." },
            highlight: {
              type: "string",
              description:
                "Trecho EXATO do título a destacar em cor de acento. String vazia se não quiser destaque.",
            },
          },
          required: ["n", "label", "title", "body", "highlight"],
        },
      },
    },
    required: ["cards"],
  };
}

function buildPrompt(news: NewsItem, niche: NicheConfig): string {
  const arc = niche.carousel.arc
    .map((s) => `  ${String(s.n).padStart(2, "0")} ${s.label} — ${s.intent}`)
    .join("\n");
  const examples = niche.voice.examples.map((e, i) => `  ${i + 1}. "${e}"`).join("\n");

  return `Você é o ghostwriter da marca ${niche.brand.handle} (${niche.brand.name}), nicho de ${niche.name}, conteúdo em ${niche.language}.

PERFIL DE VOZ DA MARCA:
${niche.voice.description}

EXEMPLOS DE POSTS NESSE TOM:
${examples}

NOTÍCIA DE HOJE (base do carrossel):
- Título: ${news.title}
- Resumo: ${news.summary}
- Fonte: ${news.source}

TAREFA:
Escreva o conteúdo de um carrossel de ${niche.carousel.cardCount} cards pro Instagram, seguindo EXATAMENTE este arco narrativo (um card por etapa, na ordem, com o label indicado):
${arc}

REGRAS:
- Tom 100% no perfil de voz acima. Português do Brasil, direto, pra dono de negócio / social media.
- 'title': curto e de impacto (cabe grande na tela). Evite títulos longos que quebrariam em muitas linhas.
- 'body': 1-2 frases de apoio. Pode ser vazio quando o título já se basta.
- O card 03 (O DADO) deve ter no 'title' um número/percentual grande e marcante (ex: "73%", "3x", "R$2,4 bi"); o 'body' explica o número.
- O último card (BORA?) deve chamar pra seguir ${niche.brand.handle} e salvar o post.
- 'highlight': escolha 1 trecho curto do próprio 'title' (palavra-chave) pra destacar na cor de acento — copie o trecho EXATAMENTE como aparece no title. Use "" se não fizer sentido destacar.
- Nada de inventar dados absurdos: se não souber um número exato, use uma estimativa plausível e redonda, sem citar fonte falsa.`;
}

export async function generateCarousel(
  news: NewsItem,
  niche: NicheConfig,
): Promise<Carousel> {
  const res = await generateJson<CardsResponse>({
    system:
      "Você escreve carrosséis virais de Instagram no tom exato da marca. Responde sempre no formato estruturado pedido.",
    user: buildPrompt(news, niche),
    schema: buildSchema(niche),
    maxTokens: 4000,
  });

  const cards: CarouselCard[] = res.cards
    .sort((a, b) => a.n - b.n)
    .map((c) => ({
      n: c.n,
      label: c.label,
      title: c.title,
      body: c.body,
      highlight: c.highlight || undefined,
    }));

  return { news, cards };
}
