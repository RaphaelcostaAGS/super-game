/**
 * Fonte de notícia PLUGÁVEL.
 *
 * O radar depende só desta interface — não de RSS especificamente. Pra trocar a
 * fonte depois (outra API, scraping, etc.), basta implementar NewsSource e
 * devolver no factory. Nada no radar/geração muda.
 */
import type { NewsItem, NicheConfig } from "../../types.js";
import { RssSource } from "./rss.js";

export interface NewsSource {
  name: string;
  /** Itens publicados nas últimas `sinceHours` horas, já normalizados. */
  fetchRecent(sinceHours: number): Promise<NewsItem[]>;
}

/** Hoje só RSS. Ponto único pra plugar outras fontes no futuro. */
export function createSource(niche: NicheConfig): NewsSource {
  return new RssSource(niche.feeds);
}
