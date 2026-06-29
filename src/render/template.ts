/**
 * Template HTML/CSS dos cards do carrossel.
 *
 * Recebe o conteúdo (cards) + a config do nicho (paleta, fonte) e devolve um
 * documento HTML único com os 8 cards empilhados. Cada `.card` tem exatamente
 * 1080x1350px (4:5) — o export tira um screenshot por card.
 *
 * Nenhuma imagem gerada: o visual é 100% CSS. Trocar paleta/fonte = trocar o JSON.
 */
import type { Carousel, CarouselCard, NicheConfig } from "../types.js";

const CARD_W = 1080;
const CARD_H = 1350;

/** Escapa texto para inserção segura em HTML. */
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escapa o título e, se houver `highlight`, envolve a primeira ocorrência
 * (case-insensitive) num <span class="accent">.
 */
function renderTitle(title: string, highlight?: string): string {
  if (!highlight) return esc(title);
  const idx = title.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return esc(title);
  const before = title.slice(0, idx);
  const match = title.slice(idx, idx + highlight.length);
  const after = title.slice(idx + highlight.length);
  return `${esc(before)}<span class="accent">${esc(match)}</span>${esc(after)}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function renderCard(card: CarouselCard, total: number, niche: NicheConfig): string {
  const isData = card.n === 3; // "O DADO" — número grande em destaque
  const isCta = card.n === total; // "BORA?" — card de CTA
  const cls = ["card", isData ? "card--data" : "", isCta ? "card--cta" : ""]
    .filter(Boolean)
    .join(" ");

  return `
    <section class="${cls}">
      <div class="card__glow"></div>
      <header class="card__top">
        <span class="card__label">${esc(card.label)}</span>
        <span class="card__index">${pad2(card.n)}/${pad2(total)}</span>
      </header>

      <div class="card__body">
        <h1 class="card__title">${renderTitle(card.title, card.highlight)}</h1>
        ${card.body ? `<p class="card__text">${esc(card.body)}</p>` : ""}
      </div>

      <footer class="card__foot">
        <span class="card__handle">${esc(niche.brand.handle)}</span>
        <span class="card__dots" aria-hidden="true">
          ${Array.from({ length: total }, (_, i) =>
            `<i class="${i + 1 === card.n ? "on" : ""}"></i>`
          ).join("")}
        </span>
      </footer>
    </section>`;
}

export function renderCarouselHtml(carousel: Carousel, niche: NicheConfig): string {
  const p = niche.palette;
  const f = niche.font;
  const total = carousel.cards.length;
  const cards = carousel.cards.map((c) => renderCard(c, total, niche)).join("\n");

  return `<!doctype html>
<html lang="${esc(niche.language)}">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${esc(f.googleFontsUrl)}" />
<style>
  :root {
    --bg: ${p.bg};
    --bg2: ${p.bgGradientTo};
    --surface: ${p.surface};
    --text: ${p.text};
    --muted: ${p.textMuted};
    --accent: ${p.accent};
    --accent2: ${p.accent2};
    --stroke: ${p.stroke};
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { background: #000; }
  body {
    font-family: "${f.family}", system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  .card {
    position: relative;
    width: ${CARD_W}px;
    height: ${CARD_H}px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 88px 80px 72px;
    color: var(--text);
    background:
      radial-gradient(120% 90% at 85% -10%, ${p.bgGradientTo} 0%, ${p.bg} 55%),
      var(--bg);
  }

  /* brilho de acento difuso no canto */
  .card__glow {
    position: absolute;
    width: 760px; height: 760px;
    right: -260px; top: -260px;
    background: radial-gradient(closest-side, ${p.accent}33, transparent 70%);
    filter: blur(20px);
    pointer-events: none;
  }

  .card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: relative;
    z-index: 1;
  }
  .card__label {
    font-weight: ${f.weights.strong};
    font-size: 30px;
    letter-spacing: 4px;
    text-transform: uppercase;
    color: var(--accent);
    padding: 14px 26px;
    border: 1.5px solid var(--stroke);
    border-radius: 999px;
    background: rgba(255,255,255,0.03);
  }
  .card__index {
    font-weight: ${f.weights.strong};
    font-size: 28px;
    letter-spacing: 2px;
    color: var(--muted);
  }

  .card__body {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 34px;
    flex: 1;
    justify-content: center;
  }
  .card__title {
    font-weight: ${f.weights.title};
    font-size: 92px;
    line-height: 1.04;
    letter-spacing: -1.5px;
  }
  .card__title .accent { color: var(--accent); }
  .card__text {
    font-weight: ${f.weights.body};
    font-size: 42px;
    line-height: 1.4;
    color: var(--muted);
    max-width: 90%;
  }

  /* card 03 — número gigante */
  .card--data .card__title { font-size: 200px; line-height: 0.96; letter-spacing: -4px; }
  .card--data .card__body { gap: 24px; }

  /* card 08 — CTA com leve realce */
  .card--cta { background:
      radial-gradient(120% 90% at 15% 110%, ${p.accent2}40 0%, ${p.bg} 55%),
      var(--bg); }
  .card--cta .card__title .accent { color: var(--accent2); }

  .card__foot {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .card__handle {
    font-weight: ${f.weights.strong};
    font-size: 34px;
    color: var(--text);
  }
  .card__dots { display: flex; gap: 12px; }
  .card__dots i {
    width: 14px; height: 14px; border-radius: 999px;
    background: var(--stroke);
    display: inline-block;
  }
  .card__dots i.on { background: var(--accent); width: 38px; }
</style>
</head>
<body>
${cards}
</body>
</html>`;
}
