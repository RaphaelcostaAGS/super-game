/**
 * Export: abre o HTML do carrossel no Chromium (headless via Playwright) e salva
 * cada card como PNG 1080x1350 em output/<AAAA-MM-DD>/.
 *
 * Custo ZERO de API de imagem — os cards são HTML/CSS "fotografados".
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import type { Carousel, NicheConfig } from "../types.js";
import { renderCarouselHtml } from "./template.js";

/**
 * Em alguns ambientes (ex: execução remota) o Chromium já vem pré-instalado e a
 * versão do pacote playwright pode não bater com o download automático. Se houver
 * um binário apontado por PLAYWRIGHT_CHROMIUM_PATH (ou o symlink padrão do ambiente),
 * usamos ele; senão, deixamos o Playwright resolver normalmente (`npx playwright install`).
 */
function resolveChromiumPath(): string | undefined {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_PATH,
    process.env.PLAYWRIGHT_BROWSERS_PATH
      ? path.join(process.env.PLAYWRIGHT_BROWSERS_PATH, "chromium")
      : undefined,
  ].filter(Boolean) as string[];
  return candidates.find((p) => existsSync(p));
}

const CARD_W = 1080;
const CARD_H = 1350;
/**
 * Escala do PNG. Default 1 = exatamente 1080x1350 (nativo do Instagram, conforme
 * a spec). Defina PNG_SCALE=2 para 2160x2700 (alta resolução, mesma proporção 4:5).
 */
const SCALE = Number(process.env.PNG_SCALE) || 1;

export interface ExportResult {
  outDir: string;
  files: string[];
  htmlPath: string;
}

/**
 * @param outRoot pasta raiz de saída (ex: "output")
 * @param dateDir nome da subpasta da data (ex: "2026-06-29")
 */
export async function exportCarousel(
  carousel: Carousel,
  niche: NicheConfig,
  outRoot: string,
  dateDir: string,
): Promise<ExportResult> {
  const outDir = path.resolve(outRoot, dateDir);
  await mkdir(outDir, { recursive: true });

  const html = renderCarouselHtml(carousel, niche);
  const htmlPath = path.join(outDir, "carousel.html");
  await writeFile(htmlPath, html, "utf8");

  const executablePath = resolveChromiumPath();
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const files: string[] = [];
  try {
    const page = await browser.newPage({
      viewport: { width: CARD_W, height: CARD_H },
      deviceScaleFactor: SCALE,
    });
    await page.setContent(html, { waitUntil: "networkidle" });
    // garante que a webfont carregou antes de fotografar
    await page.evaluate(() => (document as any).fonts?.ready);

    const cards = page.locator(".card");
    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      const n = String(i + 1).padStart(2, "0");
      const file = path.join(outDir, `card-${n}.png`);
      await cards.nth(i).screenshot({ path: file });
      files.push(file);
    }
  } finally {
    await browser.close();
  }

  return { outDir, files, htmlPath };
}
