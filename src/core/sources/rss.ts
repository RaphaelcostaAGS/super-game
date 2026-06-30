/**
 * Implementação RSS da NewsSource. Lê todos os feeds do nicho, junta os itens
 * recentes e normaliza pro formato NewsItem. Feeds que falham são ignorados
 * (um feed fora do ar não pode derrubar o radar inteiro).
 */
import Parser from "rss-parser";
import { HttpsProxyAgent } from "https-proxy-agent";
import type { FeedSource, NewsItem } from "../../types.js";
import type { NewsSource } from "./index.js";

/**
 * Em ambientes com proxy de saída (ex: execução remota com política de rede),
 * o rss-parser precisa rotear pelo proxy — senão a request sai "direto" e ou
 * pendura ou é bloqueada. Honramos HTTPS_PROXY quando presente.
 */
const proxyUrl = process.env.HTTPS_PROXY || process.env.https_proxy;
const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

const parser = new Parser({
  timeout: 15000,
  requestOptions: agent ? { agent } : undefined,
});

function toIso(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  const t = Date.parse(dateStr);
  return Number.isNaN(t) ? undefined : new Date(t).toISOString();
}

function stripHtml(s?: string): string {
  if (!s) return "";
  return s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export class RssSource implements NewsSource {
  name = "rss";
  constructor(private feeds: FeedSource[]) {}

  async fetchRecent(sinceHours: number): Promise<NewsItem[]> {
    const cutoff = Date.now() - sinceHours * 3600 * 1000;
    const results = await Promise.allSettled(
      this.feeds.map((f) => this.fetchFeed(f)),
    );

    const items: NewsItem[] = [];
    for (const r of results) {
      if (r.status === "fulfilled") items.push(...r.value);
    }

    // filtra por janela de tempo (mantém itens sem data — melhor sobrar que faltar)
    const recent = items.filter((it) => {
      if (!it.publishedAt) return true;
      return Date.parse(it.publishedAt) >= cutoff;
    });

    return dedupe(recent);
  }

  private async fetchFeed(feed: FeedSource): Promise<NewsItem[]> {
    const parsed = await parser.parseURL(feed.url);
    return (parsed.items || []).map((item) => ({
      title: stripHtml(item.title) || "(sem título)",
      summary: stripHtml(item.contentSnippet || item.content || item.summary).slice(0, 600),
      source: feed.name,
      link: item.link || "",
      publishedAt: toIso(item.isoDate || item.pubDate),
    }));
  }
}

/** Dedup por link e por título normalizado (a mesma notícia aparece em vários feeds). */
function dedupe(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  const out: NewsItem[] = [];
  for (const it of items) {
    const keyLink = it.link.trim().toLowerCase();
    const keyTitle = it.title.toLowerCase().replace(/[^a-z0-9áàâãéêíóôõúç ]/gi, "").trim();
    if ((keyLink && seen.has(keyLink)) || seen.has(keyTitle)) continue;
    if (keyLink) seen.add(keyLink);
    seen.add(keyTitle);
    out.push(it);
  }
  return out;
}
