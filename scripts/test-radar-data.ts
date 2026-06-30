/**
 * Teste manual da camada de DADOS do radar (sem Anthropic, sem chave):
 * lê os feeds do nicho, junta as últimas 48h, deduplica e mostra o que achou.
 * Útil pra validar os feeds antes de gastar API. Rode: npx tsx scripts/test-radar-data.ts
 */
import { loadNiche } from "../src/core/config.js";
import { createSource } from "../src/core/sources/index.js";

async function main() {
  const niche = await loadNiche("marketing-digital");
  console.log(`Feeds configurados: ${niche.feeds.map((f) => f.name).join(", ")}`);
  const source = createSource(niche);
  const items = await source.fetchRecent(48);
  console.log(`\n${items.length} itens recentes (últimas 48h, já deduplicados):\n`);
  for (const it of items.slice(0, 15)) {
    console.log(`• [${it.source}] ${it.title}`);
    console.log(`    ${it.publishedAt ?? "sem data"} — ${it.link}`);
  }
}

main().catch((e) => {
  console.error("Falhou:", e.message);
  process.exit(1);
});
