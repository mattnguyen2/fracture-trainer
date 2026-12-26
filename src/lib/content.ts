// Server-only content loading. Reads content/packs.json, every listed pack in content/cases,
// and ATTRIBUTION.md at build time. Adding a pack or case needs no code change.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { allRegions, PREVIEW, WAITING, type AnatomyRegion } from "./anatomy";
import { creditLine, parseAttribution, type AttributionRow } from "./attribution";
import { teaserOf, type CaseSummary } from "./dashboard";
import type { ComparePair, ReferenceSystem } from "./reference";
import type { Case, ImageSize } from "./types";
import type { Walkthrough } from "./walkthrough";
import { webpSize } from "./webpSize";

const ROOT = process.cwd();

export interface PackInfo {
  id: string;
  title: string;
  system: string;
}

export function loadPacks(): PackInfo[] {
  return JSON.parse(readFileSync(join(ROOT, "content/packs.json"), "utf8")).packs;
}

/** All cases, in pack order then file order. Each film carries its pixel size, so screens can hold its space. */
export function loadCases(): Case[] {
  return loadPacks()
    .flatMap((p) => JSON.parse(readFileSync(join(ROOT, "content/cases", `${p.id}.json`), "utf8")) as Case[])
    .map(withFilmSizes);
}

function withFilmSizes(c: Case): Case {
  const films = [...(c.image.noFilm ? [] : [c.image]), ...c.image.views, ...(c.reveal.teachingImage ? [c.reveal.teachingImage] : [])];
  for (const f of films) {
    const size = filmSize(f.src);
    if (size) f.size = size;
  }
  return c;
}

const sizes = new Map<string, ImageSize | null>();

/** Null for a film with no file yet (placeholder), or one that is not WebP. */
function filmSize(src: string): ImageSize | null {
  const known = sizes.get(src);
  if (known !== undefined) return known;
  const file = join(ROOT, "public", src);
  const size = src.endsWith(".webp") && existsSync(file) ? webpSize(readFileSync(file)) : null;
  sizes.set(src, size);
  return size;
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

const readRegion = (r: string) => JSON.parse(readFileSync(join(ROOT, "content/anatomy", `${r}.json`), "utf8")) as AnatomyRegion;

/** Released 3D anatomy regions (specs/anatomy-3d.md), as listed in content/anatomy/index.json. */
export const loadAnatomy = (): AnatomyRegion[] => allRegions().map(readRegion);

/** Our own bones, not released. The site shows them only when built with ANATOMY_PREVIEW=1, so a normal deploy never does. */
export const loadPreviewAnatomy = (): AnatomyRegion[] => PREVIEW.map((p) => readRegion(p.region));
/** Region data whose bones show in the skeleton but have no model of their own yet. Has no `model`. */
export const loadWaitingAnatomy = (): Omit<AnatomyRegion, "model">[] => WAITING.map((w) => readRegion(w.region));
export const showsPreview = (): boolean => process.env.ANATOMY_PREVIEW === "1";

/** Walkthroughs (specs/walkthrough.md), in content/walkthroughs/index.json order. */
export function loadWalkthroughs(): Walkthrough[] {
  const dir = join(ROOT, "content/walkthroughs");
  const ids: string[] = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")).walkthroughs;
  return ids.map((id) => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Walkthrough);
}
