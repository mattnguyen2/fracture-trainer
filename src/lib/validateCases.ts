// Content validation: JSON Schema (content/cases/case.schema.json) plus cross-file rules
// the schema cannot express. Pure: all file access is injected. Used by tests/caseSchema.test.ts.

import Ajv from "ajv";
import { isPlaceholderAttribution, type AttributionRow } from "./attribution";
import { FILM_ERRORS, PLAN_ERRORS, type ErrorCategory } from "./errors";
import { isMixedPack, isNormalCase, NO_FRACTURE } from "./mixedPack";
import type { Case, Question } from "./types";
import { filmsFor, shippedAttributionIds } from "./films";
import { cosmeticReasons, variantStrings } from "./field";
import { FACT_NODES, type FactNode, type Walkthrough } from "./walkthrough";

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
  /** Packs whose Step 2 format findings are only reported. Default: STEP2_LEGACY_PACKS. */
  step2Legacy?: readonly string[];
}

/** Returns human-readable errors; empty means valid. */
export function validatePacks(packs: PackFile[], ctx: ValidationContext): string[] {
  const errors: string[] = [];
  const ajv = new Ajv({ allErrors: true, strictTuples: false });
  const validateLegacy = ajv.compile(ctx.schema);
  const validateStep2 = ajv.compile(step2Schema(ctx.schema));
  const legacy = ctx.step2Legacy ?? STEP2_LEGACY_PACKS;
  const attrById = new Map(ctx.attribution.map((r) => [r.attributionId, r]));
  const seenIds = new Map<string, string>();

  for (const pack of packs) {
    // The legacy schema stops at four options outside Classify. A mixed pack needs five.
    const validate = legacy.includes(pack.name) && !offersNoFracture(pack.data) ? validateLegacy : validateStep2;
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
    if (!legacy.includes(pack.name)) {
      const fails = step2Findings(pack.name, cases).filter((f) => f.level === "fail");
      errors.push(...fails.map((f) => `${f.where}: [${f.rule}] ${f.message}`));
    }
  }

  for (const id of ctx.manifestPacks) {
    if (!packs.some((p) => p.name === id)) errors.push(`content/packs.json lists "${id}" but content/cases/${id}.json is missing`);
  }
  return errors;
}

// Normal-film pack rules (specs/content-batch-next.md section 6, renumbered in DECISIONS.md 2026-12-25).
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

/** Author tags on a normal case: does the exam agree with the clear film? */
export const NORMAL_TAGS = ["cleared", "not-cleared"] as const;

