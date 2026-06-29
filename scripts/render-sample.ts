/**
 * FATIA 1 — fatia vertical de validação visual.
 *
 * Usa uma notícia HARDCODED e cards HARDCODED (sem Anthropic, sem RSS) só pra
 * provar que o pipeline de render funciona: HTML/CSS -> 8 PNGs 1080x1350.
 *
 * Rode:  npm run render:sample
 * Saída: output/<AAAA-MM-DD>/card-01.png ... card-08.png (+ carousel.html pra conferir)
 */
import { loadNiche, todayDir } from "../src/core/config.js";
import { exportCarousel } from "../src/render/export.js";
import type { Carousel } from "../src/types.js";

const SAMPLE: Carousel = {
  news: {
    title:
      "Agentes de IA autônomos chegam em 2026 e o Meta Ads já virou piloto automático",
    summary:
      "Plataformas de anúncios passam a operar com agentes que criam, testam e otimizam campanhas sozinhos.",
    source: "Exemplo (hardcoded)",
    link: "https://example.com",
  },
  cards: [
    {
      n: 1,
      label: "ARRASTA",
      title: "O Meta Ads agora roda sozinho — e isso muda o seu jogo",
      body: "Arrasta que eu te explico o que ninguém te contou ainda. 👉",
      highlight: "roda sozinho",
    },
    {
      n: 2,
      label: "O QUE ROLOU",
      title: "Agentes de IA autônomos chegaram pra valer em 2026",
      body: "Eles criam, testam e otimizam campanha sem você apertar um botão.",
      highlight: "autônomos",
    },
    {
      n: 3,
      label: "O DADO",
      title: "73%",
      body: "das otimizações de campanha já acontecem sem mão humana no painel.",
      highlight: "73%",
    },
    {
      n: 4,
      label: "O QUE MUDOU",
      title: "Você sai de operador e vira diretor da máquina",
      body: "O trabalho braçal foi embora. O que sobra é estratégia e criativo.",
      highlight: "diretor",
    },
    {
      n: 5,
      label: "COMO FUNCIONA",
      title: "O agente lê o resultado e decide o próximo passo",
      body: "Testa público, ajusta verba e mata anúncio fraco em tempo real.",
      highlight: "decide",
    },
    {
      n: 6,
      label: "POR QUE IMPORTA",
      title: "Quem não dominar isso vira espectador do próprio negócio",
      body: "A vantagem não é ter IA — é saber mandar nela melhor que o concorrente.",
      highlight: "espectador",
    },
    {
      n: 7,
      label: "O INSIGHT",
      title: "A nova habilidade é briefar a IA, não brigar com ela",
      body: "Quem escreve o melhor comando ganha. O resto vira commodity.",
      highlight: "briefar a IA",
    },
    {
      n: 8,
      label: "BORA?",
      title: "Salva esse post e segue a @agenciashoot",
      body: "Todo dia um conteúdo desses pra você sair na frente. Bora? 🚀",
      highlight: "@agenciashoot",
    },
  ],
};

async function main() {
  const niche = await loadNiche("marketing-digital");
  const dateDir = todayDir();
  console.log(`▶ Renderizando carrossel de exemplo (${niche.name})...`);
  const res = await exportCarousel(SAMPLE, niche, "output", dateDir);
  console.log(`✓ ${res.files.length} PNGs gerados em ${res.outDir}`);
  for (const f of res.files) console.log(`  • ${f.split("/").pop()}`);
  console.log(`  (HTML de conferência: ${res.htmlPath})`);
}

main().catch((err) => {
  console.error("✗ Falhou:", err);
  process.exit(1);
});
