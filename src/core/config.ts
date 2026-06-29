/**
 * Carregamento da config de nicho. Isolado num módulo só pra que, no futuro,
 * "de onde vem a config" (arquivo hoje, banco/multi-tenant depois) mude aqui
 * sem afetar o resto do motor.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NicheConfig } from "../types.js";

const NICHES_DIR = path.resolve(process.cwd(), "niches");

export async function loadNiche(id: string): Promise<NicheConfig> {
  const file = path.join(NICHES_DIR, `${id}.json`);
  const raw = await readFile(file, "utf8");
  const cfg = JSON.parse(raw) as NicheConfig;
  if (!cfg.id || !cfg.feeds || !cfg.palette || !cfg.carousel) {
    throw new Error(`Config de nicho inválida em ${file}`);
  }
  return cfg;
}

/** Data local no formato AAAA-MM-DD (usada pra nomear a pasta de saída). */
export function todayDir(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
