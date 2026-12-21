// Server-only content loading. Reads content/packs.json, every listed pack in content/cases,
// and ATTRIBUTION.md at build time. Adding a pack or case needs no code change.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { creditLine, parseAttribution, type AttributionRow } from "./attribution";
import { teaserOf, type CaseSummary } from "./dashboard";
import type { ComparePair, ReferenceSystem } from "./reference";
import type { Case } from "./types";
import type { Walkthrough } from "./walkthrough";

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
    hasField: !!c.fieldVariant,
  }));
}

/** Every reference system in content/browse, in pack order (then by slug). */
export function loadReferenceFiles(): { fileSlug: string; data: ReferenceSystem }[] {
  const dir = join(ROOT, "content/browse");
  const order = loadPacks().map((p) => p.id);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({ fileSlug: f.replace(/\.json$/, ""), data: JSON.parse(readFileSync(join(dir, f), "utf8")) as ReferenceSystem }))
    .sort((a, b) => order.indexOf(a.data.pack) - order.indexOf(b.data.pack) || a.fileSlug.localeCompare(b.fileSlug));
}

export function loadReferences(): ReferenceSystem[] {
  return loadReferenceFiles().map((f) => f.data);
}

export function loadComparePairs(): ComparePair[] {
  return JSON.parse(readFileSync(join(ROOT, "content/compare-pairs.json"), "utf8")) as ComparePair[];
}

/** Walkthroughs (specs/walkthrough.md), in content/walkthroughs/index.json order. */
export function loadWalkthroughs(): Walkthrough[] {
  const dir = join(ROOT, "content/walkthroughs");
  const ids: string[] = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")).walkthroughs;
  return ids.map((id) => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Walkthrough);
}
