// Content validation: JSON Schema (content/cases/case.schema.json) plus cross-file rules
// the schema cannot express. Pure: all file access is injected. Used by tests/caseSchema.test.ts.

import Ajv from "ajv";
import { isPlaceholderAttribution, type AttributionRow } from "./attribution";
import type { Case } from "./types";
import { filmsFor, shippedAttributionIds } from "./films";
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

      // Rule 13: Classify may have 5 options, so the schema cannot cap correctIndex.
      for (const q of c.questions) {
        if (q.correctIndex >= q.options.length) {
          errors.push(`${where}: ${q.kind} correctIndex ${q.correctIndex} is out of range for ${q.options.length} options`);
        }
      }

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
      // change in reasoning from the standard Q3 (a reworded copy is rejected as cosmetic), or a
      // same-answer pair marked with sameAnswerReason (rule 11).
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
          errors.push(`${where}: fieldVariant ${reason}`);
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
    errors.push(...packRuleErrors(pack.name, cases, attrById));
  }

  for (const id of ctx.manifestPacks) {
    if (!packs.some((p) => p.name === id)) errors.push(`content/packs.json lists "${id}" but content/cases/${id}.json is missing`);
  }
  return errors;
}

// Normal-film pack rules (specs/content-batch-next.md section 6, renumbered in DECISIONS.md 2026-12-25).
// A normal case is keyed NO_FRACTURE in Classify. A mixed pack has any case offering it.
export const NO_FRACTURE = "No fracture visible";
export const MIXED_CLASSIFY_PROMPT = "Which classification best fits this film?";
export const MIXED_LOCATE_PROMPT = "Given the exam, which structure needs the closest look?";

const SAYS_NO_FRACTURE = /\bno (visible )?fracture|\bfracture not seen/i;
/** Reads the film. Not "reduced": "sensation is reduced" is an exam finding. */
const FILM_READING = /fractur\w*|\w*displac\w*|dislocat\w*|\breductions?\b|\b(radiographs?|x-?rays?|films?) shows?\b/i;
/** Alt text and the Locate explanation have no exam findings to report, so the ban is wider there. */
const FILM_READING_WIDE = new RegExp(
  `${FILM_READING.source}|\\w*normal\\w*|\\bintact\\b|\\bsplit\\w*|\\bdepress\\w*|\\bwiden\\w*|\\bimpact(ed|ion)\\b|\\bstep-?\\s?offs?\\b`,
  "i",
);
/** A level, or a word that limits or adds to the structure. A bare "third" is allowed: third metacarpal. */
const LEVEL_OR_VERDICT =
  /\b(only|with|without|at|above|below|near|level|joint line|segments?|(proximal|middle|distal|medial|lateral) third|injur\w*|occult|(intra|extra)-?articular)\b/i;
const QUALIFIED_READER = /\b(radiologist|orthopa?edic surgeon|senior resident)\b/i;

export const isNormalCase = (c: Case): boolean => c.questions[1].options[c.questions[1].correctIndex] === NO_FRACTURE;
export const isMixedPack = (cases: Case[]): boolean => cases.some((c) => c.questions[1].options.includes(NO_FRACTURE));

