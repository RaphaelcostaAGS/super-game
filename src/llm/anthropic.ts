/**
 * Wrapper fino da API da Anthropic.
 *
 * Centraliza modelo, autenticação e o padrão de "saída estruturada": em vez de
 * pedir pro modelo "responder só JSON" e torcer, usamos output_config.format com
 * um JSON Schema — a API garante que a resposta é JSON válido conforme o schema.
 *
 * A chave vem de ANTHROPIC_API_KEY (.env, gitignored). O modelo é configurável
 * via ANTHROPIC_MODEL; default no melhor modelo pra copywriting PT-BR.
 */
import Anthropic from "@anthropic-ai/sdk";

const DEFAULT_MODEL = "claude-opus-4-8";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY não definida. Copie .env.example para .env e cole sua chave da Anthropic.",
    );
  }
  if (!client) client = new Anthropic();
  return client;
}

export function getModel(): string {
  return process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
}

/** JSON Schema (subset suportado por structured outputs). */
export type JsonSchema = Record<string, unknown>;

export interface GenerateJsonParams {
  system: string;
  user: string;
  schema: JsonSchema;
  /** Teto de tokens de saída (default suficiente pros nossos JSONs). */
  maxTokens?: number;
}

/**
 * Pede ao modelo uma resposta que casa exatamente com `schema` e devolve já
 * parseada. Lança erro claro se a chave faltar ou o modelo recusar.
 */
export async function generateJson<T>(params: GenerateJsonParams): Promise<T> {
  const anthropic = getClient();
  const res = await anthropic.messages.create({
    model: getModel(),
    max_tokens: params.maxTokens ?? 8000,
    system: params.system,
    messages: [{ role: "user", content: params.user }],
    output_config: {
      format: { type: "json_schema", schema: params.schema },
    },
  });

  if (res.stop_reason === "refusal") {
    throw new Error("A Anthropic recusou a geração (stop_reason: refusal).");
  }

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Resposta não é JSON válido:\n${text.slice(0, 500)}`);
  }
}
