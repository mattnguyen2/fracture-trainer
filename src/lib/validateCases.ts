// Content validation: JSON Schema (content/cases/case.schema.json) plus cross-file rules
// the schema cannot express. Pure: all file access is injected. Used by tests/caseSchema.test.ts.

import Ajv from "ajv";
import { isPlaceholderAttribution, type AttributionRow } from "./attribution";
import type { Case } from "./types";
import { filmsFor } from "./films";
import { cosmeticReasons, variantStrings } from "./field";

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

      if (c.image.noFilm && c.reveal.annotations.length > 0) {
        errors.push(`${where}: a no-film case cannot have annotations (there is no film to pin them to)`);
      }
      if (c.image.views.length > 0 && !c.image.views.some((v) => v.src === c.image.src)) {
        errors.push(`${where}: image.src "${c.image.src}" is not one of image.views`);
      }
      const labels = c.image.views.map((v) => v.label);
      if (new Set(labels).size !== labels.length) errors.push(`${where}: duplicate view labels`);
      for (const a of c.reveal.annotations) {
        if (a.view !== undefined && !labels.includes(a.view)) {
          errors.push(`${where}: annotation "${a.label}" is on view "${a.view}", which is not in image.views`);
        }
      }

      // Field Setting variant (specs/underserved-field-setting.md): cited, no em dashes, and a real
      // change in reasoning from the standard Q3 (a reworded copy is rejected as cosmetic).
      const v = c.fieldVariant;
      if (v) {
        if (v.sources.length === 0) errors.push(`${where}: fieldVariant needs at least one source with a PMID or DOI`);
        if (v.fieldNotes.evidenceSource >= v.sources.length) {
          errors.push(`${where}: fieldVariant.fieldNotes.evidenceSource ${v.fieldNotes.evidenceSource} is not one of its ${v.sources.length} sources`);
        }
        if (variantStrings(c).some((str) => str.includes("\u2014"))) {
          errors.push(`${where}: fieldVariant contains an em dash (CLAUDE.md tone rule)`);
        }
        for (const reason of cosmeticReasons(c)) {
          errors.push(`${where}: fieldVariant is cosmetic: ${reason}; the field key must teach a different decision`);
        }
      }

      const t = c.reveal.teachingImage;
      const questionFilms = c.image.noFilm ? [] : [c.image, ...c.image.views];
      if (t && questionFilms.some((f) => f.src === t.src)) {
        errors.push(`${where}: reveal.teachingImage "${t.src}" is also a question film; it must be reveal-only`);
      }

      // Every film (primary + views + reveal-only teaching image): attribution row and file, unless still
      // pending license check. A deliberate no-film case has no question films to check.
      for (const f of [...questionFilms, ...(t ? [t] : [])]) {
        if (isPlaceholderAttribution(f.attributionId)) continue;
        const row = attrById.get(f.attributionId);
        if (!row) {
          errors.push(`${where}: attributionId "${f.attributionId}" (${f.src}) has no row in ATTRIBUTION.md`);
        } else if (!row.files.includes(f.src)) {
          errors.push(`${where}: ATTRIBUTION.md row ${row.attributionId} is for "${row.file}", not "${f.src}"`);
        }
        if (!ctx.publicFileExists(f.src)) errors.push(`${where}: image file public${f.src} not found`);
      }
    });
  }

  for (const id of ctx.manifestPacks) {
    if (!packs.some((p) => p.name === id)) errors.push(`content/packs.json lists "${id}" but content/cases/${id}.json is missing`);
  }
  return errors;
}

/** Every image file shipped under public/images must have an ATTRIBUTION.md row (CLAUDE.md rule 4). */
export function unattributedImages(imageSrcs: string[], attribution: AttributionRow[]): string[] {
  const files = new Set(attribution.flatMap((r) => r.files));
  return imageSrcs.filter((src) => !files.has(src));
}

/** Case ids that deliberately show no film (image.noFilm). The launch check accepts only an explicit allowlist. */
export function noFilmCases(packs: PackFile[]): string[] {
  return packs.flatMap((p) => (Array.isArray(p.data) ? (p.data as Case[]).filter((c) => c.image?.noFilm).map((c) => c.id) : []));
}

/** Case ids with any film (primary or view) still on the placeholder marker; launch is blocked until empty. */
export function pendingImageCases(packs: PackFile[]): string[] {
  return packs.flatMap((p) =>
    Array.isArray(p.data)
      ? (p.data as Case[]).filter((c) => filmsFor(c).some((f) => f.pending)).map((c) => c.id)
      : [],
  );
}

/** Case ids with a Field Setting variant, in pack order. */
export function fieldVariantCases(packs: PackFile[]): string[] {
  return packs.flatMap((p) => (Array.isArray(p.data) ? (p.data as Case[]).filter((c) => c.fieldVariant).map((c) => c.id) : []));
}
