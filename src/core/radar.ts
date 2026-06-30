/**
 * Radar: lê a fonte de notícias, junta os itens recentes (janela de horas),
 * deduplica (na fonte) e usa a Anthropic pra ranquear por relevância pro nicho +
 * potencial de viralizar, escolhendo a melhor (top 1) com reservas (top 3).
 */
import type { NewsItem, NicheConfig, RadarResult } from "../types.js";
import { createSource } from "./sources/index.js";
import { generateJson } from "../llm/anthropic.js";

const SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    chosenIndex: { type: "integer", description: "Índice (0-based) da MELHOR notícia." },
    runnerUpIndexes: {
      type: "array",
      items: { type: "integer" },
      description: "Índices das 2-3 reservas, da melhor pra pior.",
    },
    reason: { type: "string", description: "1-2 frases: por que a escolhida vence." },
  },
  required: ["chosenIndex", "runnerUpIndexes", "reason"],
};

interface RankResponse {
  chosenIndex: number;
  runnerUpIndexes: number[];
  reason: string;
}

function buildPrompt(items: NewsItem[], niche: NicheConfig): string {
  const list = items
    .map(
      (it, i) =>
        `[${i}] (${it.source}) ${it.title}\n    ${it.summary.slice(0, 220)}`,
    )
    .join("\n");

  return `Marca: ${niche.brand.handle} — nicho de ${niche.name}, público dono de negócio / social media, em ${niche.language}.

Abaixo, notícias candidatas das últimas horas. Escolha a MELHOR pra virar um carrossel viral HOJE, ponderando:
1. Relevância direta pro nicho de ${niche.name} (e pra quem vende/faz marketing).
2. Potencial de viralizar: novidade, número marcante, gancho forte, utilidade prática.
3. Evite notícia velha, institucional sem ângulo, ou fora do nicho.

CANDIDATAS:
${list}

Devolva o índice da escolhida, 2-3 reservas (em ordem), e o motivo da escolhida.`;
}

export interface RadarOptions {
  /** Janela de tempo em horas (default 48). */
  sinceHours?: number;
  /** Máximo de candidatas enviadas pro ranqueio (controla custo). */
  maxCandidates?: number;
}

export async function runRadar(
  niche: NicheConfig,
  opts: RadarOptions = {},
): Promise<RadarResult> {
  const sinceHours = opts.sinceHours ?? 48;
  const maxCandidates = opts.maxCandidates ?? 30;

  const source = createSource(niche);
  const all = await source.fetchRecent(sinceHours);
  if (all.length === 0) {
    throw new Error(
      `Nenhuma notícia encontrada nas últimas ${sinceHours}h. Verifique os feeds em niches/${niche.id}.json.`,
    );
  }

  const candidates = all.slice(0, maxCandidates);
  const rank = await generateJson<RankResponse>({
    system:
      "Você é editor-chefe de uma marca de marketing digital, faro afiado pra o que viraliza. Responde no formato estruturado pedido.",
    user: buildPrompt(candidates, niche),
    schema: SCHEMA,
    maxTokens: 1000,
  });

  const at = (i: number) => candidates[i];
  const chosen = at(rank.chosenIndex) ?? candidates[0];
  const runnersUp = rank.runnerUpIndexes
    .map(at)
    .filter((x): x is NewsItem => Boolean(x))
    .slice(0, 3);

  return { chosen, runnersUp, reason: rank.reason };
}