/** Read before the schema check, so nothing about the shape is assumed. */
const offersNoFracture = (data: unknown): boolean =>
  Array.isArray(data) && data.some((c) => c?.questions?.[1]?.options?.includes?.(NO_FRACTURE));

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
    if (isNormalCase(c) && c.reveal.annotations.some((a) => a.kind === "target")) {
      errors.push(`${where}: a normal case cannot have a target pin, because a tap on it would score as a fracture`);
    }
    // Rule 9: checks the record, not whether the reading is right. A missing row is reported per case above.
    // Mixed packs only: a fracture-only pack of any size ships with its films still marked TBD (DECISIONS.md 2026-12-27).
    if (mixed) {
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

    // Five options on every question, legacy pack or not (specs/normal-packs.md section 1).
    for (const [q, options] of [...c.questions.map((x) => [x.kind, x.options] as const), ...(c.fieldVariant ? [["rural", c.fieldVariant.options] as const] : [])]) {
      if (options.length !== 5) errors.push(`${where}: ${q} has ${options.length} options; every question in a pack with normal films needs exactly 5`);
    }
    if (isNormalCase(c)) {
      const checked = c.reveal.annotations.filter((a) => a.kind === "normal").length;
      if (checked < 2 || checked > 4) errors.push(`${where}: a normal case needs 2 to 4 pins with kind "normal"; found ${checked}`);
      if (NORMAL_TAGS.filter((t) => c.tags.includes(t)).length !== 1) errors.push(`${where}: a normal case needs exactly one of the tags "cleared" and "not-cleared"`);
    }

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
  for (const t of NORMAL_TAGS) {
    if (!normals.some((c) => c.tags.includes(t))) errors.push(`${file}: no normal case is tagged "${t}"; a clear film must not always mean the same plan`);
  }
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

// Step 2 format rules (adopted 2026-12-25). Fail blocks publish, warn asks for author review.

/** The per-pack flag: these packs are only reported. Remove a pack here in the commit that rewrites it. New packs fail by default. */
export const STEP2_LEGACY_PACKS: readonly string[] = [
  "ankle-weber",
];

/** Author tags the rules read, in the case's existing `tags`. */
export const STEP2_TAGS = {
  trauma: "trauma",
  nonLimb: "non-limb",
  homogeneous: "homogeneous-options",
  demographics: "demographics-relevant",
} as const;

export interface DistractorNote {
  /** The wrong option, word for word. */
  option: string;
  /** The mistake that leads here. */
  error: string;
  category: ErrorCategory;
  why: string;
}

/** Fields a Step 2 case adds to Case. */
export type Step2Case = Omit<Case, "questions" | "reveal" | "fieldVariant"> & {
  /** Default short. */
  lengthTier?: "short" | "extraction";
  /** Exact pieces of the history. */
  keyInfo?: string[];
  questions: (Question & { distractors?: DistractorNote[] })[];
  reveal: Case["reveal"] & { attendingTip?: string };
  fieldVariant?: Case["fieldVariant"] & { distractors?: DistractorNote[] };
};

/** case.schema.json plus the Step 2 fields and up to 5 options on every question. */
function step2Schema(base: object): object {
  // shortcut: patched here so legacy packs keep the strict schema; move into case.schema.json when no pack is legacy.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- JSON Schema is untyped
  const s = structuredClone(base) as any;
  delete s.$id; // two schemas with one id cannot share an Ajv instance
  const text = { type: "string" };
  const distractors = {
    type: "array",
    items: {
      type: "object", additionalProperties: false, required: ["option", "error", "why"],
      properties: { option: text, error: text, category: text, why: text },
    },
  };
  const { question, case: c, fieldVariant } = s.definitions;
  question.properties.distractors = distractors;
  for (const q of c.properties.questions.items) delete q.allOf[1].properties.options;
  c.properties.lengthTier = { enum: ["short", "extraction"] };
  c.properties.keyInfo = { type: "array", items: text };
  c.properties.reveal.properties.attendingTip = text;
  fieldVariant.properties.distractors = distractors;
  fieldVariant.properties.options.maxItems = 5;
  fieldVariant.properties.correctIndex.maximum = 4;
  return s;
}

/** The five approved for new questions (specs/case-template.md section 3). */
export const APPROVED_LEAD_INS: readonly string[] = [
  "Which of the following is the most appropriate next step in management?",
  "Which of the following is the most likely diagnosis?",
  "Which of the following is the most appropriate next step in diagnosis?",
  "Which of the following is the strongest risk factor for this injury?",
  "Which of the following laboratory findings is most likely in this patient?",
];

export const LEAD_INS: readonly string[] = [
  ...APPROVED_LEAD_INS,
  // Already used by cases in content/. Do not add wording here without approval.
  "Which structure is fractured?",
  "Which structure is injured?",
  "Which of the following best describes the injury?",
  MIXED_LOCATE_PROMPT,
  "Which classification best applies?",
  "Which classification best applies to this injury?",
  MIXED_CLASSIFY_PROMPT,
  "Which of the following is the most appropriate immediate next step in management?",
  "Which of the following is the most appropriate definitive management?",
];

export const STEP2_RULES = {
  opener: "fail", timeline: "fail", setting: "fail", vitals: "fail",
  "lead-in-approved": "fail", "lead-in-question-mark": "fail", "lead-in-single-task": "fail", "negative-stem": "fail",
  "five-options": "fail", absolutes: "fail", "all-none-of-above": "fail", "distractor-rationale": "fail", "error-category": "fail",
  "key-info": "fail", "attending-tip": "fail", "attending-tip-length": "fail", "em-dash": "fail",
  "stem-length": "warn", neurovascular: "warn", homogeneity: "warn", "longest-option": "warn", "key-longest-share": "warn",
  "vague-frequency": "warn", "option-order": "warn", "cue-word": "warn", "double-option": "warn", demographics: "warn",
} as const;
export type Step2Rule = keyof typeof STEP2_RULES;

export interface Step2Finding {
  rule: Step2Rule;
  level: "fail" | "warn";
  /** Null for a whole-pack finding. */
  caseId: string | null;
  where: string;
  message: string;
}

const OPENER = /^An? ([\w-]+ ){0,3}?\d{1,3}-(year|month|week|day)-old ([\w-]+ ){0,3}?(woman|man|girl|boy|female|male)\b/i;
const COUNT = String.raw`(\d+(\.\d+)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|a few|an? half)`;
// Years count only as "2-year history": "booster 7 years ago" does not date the injury.
const TIMELINE = new RegExp(
  String.raw`\b${COUNT}[ -](minute|hour|day|week|month)s? (ago|after|before|earlier|later|prior|of|history)\b` +
    String.raw`|\b(for|over|within|in) (the )?((past|last) )?${COUNT} (minute|hour|day|week|month)s?\b` +
    String.raw`|\b\d+[ -]years? history\b|\b(yesterday|today|tonight|this (morning|afternoon|evening)|last night|(the )?(day|night|morning) (after|before))\b`,
  "i",
);
/** Where care is given. "At home" and "in a residential facility" say where the patient fell. */
const SETTING =
  /\b(emergency (department|room)|urgent care|trauma (bay|center)|clinic|office|hospital|health (post|station|center)|aid station|sideline|operating room|intensive care unit)\b/i;
const VITALS: [string, RegExp][] = [
  ["pulse", /\b(pulse|heart rate)( rate)?( is| of)? \d{2,3}\b/i],
  ["blood pressure", /\bblood pressure( is| of)? \d{2,3}\/\d{2,3}\b/i],
  ["respirations", /\brespirat(ions|ory rate)( are| is| of)? \d{1,2}\b/i],
];
const NEGATIVE = /\b(except|not|least)\b/i;
const ABSOLUTE = /\b(always|never|all|none|only)\b/i;
const VAGUE = /\b(usually|often|frequently|sometimes|occasionally|rarely|commonly|generally|typically|seldom)\b/i;
const PERFUSION = /\b(pulses?|capillary refill|perfus\w+|doppler)\b/i;
const SENSATION = /\b(sensation|sensory|numb\w*|paresthesias?|light touch)\b/i;
// shortcut: common terms only, no list of nationalities; extend it if authors use others.
const DEMOGRAPHIC =
  /\b(white|black) (woman|man|girl|boy|patient)\b|\b(asian|hispanic|latin[oax]|african[- ]american|caucasian|native american|indigenous|immigrant|refugee|undocumented|homeless|muslim|jewish|christian|hindu|buddhist|gay|lesbian|bisexual|transgender)\b/i;
const CUE_IGNORED = new Set(["fracture", "fractured", "injury", "right", "after", "without", "shows", "shown", "which", "following"]);

const words = (s: string): string[] => s.trim().split(/\s+/).filter(Boolean);
const median = (ns: number[]): number => {
  const s = [...ns].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const contentWords = (s: string): Set<string> =>
  new Set((s.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((w) => !CUE_IGNORED.has(w)));

function isOrdered(options: string[]): boolean {
  const compare = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });
  const rising = options.every((o, i) => i === 0 || compare(options[i - 1], o) <= 0);
  const falling = options.every((o, i) => i === 0 || compare(options[i - 1], o) >= 0);
  return rising || (falling && options.every((o) => /^\d/.test(o)));
}

/** Every Step 2 finding for one pack that already passed its schema, legacy or not. */
export function step2Findings(name: string, pack: Case[]): Step2Finding[] {
  const found: Step2Finding[] = [];
  let sets = 0;
  let keyLongest = 0;

  (pack as Step2Case[]).forEach((c, i) => {
    const add = (rule: Step2Rule, message: string) =>
      found.push({ rule, level: STEP2_RULES[rule], caseId: c.id, where: `${name}.json[${i}] (${c.id})`, message });
    const tagged = (t: string) => c.tags.includes(t);
    const stem = c.history;

    if (!OPENER.test(stem)) add("opener", 'the first sentence must open with age and sex, like "A 24-year-old woman"');
    if (!TIMELINE.test(stem)) add("timeline", 'the history needs a time expression, like "3 hours after"');
    if (!SETTING.test(stem)) add("setting", "the history must name the care setting");
    if (tagged(STEP2_TAGS.trauma)) {
      const missing = VITALS.filter(([, re]) => !re.test(stem)).map(([v]) => v);
      if (missing.length) add("vitals", `a trauma case needs vitals with numbers; missing ${missing.join(", ")}`);
    }
    if (/\b(EXCEPT|NOT|LEAST)\b/.test(stem)) add("negative-stem", "the history uses EXCEPT, NOT or LEAST");
    if (JSON.stringify(c).includes("\u2014")) add("em-dash", "the case contains an em dash");

    if (!c.keyInfo?.some((k) => k.trim())) add("key-info", "keyInfo is missing or empty");
    for (const k of c.keyInfo ?? []) {
      if (!k.trim() || !stem.includes(k)) add("key-info", `keyInfo "${k}" is not an exact piece of the history`);
    }
    const tip = c.reveal.attendingTip ?? "";
    if (!tip.trim()) add("attending-tip", "reveal.attendingTip is missing or empty");
    if (words(tip).length > 40) add("attending-tip-length", `reveal.attendingTip is ${words(tip).length} words; 40 at most`);

    const [low, high] = c.lengthTier === "extraction" ? [130, 280] : [50, 120];
    const length = words(stem).length;
    if (length < low || length > high) add("stem-length", `the history is ${length} words; expected ${low} to ${high}`);
    const intact = /\bneurovascular(ly)? (exam\w* is )?(intact|normal)\b/i.test(stem);
    if (!tagged(STEP2_TAGS.nonLimb) && !intact && !(PERFUSION.test(stem) && SENSATION.test(stem))) {
      add("neurovascular", "a limb case should state perfusion and sensation");
    }
    if (!tagged(STEP2_TAGS.homogeneous)) add("homogeneity", `the author has not tagged the options "${STEP2_TAGS.homogeneous}"`);
    const demographic = stem.match(DEMOGRAPHIC);
    if (demographic && !tagged(STEP2_TAGS.demographics)) {
      add("demographics", `"${demographic[0]}" needs the tag "${STEP2_TAGS.demographics}", or should be cut`);
    }

    for (const q of c.questions) {
      if (!LEAD_INS.includes(q.prompt)) add("lead-in-approved", `${q.kind} lead-in "${q.prompt}" is not on the approved list`);
      if (!q.prompt.endsWith("?")) add("lead-in-question-mark", `${q.kind} lead-in must end with a question mark`);
      if (/\band\b|;|\?.*\?/i.test(q.prompt)) add("lead-in-single-task", `${q.kind} lead-in asks more than one thing`);
      if (NEGATIVE.test(q.prompt)) add("negative-stem", `${q.kind} lead-in uses EXCEPT, NOT or LEAST`);
      if (VAGUE.test(q.prompt)) add("vague-frequency", `${q.kind} lead-in uses "${q.prompt.match(VAGUE)![0]}"`);
    }

    // The rural question has its own stem but no lead-in field.
    const questions = [
      ...c.questions.map((q) => ({ ...q, stem })),
      ...(c.fieldVariant ? [{ ...c.fieldVariant, kind: "rural", stem: `${stem} ${c.fieldVariant.setting} ${c.fieldVariant.stem}` }] : []),
    ];
    for (const q of questions) {
      const key = q.options[q.correctIndex];
      const wrong = q.options.filter((_, j) => j !== q.correctIndex);

      if (q.options.length !== 5) add("five-options", `${q.kind} has ${q.options.length} options; needs exactly 5`);
      for (const o of q.options) {
        if (/\b(all|none) of (the above|these)\b/i.test(o)) add("all-none-of-above", `${q.kind} option "${o}"`);
        const absolute = o.match(ABSOLUTE);
        if (absolute) add("absolutes", `${q.kind} option "${o}" uses "${absolute[0]}"`);
        const vague = o.match(VAGUE);
        if (vague) add("vague-frequency", `${q.kind} option "${o}" uses "${vague[0]}"`);
        // ORIF is one operation.
        if (/\b(and|plus|then)\b|;|\+/i.test(o.replace(/reduction and (internal )?fixation/gi, "fixation"))) {
          add("double-option", `${q.kind} option "${o}" joins two actions`);
        }
      }
      for (const o of wrong) {
        const note = q.distractors?.find((d) => d.option === o);
        if (!note?.why.trim() || !note.error.trim()) add("distractor-rationale", `${q.kind} option "${o}" needs a distractors entry with error and why`);
      }
      for (const d of q.distractors ?? []) {
        if (!wrong.includes(d.option)) add("distractor-rationale", `${q.kind} distractors entry "${d.option}" is not a wrong option`);
        const allowed: readonly string[] = q.kind === "locate" || q.kind === "classify" ? FILM_ERRORS : PLAN_ERRORS;
        if (!allowed.includes(d.category)) add("error-category", `${q.kind} option "${d.option}" needs one of: ${allowed.join(", ")}`);
      }

      const lengths = q.options.map((o) => o.length);
      const ratio = Math.max(...lengths) / median(lengths);
      if (ratio > 1.6) add("longest-option", `${q.kind} longest option is ${ratio.toFixed(2)}x the median; 1.6x at most`);
      // "No fracture visible" has a fixed place at the end of a mixed pack's list.
      if (!isOrdered(q.options.filter((o) => o !== NO_FRACTURE))) add("option-order", `${q.kind} options are not in alphabetical or numeric order`);
      const inWrong = contentWords(wrong.join(" "));
      const inStem = contentWords(q.stem);
      const cues = [...contentWords(key)].filter((w) => inStem.has(w) && !inWrong.has(w));
      if (cues.length) add("cue-word", `${q.kind} key shares "${cues.join(", ")}" with the history; no other option does`);

      sets++;
      if (wrong.every((o) => key.length > o.length)) keyLongest++;
    }
  });

  if (keyLongest / sets > 0.4) {
    found.push({
      rule: "key-longest-share", level: "warn", caseId: null, where: `${name}.json`,
      message: `the key is the longest option in ${keyLongest} of ${sets} questions; 40% at most`,
    });
  }
  return found;
}

/** Step 2 findings for every readable pack. Report only: validatePacks does the blocking. */
export function step2Report(packs: PackFile[]): Step2Finding[] {
  return packs.flatMap((p) => (Array.isArray(p.data) ? step2Findings(p.name, p.data as Case[]) : []));
}

// Walkthrough Step 2 rules (specs/walkthrough.md). Here, not in walkthrough.ts, because that file ships to the browser.

export interface WalkthroughCoverage {
  id: string;
  /** The headline opens like a Step 2 vignette. */
  preceptor: boolean;
  nodes: Record<FactNode, boolean>;
  /** The linked case is tagged trauma, so the ABCs node is required. */
  trauma: boolean;
  questions: number;
  leadIns: number;
  conversational: number;
  fiveOptions: number;
  /** Empty means every blocking rule passes. */
  errors: string[];
}

export function walkthroughCoverage(w: Walkthrough, c: Case): WalkthroughCoverage {
  const errors: string[] = [];
  const add = (rule: string, message: string) => errors.push(`${w.id}: [${rule}] ${message}`);
  const pres = w.steps.find((s) => s.type === "presentation");
  const headline = pres?.headline ?? "";
  const lists = [pres?.facts ?? [], pres?.examine ?? []];
  const textOf = (n: FactNode) => lists.flat().filter((f) => f.node === n && f.text.trim()).map((f) => f.text).join(" ");
  const nodes = Object.fromEntries(FACT_NODES.map((n) => [n, textOf(n) !== ""])) as Record<FactNode, boolean>;
  const trauma = c.tags.includes(STEP2_TAGS.trauma);

  const opener: [string, RegExp][] = [["age and sex first", OPENER], ["a time since injury", TIMELINE], ["the care setting", SETTING]];
  const missing = opener.filter(([, re]) => !re.test(headline)).map(([name]) => name);
  if (missing.length) add("preceptor", `the headline needs ${missing.join(", ")}`);

  for (const n of FACT_NODES) if (!nodes[n] && (n !== "abcs" || trauma)) add("node-missing", `no ${n} node in the presentation`);
  for (const list of lists) {
    const order = list.flatMap((f) => (f.node ? [FACT_NODES.indexOf(f.node)] : []));
    if (order.some((n, i) => i > 0 && n < order[i - 1])) add("node-order", `nodes must run ${FACT_NODES.join(", ")}`);
  }
  if (nodes.abcs) {
    if (pres?.facts[0]?.node !== "abcs") add("abcs-first", "the ABCs node must be the first fact, shown without a tap");
    const absent = VITALS.filter(([, re]) => !re.test(textOf("abcs"))).map(([v]) => v);
    if (absent.length) add("abcs-vitals", `the ABCs node needs numbers; missing ${absent.join(", ")}`);
  }
  const nv = textOf("neurovascular");
  if (nodes.neurovascular && !(PERFUSION.test(nv) && SENSATION.test(nv))) add("neurovascular", "the node must state perfusion and sensation");

  const questions = w.steps.flatMap((s) => ("question" in s ? [s.question] : []));
  for (const q of questions) {
    if (APPROVED_LEAD_INS.includes(q.prompt) === Boolean(q.conversational)) {
      add("lead-in", q.conversational ? "an approved lead-in is marked conversational" : `"${q.prompt}" is not one of the five approved lead-ins`);
    }
    if (q.options.length !== 5) add("five-options", `"${q.prompt}" has ${q.options.length} options; needs exactly 5`);
    q.options.forEach((o, i) => {
      if (i === q.correctIndex) {
        if (o.error || o.category) add("distractor-error", `the key "${o.text}" carries an error`);
        return;
      }
      if (!o.error?.trim()) add("distractor-error", `option "${o.text}" needs a named error`);
      if (!(PLAN_ERRORS as readonly (string | undefined)[]).includes(o.category)) add("error-category", `option "${o.text}" needs one of: ${PLAN_ERRORS.join(", ")}`);
    });
  }
  return {
    id: w.id, preceptor: missing.length === 0, nodes, trauma, errors,
    questions: questions.length,
    leadIns: questions.filter((q) => APPROVED_LEAD_INS.includes(q.prompt)).length,
    conversational: questions.filter((q) => q.conversational).length,
    fiveOptions: questions.filter((q) => q.options.length === 5).length,
  };
}