function packRuleErrors(name: string, cases: Case[], attrById: Map<string, AttributionRow>): string[] {
  const errors: string[] = [];
  const mixed = isMixedPack(cases);
  const file = `${name}.json`;
  const firstOptions = cases[0].questions[1].options;

  cases.forEach((c, i) => {
    const where = `${file}[${i}] (${c.id})`;
    const [locate, classify, decide] = c.questions;

    // Rule 3: one wording, so a near-copy cannot dodge the mixed-pack rules.
    for (const o of classify.options) {
      if (o !== NO_FRACTURE && SAYS_NO_FRACTURE.test(o)) errors.push(`${where}: Classify option "${o}" must read exactly "${NO_FRACTURE}"`);
    }
    // Rule 8: something to look at.
    if (isNormalCase(c) && (c.image.noFilm || c.reveal.annotations.length === 0)) {
      errors.push(`${where}: a normal case needs a real film and at least one pin showing what was checked`);
    }
    // Rule 9: checks the record, not whether the reading is right. A missing row is reported per case above.
    if (mixed || cases.length > 3) {
      for (const id of shippedAttributionIds([c])) {
        const row = attrById.get(id);
        if (!row) continue;
        const readers = new Set(row.reviewer.split(";").map((r) => r.trim().toLowerCase()).filter(Boolean));
        if (readers.size < 2 || /\btbd\b/i.test(row.reviewer) || !QUALIFIED_READER.test(row.reviewer)) {
          errors.push(`${where}: ${id} needs two recorded readers, one a radiologist, orthopaedic surgeon or senior resident; found "${row.reviewer}"`);
        }
      }
    }
    if (!mixed) return;

    // Rules 1 and 2: the option, the set and the prompt are the same on every case, so none is a clue.
    if (!classify.options.includes(NO_FRACTURE)) {
      errors.push(`${where}: Classify must offer "${NO_FRACTURE}", because another case in this pack does`);
    }
    const missing = firstOptions.filter((o) => !classify.options.includes(o));
    const extra = classify.options.filter((o) => !firstOptions.includes(o));
    if (missing.length + extra.length > 0) {
      errors.push(`${where}: Classify options differ from the first case in the pack: missing [${missing.join(", ")}], extra [${extra.join(", ")}]`);
    }
    if (classify.prompt !== MIXED_CLASSIFY_PROMPT) errors.push(`${where}: Classify prompt must be "${MIXED_CLASSIFY_PROMPT}"`);

    // Rule 4: everything seen before Classify is answered.
    const alts = new Set([c.image.alt, ...c.image.views.map((v) => v.alt)]);
    const seen: [string, string, RegExp][] = [
      ["history", c.history, FILM_READING],
      ...[...alts].map((alt): [string, string, RegExp] => ["alt text", alt, FILM_READING_WIDE]),
      ["Locate explanation", locate.explanation, FILM_READING_WIDE],
    ];
    for (const [field, text, ban] of seen) {
      const hit = text.match(ban);
      if (hit) errors.push(`${where}: ${field} reads the film before Classify is answered: "${hit[0]}"`);
    }

    // Rule 5
    const others: [string, string[]][] = [["Locate", locate.options], ["Decide", decide.options], ["rural", c.fieldVariant?.options ?? []]];
    for (const [q, options] of others) {
      for (const o of options) {
        if (SAYS_NO_FRACTURE.test(o) || /\bnormal\b/i.test(o)) {
          errors.push(`${where}: ${q} option "${o}" gives a second place to answer whether the film is normal`);
        }
      }
    }

    // Rule 10
    if (locate.prompt !== MIXED_LOCATE_PROMPT) errors.push(`${where}: Locate prompt must be "${MIXED_LOCATE_PROMPT}"`);
    for (const o of locate.options) {
      if (LEVEL_OR_VERDICT.test(o) || FILM_READING_WIDE.test(o)) {
        errors.push(`${where}: Locate option "${o}" must name a structure only, without a level or finding`);
      }
    }
  });
  if (!mixed) return errors;

  // Rule 6: new cases are served in file order, and a missing rural version is announced on the film screen.
  let run = 0;
  cases.forEach((c, i) => {
    run = isNormalCase(c) ? run + 1 : 0;
    const runEnds = i === cases.length - 1 || !isNormalCase(cases[i + 1]);
    if (run > 2 && runEnds) errors.push(`${file}: more than 2 normal cases in a row, ending at ${c.id}`);
  });
  const last = cases[cases.length - 1];
  if (isNormalCase(last)) errors.push(`${file}: the last case (${last.id}) is normal; end the pack on a fracture case`);
  const noRural = cases.filter((c) => !c.fieldVariant);
  const normalNoRural = noRural.filter(isNormalCase).length;
  const fractureNoRural = noRural.length - normalNoRural;
  if (fractureNoRural < 2 * normalNoRural) {
    errors.push(`${file}: ${normalNoRural} normal and ${fractureNoRural} fracture cases have no rural version; need at least 2 fracture cases per normal`);
  }

  // Rule 7: two normals sharing a film count once; placeholder and no-film cases do not count.
  const normals = cases.filter(isNormalCase);
  const usedFilms = new Set<string>();
  let licensed = 0;
  for (const c of normals) {
    const films = filmsFor(c);
    if (!films.some((f) => f.noFilm || f.pending || usedFilms.has(f.src))) licensed++;
    for (const f of films) usedFilms.add(f.src);
  }
  if (licensed < 2) errors.push(`${file}: offers "${NO_FRACTURE}" but has ${licensed} licensed normal film(s); needs at least 2`);
  if (normals.length > cases.length / 2) errors.push(`${file}: ${normals.length} of ${cases.length} cases are normal; at most half may be`);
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
