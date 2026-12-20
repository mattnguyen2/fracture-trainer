// Browse reference pages (spec §5): one per classification system, from content/browse/<slug>.json
// (schema in content/browse/README.md), and Compare pairs from content/compare-pairs.json.
// Shapes, validation and small pure helpers. No file access here (see content.ts).

import { hasPendingFilm } from "./films";
import type { Case, Source } from "./types";

export interface CriteriaColumn {
  key: string;
  label: string;
}

/** One criteria table row: "classification", one string per column key, and sourceLabels. */
export type CriteriaRow = Record<string, string | string[]> & { classification: string; sourceLabels: string[] };

export interface ReferenceSystem {
  system: string;
  slug: string;
  title: string;
  fractureType: string;
  pack: string;
  overview: string;
  keyFacts: Record<string, string | string[]>;
  criteriaTable: { columns: CriteriaColumn[]; rows: CriteriaRow[] };
  discriminators: string[];
  pearls: string[];
  pitfalls: string[];
  /** Art brief for a future diagram; not rendered until the drawing exists. */
  schematic: { description: string; labels: string[] };
  exampleCaseIds: string[];
  exampleCases: { id: string; classification: string; imageStatus: string; note: string }[];
  uncertainties: string[];
  sources: Source[];
}

export interface CompareFeature {
  feature: string;
  /** About caseIds[0], the first film. */
  caseA: string;
  /** About caseIds[1], the second film. */
  caseB: string;
}

export interface ComparePair {
  id: string;
  title: string;
  /** Film order as authored. The explanation names films by position, so never reorder at runtime. */
  caseIds: [string, string];
  prompt: string;
  /** options[i] picks caseIds[i]. */
  options: [string, string];
  correctCaseId: string;
  discriminatingFeatures: CompareFeature[];
  explanation: string;
  pearl: string;
  sources: Source[];
}

/** Route segments under /browse that are not system slugs. */
const RESERVED_SLUGS = new Set(["case"]);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EM_DASH = "\u2014";

function strings(o: unknown): string[] {
  if (typeof o === "string") return [o];
  if (Array.isArray(o)) return o.flatMap(strings);
  if (o && typeof o === "object") return Object.values(o).flatMap(strings);
  return [];
}

/**
 * Check reference files against the README rules and the case content. `fileSlug` is the file
 * name without .json. Returns readable errors; empty means valid.
 */
