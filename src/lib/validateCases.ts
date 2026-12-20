// Content validation: JSON Schema (content/cases/case.schema.json) plus cross-file rules
// the schema cannot express. Pure: all file access is injected. Used by tests/caseSchema.test.ts.

import Ajv from "ajv";
import { PLACEHOLDER_ATTRIBUTION, type AttributionRow } from "./attribution";
import type { Case } from "./types";

export interface PackFile {
  /** File name without extension, e.g. "ankle-weber". */
  name: string;
  data: unknown;
}

export interface ValidationContext {
  schema: object;
  attribution: AttributionRow[];
  /** Pack ids listed in content/packs.json, in order. */
  manifestPacks: string[];
  /** Whether a path under public/ exists, e.g. "/images/x.svg". */
  publicFileExists: (src: string) => boolean;
}

/** Returns human-readable errors; empty means valid. */
export function validatePacks(packs: PackFile[], ctx: ValidationContext): string[] {
  const errors: string[] = [];
  const ajv = new Ajv({ allErrors: true, strictTuples: false });
  const validate = ajv.compile(ctx.schema);
  const attrById = new Map(ctx.attribution.map((r) => [r.attributionId, r]));
  const seenIds = new Map<string, string>();

  for (const pack of packs) {
    if (!validate(pack.data)) {
      for (const e of validate.errors ?? []) {
        errors.push(`${pack.name}.json${e.instancePath || "/"}: ${e.message}`);
      }
      continue; // cross-checks assume the shape is right
    }
    if (!ctx.manifestPacks.includes(pack.name)) {
      errors.push(`${pack.name}.json: pack is not listed in content/packs.json`);
    }
    const cases = pack.data as Case[]; // shape guaranteed by the schema check above
    cases.forEach((c, i) => {
      const where = `${pack.name}.json[${i}] (${c.id})`;
      if (c.pack !== pack.name) errors.push(`${where}: pack "${c.pack}" does not match file name "${pack.name}"`);
      const dupe = seenIds.get(c.id);
      if (dupe) errors.push(`${where}: duplicate id, also in ${dupe}`);
      seenIds.set(c.id, `${pack.name}.json`);

      // Image still pending license check: no row or file expected yet (see pendingImageCases).
      if (c.image.attributionId === PLACEHOLDER_ATTRIBUTION) return;

      const row = attrById.get(c.image.attributionId);
      if (!row) {
        errors.push(`${where}: attributionId "${c.image.attributionId}" has no row in ATTRIBUTION.md`);
      } else if (row.file !== c.image.src) {
        errors.push(`${where}: ATTRIBUTION.md row ${row.attributionId} is for "${row.file}", not "${c.image.src}"`);
      }
      if (!ctx.publicFileExists(c.image.src)) errors.push(`${where}: image file public${c.image.src} not found`);
    });
  }

  for (const id of ctx.manifestPacks) {
    if (!packs.some((p) => p.name === id)) errors.push(`content/packs.json lists "${id}" but content/cases/${id}.json is missing`);
  }
  return errors;
}

/** Every image file shipped under public/images must have an ATTRIBUTION.md row (CLAUDE.md rule 4). */
export function unattributedImages(imageSrcs: string[], attribution: AttributionRow[]): string[] {
  const files = new Set(attribution.map((r) => r.file));
  return imageSrcs.filter((src) => !files.has(src));
}

/** Case ids whose image is still the placeholder marker; launch is blocked until this is empty. */
export function pendingImageCases(packs: PackFile[]): string[] {
  return packs.flatMap((p) =>
    Array.isArray(p.data)
      ? (p.data as Case[]).filter((c) => c?.image?.attributionId === PLACEHOLDER_ATTRIBUTION).map((c) => c.id)
      : [],
  );
}
