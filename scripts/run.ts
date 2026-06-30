/**
 * `npm run radar` — comando único que roda o motor inteiro de ponta a ponta:
 * radar -> carrossel -> export -> legenda. Saída: 8 PNGs + legenda.txt prontos
 * pra postar em output/<AAAA-MM-DD>/.
 *
 * Nicho ativo via env NICHE (default: marketing-digital).
 * Requer ANTHROPIC_API_KEY no .env.
 */
import "dotenv/config";
import { runPipeline } from "../src/pipeline.js";

async function main() {
  const nicheId = process.env.NICHE || "marketing-digital";
  console.log(`\n🚀 IA Radar — gerando o post de hoje (nicho: ${nicheId})`);

  const res = await runPipeline(nicheId);

  console.log(`\n✅ Pronto! Tudo em: ${res.outDir}`);
  console.log(`   • ${res.pngFiles.length} PNGs (card-01..${String(res.pngFiles.length).padStart(2, "0")}.png)`);
  console.log(`   • legenda.txt`);
  console.log(`\n   Notícia do dia: "${res.newsTitle}"`);
  console.log(`   É só revisar e postar. 🎯\n`);
}

main().catch((err) => {
  console.error(`\n✗ Falhou: ${err.message}\n`);
  process.exit(1);
});