export function validateReferences(refs: { fileSlug: string; data: ReferenceSystem }[], cases: Case[]): string[] {
  const errors: string[] = [];
  const byId = new Map(cases.map((c) => [c.id, c]));
  const seen = new Set<string>();
  for (const { fileSlug, data: r } of refs) {
    const at = `content/browse/${fileSlug}.json`;
    const err = (m: string) => errors.push(`${at}: ${m}`);
    for (const k of ["system", "slug", "title", "fractureType", "pack", "overview"] as const) {
      if (typeof r[k] !== "string" || !r[k].trim()) err(`missing ${k}`);
    }
    for (const k of ["discriminators", "pearls", "pitfalls", "exampleCaseIds", "uncertainties", "sources"] as const) {
      if (!Array.isArray(r[k])) err(`${k} must be a list`);
    }
    if (r.slug !== fileSlug) err(`slug "${r.slug}" must match the file name`);
    if (!SLUG.test(r.slug ?? "") || RESERVED_SLUGS.has(r.slug)) err(`slug "${r.slug}" is not a usable route`);
    if (seen.has(r.slug)) err(`duplicate slug "${r.slug}"`);
    seen.add(r.slug);
    if (!cases.some((c) => c.pack === r.pack)) err(`pack "${r.pack}" has no cases`);
    if (!cases.some((c) => c.fractureType === r.fractureType)) err(`fractureType "${r.fractureType}" has no cases`);

    const labels = new Set((r.sources ?? []).map((s) => s.label));
    for (const s of r.sources ?? []) if (!/^https:\/\//.test(s.url)) err(`source "${s.label}" needs an https URL`);

    const cols = r.criteriaTable?.columns ?? [];
    if (cols[0]?.key !== "classification") err("first criteria column must be classification");
    for (const row of r.criteriaTable?.rows ?? []) {
      const name = row.classification ?? "(unnamed row)";
      for (const c of cols) {
        const v = row[c.key];
        if (typeof v !== "string" || !v.trim()) err(`row "${name}" has no value for column ${c.key}`);
      }
      const rowLabels = row.sourceLabels ?? [];
      if (rowLabels.length < 2) err(`row "${name}" needs at least 2 sourceLabels`);
      for (const l of rowLabels) if (!labels.has(l)) err(`row "${name}" cites unknown source "${l}"`);
    }
    if ((r.criteriaTable?.rows ?? []).length === 0) err("criteria table has no rows");

    for (const id of r.exampleCaseIds ?? []) {
      const c = byId.get(id);
      if (!c) err(`example case ${id} does not exist`);
      else if (hasPendingFilm(c)) err(`example case ${id} has no licensed image yet`);
      else if (c.pack !== r.pack) err(`example case ${id} is not in pack ${r.pack}`);
    }
    if (strings(r).some((s) => s.includes(EM_DASH))) err("contains an em dash (CLAUDE.md tone rule)");
  }
  return errors;
}

export function validateComparePairs(pairs: ComparePair[], cases: Case[]): string[] {
  const errors: string[] = [];
  const byId = new Map(cases.map((c) => [c.id, c]));
  const ids = new Set<string>();
  for (const p of pairs) {
    const err = (m: string) => errors.push(`compare ${p.id ?? "(no id)"}: ${m}`);
    if (!p.id || !SLUG.test(p.id)) err("id must be a lowercase slug");
    if (ids.has(p.id)) err("duplicate id");
    ids.add(p.id);
    for (const k of ["title", "prompt", "explanation", "pearl"] as const) if (typeof p[k] !== "string" || !p[k].trim()) err(`missing ${k}`);
    if (!Array.isArray(p.caseIds) || p.caseIds.length !== 2 || p.caseIds[0] === p.caseIds[1]) err("needs two different caseIds");
    if (!Array.isArray(p.options) || p.options.length !== 2) err("needs exactly two options (one per film, same order)");
    if (!p.caseIds?.includes(p.correctCaseId)) err("correctCaseId must be one of caseIds");
    for (const id of p.caseIds ?? []) {
      const c = byId.get(id);
      if (!c) err(`case ${id} does not exist`);
      else if (hasPendingFilm(c)) err(`case ${id} has no licensed image yet`);
    }
    if (!Array.isArray(p.discriminatingFeatures) || p.discriminatingFeatures.length === 0) err("needs discriminatingFeatures");
    for (const f of p.discriminatingFeatures ?? []) if (!f.feature || !f.caseA || !f.caseB) err("each feature needs feature, caseA, caseB");
    if (!Array.isArray(p.sources) || p.sources.length === 0) err("needs sources");
    for (const s of p.sources ?? []) if (!/^https:\/\//.test(s.url)) err(`source "${s.label}" needs an https URL`);
    if (strings(p).some((s) => s.includes(EM_DASH))) err("contains an em dash (CLAUDE.md tone rule)");
  }
  return errors;
}

/** Index of the correct film (0 = first). */
export function correctIndex(p: ComparePair): number {
  return p.caseIds.indexOf(p.correctCaseId);
}

/** How often the answer is the first vs second film; reported by the tests so authors can balance it. */
export function answerPositions(pairs: ComparePair[]): { first: number; second: number } {
  const first = pairs.filter((p) => correctIndex(p) === 0).length;
  return { first, second: pairs.length - first };
}

/** "medialClearSpace" -> "Medial clear space". */
export function humanizeKey(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** 1-based number of each source, for compact citations on criteria rows. */
export function sourceNumbers(r: ReferenceSystem): Map<string, number> {
  return new Map(r.sources.map((s, i) => [s.label, i + 1]));
}

export const referenceHref = (slug: string) => `/browse/${slug}`;
export const compareHref = (id: string) => `/compare/${id}`;
