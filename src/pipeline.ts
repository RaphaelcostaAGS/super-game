/**
 * Pipeline de ponta a ponta do motor IA Radar:
 *   radar (escolhe notícia) -> carrossel (8 cards) -> export (8 PNGs) -> legenda.
 *
 * Salva tudo em output/<AAAA-MM-DD>/: card-01..08.png, legenda.txt, carousel.html
 * e meta.json (notícia escolhida + reservas + motivo, pra auditoria).
 *
 * É a "camada de orquestração" — chama core (motor) e render (apresentação), que
 * permanecem desacoplados. Um dashboard futuro chamaria estas mesmas funções.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { loadNiche, todayDir } from "./core/config.js";
import { runRadar, type RadarOptions } from "./core/radar.js";
import { generateCarousel } from "./core/carousel.js";
import { generateCaption } from "./core/caption.js";
import { exportCarousel } from "./render/export.js";

export interface PipelineOptions extends RadarOptions {
  outRoot?: string;
}

export interface PipelineResult {
  outDir: string;
  pngFiles: string[];
  captionPath: string;
  newsTitle: string;
}

export async function runPipeline(
  nicheId: string,
  opts: PipelineOptions = {},
): Promise<PipelineResult> {
  const outRoot = opts.outRoot ?? "output";
  const niche = await loadNiche(nicheId);
  const dateDir = todayDir();

  console.log(`\n📡 Radar (${niche.name}) — lendo feeds e ranqueando...`);
  const radar = await runRadar(niche, opts);
  console.log(`   ✓ Escolhida: "${radar.chosen.title}"`);
  console.log(`     ${radar.reason}`);
  console.log(`     Fonte: ${radar.chosen.source} — ${radar.chosen.link}`);

  console.log(`\n📝 Gerando os ${niche.carousel.cardCount} cards...`);
  const carousel = await generateCarousel(radar.chosen, niche);
  console.log(`   ✓ Cards prontos.`);

  console.log(`\n🖼️  Renderizando PNGs com Playwright...`);
  const exp = await exportCarousel(carousel, niche, outRoot, dateDir);
  console.log(`   ✓ ${exp.files.length} PNGs em ${exp.outDir}`);

  console.log(`\n✍️  Escrevendo a legenda...`);
  const caption = await generateCaption(carousel, niche);
  const captionPath = path.join(exp.outDir, "legenda.txt");
  await writeFile(captionPath, caption, "utf8");
  console.log(`   ✓ legenda.txt salva.`);

  // auditoria: o que o radar viu e decidiu
  const meta = {
    generatedAt: new Date().toISOString(),
    niche: niche.id,
    chosen: radar.chosen,
    runnersUp: radar.runnersUp,
    reason: radar.reason,
    cards: carousel.cards,
  };
  await writeFile(
    path.join(exp.outDir, "meta.json"),
    JSON.stringify(meta, null, 2),
    "utf8",
  );

  return {
    outDir: exp.outDir,
    pngFiles: exp.files,
    captionPath,
    newsTitle: radar.chosen.title,
  };
}
