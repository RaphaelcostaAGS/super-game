/**
 * Tipos compartilhados do motor IA Radar.
 *
 * Tudo que cruza as fronteiras radar -> carrossel -> render -> legenda passa por aqui.
 * Mantém o "motor" (core) desacoplado da "apresentação" (render) — é o que vai permitir
 * adicionar multi-tenant e dashboard depois sem reescrever.
 */

/** Configuração isolada de um nicho (niches/<id>.json). */
export interface NicheConfig {
  id: string;
  name: string;
  language: string;
  brand: {
    handle: string;
    name: string;
  };
  feeds: FeedSource[];
  palette: Palette;
  font: FontConfig;
  voice: VoiceProfile;
  carousel: CarouselSpec;
}

export interface FeedSource {
  name: string;
  url: string;
  /** Peso relativo da fonte no ranqueamento (1 = neutro). */
  weight?: number;
}

export interface Palette {
  bg: string;
  bgGradientTo: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  accent2: string;
  stroke: string;
}

export interface FontConfig {
  family: string;
  googleFontsUrl: string;
  weights: { body: number; strong: number; title: number };
}

export interface VoiceProfile {
  description: string;
  examples: string[];
}

export interface CarouselSpec {
  cardCount: number;
  arc: CardArcStep[];
}

export interface CardArcStep {
  n: number;
  label: string;
  intent: string;
}

/** Uma notícia normalizada, independente da fonte (RSS, API, etc). */
export interface NewsItem {
  title: string;
  summary: string;
  source: string;
  link: string;
  /** ISO date, quando disponível. */
  publishedAt?: string;
}

/** Resultado do ranqueamento do radar: a escolhida + reservas. */
export interface RadarResult {
  chosen: NewsItem;
  runnersUp: NewsItem[];
  reason: string;
}

/** Conteúdo de um card do carrossel, gerado pela Anthropic. */
export interface CarouselCard {
  /** 1..8 */
  n: number;
  /** Rótulo do topo (ex: "ARRASTA", "O DADO"). */
  label: string;
  /** Título grande do card. */
  title: string;
  /** Corpo de apoio (pode ser vazio em cards muito visuais como o do dado). */
  body: string;
  /**
   * Trecho do título a destacar na cor de acento (case-insensitive).
   * Opcional — quando ausente, o título sai todo na cor padrão.
   */
  highlight?: string;
}

/** O carrossel completo pronto pra renderizar. */
export interface Carousel {
  news: NewsItem;
  cards: CarouselCard[];
}
