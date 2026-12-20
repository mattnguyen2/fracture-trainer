// Server-only content loading. Reads content/packs.json, every listed pack in content/cases,
// and ATTRIBUTION.md at build time. Adding a pack or case needs no code change.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { creditLine, parseAttribution, type AttributionRow } from "./attribution";
import { teaserOf, type CaseSummary } from "./dashboard";
import type { Case } from "./types";

const ROOT = process.cwd();

export interface PackInfo {
  id: string;
  title: string;
  system: string;
}

export function loadPacks(): PackInfo[] {
  return JSON.parse(readFileSync(join(ROOT, "content/packs.json"), "utf8")).packs;
}

/** All cases, in pack order then file order. */
export function loadCases(): Case[] {
  return loadPacks().flatMap(
    (p) => JSON.parse(readFileSync(join(ROOT, "content/cases", `${p.id}.json`), "utf8")) as Case[],
  );
}

export function loadAttribution(): AttributionRow[] {
  return parseAttribution(readFileSync(join(ROOT, "ATTRIBUTION.md"), "utf8"));
}

/** attributionId -> display credit line. */
export function loadCredits(): Record<string, string> {
  return Object.fromEntries(loadAttribution().map((r) => [r.attributionId, creditLine(r)]));
}

/** The slice of every case the home screen and dashboard need, in pack order. */
export function loadCaseSummaries(): CaseSummary[] {
  return loadCases().map((c) => ({
    id: c.id,
    pack: c.pack,
    fractureType: c.fractureType,
    difficulty: c.difficulty,
    teaser: teaserOf(c.history),
  }));
}
