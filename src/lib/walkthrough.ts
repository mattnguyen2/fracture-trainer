// Walkthrough mode (specs/walkthrough.md): one patient's care, step by step. Presentation (sparse or
// rich), a basic-medicine gate before imaging, a tier-honest imaging reveal, locate and classify
// (reused from the linked case, as in Learn), management tailored to the capability tier, an
// optional hard stop (compartment syndrome style fail state), and an outcome reveal.
// Pure: no clock, no storage, no Math.random. Content lives in content/walkthroughs/*.json.

import type { ErrorCategory } from "./errors";
import { wordOverlap, type DecideMode } from "./field";
import { scheduleCase } from "./scheduler";
import type { Case, FieldSource, Progress, Question, WalkRun } from "./types";

// ---------------------------------------------------------------------------------------------
// Content shapes

/** Where the patient is. Ordered from least to most capable. */
export type Tier = "health-post" | "district" | "regional" | "standard";
export const TIERS: Tier[] = ["health-post", "district", "regional", "standard"];

export const TIER_LABEL: Record<Tier, string> = {
  "health-post": "Health post",
  district: "District hospital",
  regional: "Regional hospital",
  standard: "Standard clinical",
};

/** What an option needs the place to have. A tier can only offer options it has. */
export type Capability =
  | "analgesia"
  | "dressing"
  | "splint"
  | "tetanus-vaccine"
  | "parenteral-antibiotics"
  | "local-anesthetic"
  | "phone"
  | "transfer"
  | "xray"
  | "plaster"
  | "procedural-sedation"
  | "operating-room"
  | "ct"
  | "orthopedist"
  | "internal-fixation"
  | "mri"
  | "opioid"
  | "oxygen"
  | "traction"
  | "closed-reduction"
  | "external-fixation"
  | "fasciotomy"
  | "tetanus-immune-globulin";

const HEALTH_POST: Capability[] = [
  "analgesia", "dressing", "splint", "tetanus-vaccine", "local-anesthetic", "phone", "transfer",
];
const DISTRICT: Capability[] = [
  ...HEALTH_POST, "parenteral-antibiotics", "opioid", "oxygen", "tetanus-immune-globulin", "xray", "plaster", "procedural-sedation",
];
const REGIONAL: Capability[] = [
  ...DISTRICT, "operating-room", "closed-reduction", "traction", "external-fixation", "fasciotomy",
];

/** What each tier has by default: the "supported" cells of specs/capability-tiers.md. */
export const TIER_CAPABILITIES: Record<Tier, Capability[]> = {
  "health-post": HEALTH_POST,
  district: DISTRICT,
  regional: REGIONAL,
  standard: [...REGIONAL, "internal-fixation", "orthopedist", "ct", "mri"],
};

/**
 * The "modeled" cells: some places at this tier have it, most cannot be assumed to. A walkthrough
 * may use one only by listing it in `stipulates` and saying so in that step's tierLine. Anything in
 * neither table is unsupported at the tier and is only ever a reason to transfer.
 */
export const MODELED_CAPABILITIES: Record<Tier, Capability[]> = {
  "health-post": ["parenteral-antibiotics", "opioid", "closed-reduction"],
  district: ["operating-room", "closed-reduction", "traction", "external-fixation", "fasciotomy"],
  regional: ["internal-fixation", "orthopedist", "ct"],
  standard: [],
};

/** How a tierLine names each capability that can be stipulated. */
const STIPULATED_AS: Partial<Record<Capability, string>> = {
  "parenteral-antibiotics": "\\bIV (?:antibiotic|cefazolin|benzylpenicillin)",
  opioid: "\\b(?:opioid|morphine|codeine)",
  "closed-reduction": "\\b(?:closed reduction|reduce[sd]? fractures)",
  "operating-room": "\\b(?:operating room|theatre)",
  traction: "\\btraction",
  "external-fixation": "\\bexternal fixat",
  fasciotomy: "\\bfasciotom",
  "internal-fixation": "\\b(?:internal fixation|implants?|plates?|screws?|nails?)",
  orthopedist: "\\borthop(?:a)?edi",
  ct: "\\bCT\\b",
};

/** Option wording that means a capability is used on site, so a missing `requires` is still caught. */
const IMPLIED: [RegExp, Capability][] = [
  [/\b(opioid|morphine|codeine)/i, "opioid"],
  [/\boxygen\b/i, "oxygen"],
  [/\btraction\b/i, "traction"],
  [/\bexternal fixat/i, "external-fixation"],
  [/\bfasciotom/i, "fasciotomy"],
  [/\bimmune globulin|\bTIG\b/i, "tetanus-immune-globulin"],
  [/\b(plaster|cast)\b/i, "plaster"],
  [/\b(IV|intravenous) (antibiotic|cefazolin|benzylpenicillin)/i, "parenteral-antibiotics"],
  [/\bCT\b/, "ct"],
  [/\bMRI\b/, "mri"],
];

/** Not stocked at clinic level at all (Essential Trauma Care 2026, Table 12). */
const HOSPITAL_ANTIBIOTIC = /\b(cefazolin|gentamicin|clindamycin|ceftriaxone)\b/i;

/** True when the line says the place has it ("no orthopedist" does not count). */
function lineStates(line: string, cap: Capability): boolean {
  const word = STIPULATED_AS[cap];
  if (!word) return false;
  const negated = new RegExp(`\\b(?:no|not|without|nor)\\b[^.,;:]*?${word}`, "gi");
  return new RegExp(word, "i").test(line.replace(negated, ""));
}

export type Grade = "A" | "B" | "C" | "D";

/** A cited clinical claim shown in the explanation: text, source (index into sources), evidence grade. */
export interface Claim {
  text: string;
  source: number;
  grade: Grade;
}

export interface WOption {
  text: string;
  /** Wrong options only: the mistake that leads here, and its category (specs/error-taxonomy.md). */
  error?: string;
  category?: ErrorCategory;
  /** Why this option is right (the key) or wrong (a distractor). Shown after the answer locks. */
  why: string;
  /** What the place must have for this option to be possible. */
  requires?: Capability[];
}

export interface WQuestion {
  /** What has just happened, shown above the prompt. */
  stem?: string;
  /** An approved lead-in (APPROVED_LEAD_INS), unless conversational. */
  prompt: string;
  /** The patient or family asks for advice, so the prompt keeps its own words. */
  conversational?: boolean;
  options: WOption[];
  /** Index into options in authored order (shuffled at runtime). */
  correctIndex: number;
  /** The teaching point, shown with every option's why. */
  explanation: string;
  claims: Claim[];
}

/** Presentation nodes in Step 2 order (specs/walkthrough.md). */
export const FACT_NODES = ["abcs", "pmh", "meds", "exam", "neurovascular"] as const;
export type FactNode = (typeof FACT_NODES)[number];

export interface Fact {
  /** Left out for facts that are not a node, like the transfer distance. */
  node?: FactNode;
  label: string;
  text: string;
}

export interface OutcomeText {
  /** The consequence when this track's management answer was right. */
  right: string;
  /** The consequence of the wrong path. */
  wrong: string;
}

export type Track = "standard" | "field";

export type Step =
  | {
      type: "presentation";
      tier: Tier;
      /** Capability line: what this place has and does not have, transfer time and cost. */
      tierLine: string;
      /** Modeled capabilities this place has; the tierLine must say so (MODELED_CAPABILITIES). */
      stipulates?: Capability[];
      /** The preceptor's opening: age, sex, setting, timing, mechanism. */
      headline: string;
      /** Shown at once (rich presentations carry many). */
      facts: Fact[];
      /** Sparse presentations: the learner picks what to ask or examine first, one tap each. */
      examine?: Fact[];
    }
  | { type: "gate"; tier: Tier; question: WQuestion }
  | {
      type: "manage";
      tier: Tier;
      /** standard = Standard clinical track, field = Rural track. Mixed asks both, standard first. */
      track: Track;
      /** Setting line shown above the question (required when the tier differs from the presentation). */
      tierLine?: string;
      /** Modeled capabilities this place has; the tierLine must say so (MODELED_CAPABILITIES). */
      stipulates?: Capability[];
      question: WQuestion;
    }
  | {
      type: "hardStop";
      tier: Tier;
      question: WQuestion;
      /** Shown when the answer is wrong. The case stops: a fail state, not a points loss. */
      fail: { title: string; detail: string };
    }
  /** Imaging reveal. film: on site. delayed-film: after the transfer decision, elsewhere. */
  | { type: "imaging"; mode: "film" | "delayed-film"; text: string }
  | { type: "info"; title: string; text: string }
  | { type: "locate" }
  | { type: "classify" }
  | {
      type: "outcome";
      standard?: OutcomeText;
      field?: OutcomeText;
      followUp: string;
      claims: Claim[];
    };

export interface Walkthrough {
  id: string;
  title: string;
  /** The existing case whose films, locate, classify and science card this walkthrough reuses. */
  caseId: string;
  density: "sparse" | "moderate" | "rich";
  steps: Step[];
  summary: {
    pearl: string;
    /** Why the right answer differs between tracks (Mixed contrast line). Required with both tracks. */
    contrastBecause?: string;
    /** Shown when the Rural track was asked. */
    fieldNotes?: { changes: string; unchanged: string; transferTrigger: string };
  };
  sources: FieldSource[];
}

// ---------------------------------------------------------------------------------------------
// Steps as asked under a setting

export function tracksOf(w: Walkthrough): Track[] {
  const t = new Set(w.steps.flatMap((s) => (s.type === "manage" ? [s.track] : [])));
  return (["standard", "field"] as Track[]).filter((x) => t.has(x));
}

/**
 * Tracks asked under the learner's setting (same rule as Learn's caseMode): with both tracks,
 * Standard clinical asks standard, Rural asks field, Mixed asks both (standard then field). With one
 * track, that track is asked whatever the setting.
 */
export function askedTracks(w: Walkthrough, mode: DecideMode): Track[] {
  const tracks = tracksOf(w);
  if (tracks.length < 2) return tracks;
  if (mode === "standard") return ["standard"];
  if (mode === "field") return ["field"];
  return ["standard", "field"];
}

/** Effective setting of the walkthrough (for labels): paired only when both tracks are asked. */
export function walkthroughMode(w: Walkthrough, mode: DecideMode): DecideMode {
  const t = askedTracks(w, mode);
  if (t.length === 2) return "paired";
  return t[0] === "field" ? "field" : "standard";
}

/** The steps asked under a setting, in order. */
export function stepsFor(w: Walkthrough, mode: DecideMode): Step[] {
  const tracks = askedTracks(w, mode);
  return w.steps.filter((s) => s.type !== "manage" || tracks.includes(s.track));
}

export type QuestionStep = Extract<Step, { type: "gate" | "manage" | "hardStop" | "locate" | "classify" }>;

export function isQuestionStep(s: Step): s is QuestionStep {
  return s.type === "gate" || s.type === "manage" || s.type === "hardStop" || s.type === "locate" || s.type === "classify";
}

/** Locate and classify come from the linked case; gate, manage and hard stop are authored. */
export function caseQuestion(c: Case, s: Step): Question | null {
  if (s.type === "locate") return c.questions[0];
  if (s.type === "classify") return c.questions[1];
  return null;
}

/** Correct answer (authored index) of a question step. */
export function keyOf(c: Case, s: Step): number {
  const q = caseQuestion(c, s);
  if (q) return q.correctIndex;
  if (s.type === "gate" || s.type === "manage" || s.type === "hardStop") return s.question.correctIndex;
  return -1;
}

export function optionCount(c: Case, s: Step): number {
  const q = caseQuestion(c, s);
  if (q) return q.options.length;
  if (s.type === "gate" || s.type === "manage" || s.type === "hardStop") return s.question.options.length;
  return 0;
}

/** Index of the imaging step, or -1. */
export function imagingIndex(steps: Step[]): number {
  return steps.findIndex((s) => s.type === "imaging");
}

/**
 * Films that may be on screen at step i: none before the imaging reveal (the case must be
 * answerable from history, exam and setting), then the case's question films. Never the
 * reveal-only teaching image: that appears only on the final summary.
 */
export function filmsVisibleAt(steps: Step[], i: number): boolean {
  const img = imagingIndex(steps);
  return img >= 0 && i >= img;
}

// ---------------------------------------------------------------------------------------------
// Flow (pure reducer)

export type WPhase = "step" | "summary";

export interface WFlowState {
  steps: Step[];
  pos: number;
  phase: WPhase;
  /** Authored-order answer per step (null: not a question, or not answered). */
  answers: (number | null)[];
  /** A hard stop was answered wrong: the case stopped there. */
  failed: boolean;
}

export type WAction =
  | { type: "answer"; authoredIndex: number }
  | { type: "continue" };

export function initWalk(w: Walkthrough, mode: DecideMode): WFlowState {
  const steps = stepsFor(w, mode);
  return { steps, pos: 0, phase: "step", answers: steps.map(() => null), failed: false };
}

export function walkReducer(state: WFlowState, action: WAction): WFlowState {
  switch (action.type) {
    case "answer": {
      const s = state.steps[state.pos];
      // Answer locks: a second tap is ignored, and only question steps take answers.
      if (state.phase !== "step" || !isQuestionStep(s) || state.answers[state.pos] !== null) return state;
      const answers = [...state.answers];
      answers[state.pos] = action.authoredIndex;
      return { ...state, answers };
    }
    case "continue": {
      if (state.phase !== "step") return state;
      const s = state.steps[state.pos];
      if (isQuestionStep(s) && state.answers[state.pos] === null) return state; // no skipping
      if (s.type === "hardStop" && state.answers[state.pos] !== s.question.correctIndex) {
        // Fail state: the case stops here. The explanation was already shown on the question screen.
        return { ...state, failed: true, phase: "summary" };
      }
      if (state.pos < state.steps.length - 1) return { ...state, pos: state.pos + 1 };
      return { ...state, phase: "summary" };
    }
  }
}

export interface WalkResult {
  locate: boolean;
  classify: boolean;
  /** Every gate question right. */
  gate: boolean;
  /** Every asked management question right (per track). */
  manage: Partial<Record<Track, boolean>>;
  /** undefined when the walkthrough has no hard stop on the asked path. */
  hardStop?: boolean;
  failed: boolean;
}

export function walkResult(state: WFlowState, c: Case): WalkResult {
  const right = (i: number) => state.answers[i] !== null && state.answers[i] === keyOf(c, state.steps[i]);
  const idx = (pred: (s: Step) => boolean) => state.steps.map((s, i) => (pred(s) ? i : -1)).filter((i) => i >= 0);
  const all = (ix: number[]) => ix.every(right);
  const manage: Partial<Record<Track, boolean>> = {};
  for (const t of ["standard", "field"] as Track[]) {
    const ix = idx((s) => s.type === "manage" && s.track === t);
    if (ix.length) manage[t] = all(ix);
  }
  const hs = idx((s) => s.type === "hardStop");
  return {
    locate: all(idx((s) => s.type === "locate")),
    classify: all(idx((s) => s.type === "classify")),
    gate: all(idx((s) => s.type === "gate")),
    manage,
    hardStop: hs.length ? all(hs) : undefined,
    failed: state.failed,
  };
}

/**
 * Q1, Q2, Q3 for the scheduler (same shape as Learn). Q3 is the weaker of the gate and management
 * results (every asked track), and a hard stop failure makes it wrong whatever else was right.
 */
export function walkSchedulerCorrect(r: WalkResult): [boolean, boolean, boolean] {
  const manageOk = Object.values(r.manage).every(Boolean);
  return [r.locate, r.classify, r.gate && manageOk && r.hardStop !== false && !r.failed];
}

/** Mixed contrast line: same film, different story, different right answer, because X. */
export function walkContrastLine(w: Walkthrough): string | null {
  const std = w.steps.find((s) => s.type === "manage" && s.track === "standard");
  const fld = w.steps.find((s) => s.type === "manage" && s.track === "field");
  if (!std || !fld || std.type !== "manage" || fld.type !== "manage" || !w.summary.contrastBecause) return null;
  const key = (q: WQuestion) => q.options[q.correctIndex].text;
  return `Same film, different story, different right answer. Standard clinical: ${key(std.question)}. Rural: ${key(fld.question)}. Because ${w.summary.contrastBecause}`;
}

// ---------------------------------------------------------------------------------------------
// Validator (content rules; tests/walkthrough.test.ts runs it on content/walkthroughs)

const IMAGING = /\b(x-?ray|radiograph|film|ct|mri|scan|ultrasound|angiograph)/i;
const TRAVEL = /\b(trip|transfer|send|refer|district|hospital|bus|travel)/i;

/**
 * What the place has at a step: the tier's defaults plus what the step stipulates, plus what the
 * presentation stipulates when it is the same tier (the same place).
 */
export function capabilitiesAt(w: Walkthrough, s: Step): Capability[] {
  if (!("tier" in s)) return [];
  const pres = w.steps[0];
  const here = pres.type === "presentation" && pres.tier === s.tier ? (pres.stipulates ?? []) : [];
  const own = s.type === "manage" ? (s.stipulates ?? []) : [];
  return [...new Set([...TIER_CAPABILITIES[s.tier], ...here, ...own])];
}

/** The capability lines the learner has read about the place at a step. */
function placeLines(w: Walkthrough, s: Step): string {
  if (!("tier" in s)) return "";
  const pres = w.steps[0];
  const here = pres.type === "presentation" && pres.tier === s.tier ? pres.tierLine : "";
  return `${here} ${s.type === "manage" ? (s.tierLine ?? "") : ""}`;
}

function questionsOf(w: Walkthrough): { where: string; tier: Tier; has: Capability[]; lines: string; q: WQuestion }[] {
  return w.steps.flatMap((s, i) =>
    s.type === "gate" || s.type === "manage" || s.type === "hardStop" ? [{ where: `step ${i} (${s.type})`, tier: s.tier, has: capabilitiesAt(w, s), lines: placeLines(w, s), q: s.question }] : [],
  );
}

/** Every user-facing string in a walkthrough, for the em dash rule. */
export function walkthroughStrings(w: Walkthrough): string[] {
  const out: string[] = [w.title, w.summary.pearl, w.summary.contrastBecause ?? ""];
  if (w.summary.fieldNotes) out.push(...Object.values(w.summary.fieldNotes));
  for (const s of w.steps) {
    if (s.type === "presentation") out.push(s.tierLine, s.headline, ...[...s.facts, ...(s.examine ?? [])].flatMap((f) => [f.label, f.text]));
    if (s.type === "gate" || s.type === "manage" || s.type === "hardStop") {
      const q = s.question;
      out.push(q.stem ?? "", q.prompt, q.explanation, ...q.options.flatMap((o) => [o.text, o.error ?? "", o.why]), ...q.claims.map((c) => c.text));
    }
    if (s.type === "manage" && s.tierLine) out.push(s.tierLine);
    if (s.type === "hardStop") out.push(s.fail.title, s.fail.detail);
    if (s.type === "imaging" || s.type === "info") out.push(s.text);
    if (s.type === "info") out.push(s.title);
    if (s.type === "outcome") {
      out.push(s.followUp, ...s.claims.map((c) => c.text));
      for (const o of [s.standard, s.field]) if (o) out.push(o.right, o.wrong);
    }
  }
  out.push(...w.sources.map((s) => s.label));
  return out;
}

/** Content errors; empty means valid. */
export function validateWalkthrough(w: Walkthrough, cases: Map<string, Case>): string[] {
  const errors: string[] = [];
  const at = (msg: string) => errors.push(`${w.id}: ${msg}`);
  const c = cases.get(w.caseId);
  if (!c) at(`caseId "${w.caseId}" is not a case`);

  // Structure: presentation first, gate before imaging, locate and classify after it, outcome last.
  const types = w.steps.map((s) => s.type);
  if (types[0] !== "presentation") at("the first step must be the presentation");
  if (types.filter((t) => t === "presentation").length !== 1) at("exactly one presentation step");
  if (types[types.length - 1] !== "outcome") at("the last step must be the outcome");
  if (types.filter((t) => t === "outcome").length !== 1) at("exactly one outcome step");
  for (const t of ["gate", "imaging", "locate", "classify", "manage"] as const) if (!types.includes(t)) at(`missing a ${t} step`);
  if (types.filter((t) => t === "imaging").length > 1) at("at most one imaging step");
  const img = types.indexOf("imaging");
  const firstGate = types.indexOf("gate");
  if (firstGate > img) at("the basic-medicine gate must come before imaging");
  for (const t of ["locate", "classify"] as const) if (types.indexOf(t) < img) at(`${t} must come after the imaging reveal`);
  if (types.indexOf("classify") < types.indexOf("locate")) at("locate comes before classify");
  if (c?.image.noFilm) at("walkthroughs need a case with a film");

  const pres = w.steps[0]?.type === "presentation" ? w.steps[0] : null;
  if (pres) {
    if (!pres.tierLine.startsWith(`${TIER_LABEL[pres.tier]}:`)) at(`the presentation tierLine must open with "${TIER_LABEL[pres.tier]}:"`);
    if (w.density === "sparse" && !(pres.examine && pres.examine.length >= 2)) at("a sparse presentation lets the learner pick what to examine (2 or more examine items)");
    if (w.density === "rich" && pres.facts.length < 5) at("a rich presentation carries at least 5 facts");
    // Only a health post has no film on site: a delayed film must follow a transfer decision.
    const imgStep = w.steps[img];
    if (imgStep?.type === "imaging") {
      const filmOnSite = TIER_CAPABILITIES[pres.tier].includes("xray");
      if (!filmOnSite && imgStep.mode === "film") at(`a ${TIER_LABEL[pres.tier]} has no X-ray: imaging must be a delayed film after transfer`);
      if (!filmOnSite && !w.steps.slice(0, img).some((s) => s.type === "manage" || s.type === "gate")) {
        at("a delayed film must come after the transfer decision");
      }
    }
  }

  // Modeled capabilities: only the stipulable ones, and only when the learner is told.
  for (const [i, s] of w.steps.entries()) {
    if (s.type !== "presentation" && s.type !== "manage") continue;
    for (const cap of s.stipulates ?? []) {
      if (!MODELED_CAPABILITIES[s.tier].includes(cap)) at(`step ${i}: ${cap} cannot be stipulated at a ${TIER_LABEL[s.tier]} (default or unsupported there)`);
      else if (!lineStates(s.tierLine ?? "", cap)) at(`step ${i}: stipulates ${cap} but its tierLine does not say so`);
    }
  }

  // Tracks: standard track is Standard clinical tier; field track is not; Mixed needs a contrast line.
  const tracks = tracksOf(w);
  for (const [i, s] of w.steps.entries()) {
    if (s.type !== "manage") continue;
    if (s.track === "standard" && s.tier !== "standard") at(`step ${i}: the standard management track must be at the Standard clinical tier`);
    if (s.track === "field" && s.tier === "standard") at(`step ${i}: the rural management track needs a rural tier`);
    if (pres && s.tier !== pres.tier && !s.tierLine) at(`step ${i}: management at a different tier needs its own tierLine`);
    if (s.tierLine && !s.tierLine.startsWith(`${TIER_LABEL[s.tier]}:`)) at(`step ${i}: tierLine must open with "${TIER_LABEL[s.tier]}:"`);
  }
  if (tracks.length === 2) {
    const order = w.steps.filter((s) => s.type === "manage").map((s) => (s as { track: Track }).track);
    if (order.indexOf("standard") > order.indexOf("field")) at("standard management comes before rural management");
    if (!w.summary.contrastBecause) at("both tracks need summary.contrastBecause for the Mixed contrast line");
    const std = w.steps.find((s) => s.type === "manage" && s.track === "standard");
    const fld = w.steps.find((s) => s.type === "manage" && s.track === "field");
    if (std?.type === "manage" && fld?.type === "manage") {
      const a = std.question.options[std.question.correctIndex]?.text ?? "";
      const b = fld.question.options[fld.question.correctIndex]?.text ?? "";
      if (wordOverlap(a, b) >= 0.6) at("the rural management key reuses the standard key's wording; it must teach a different decision");
    }
  }
  if (tracks.includes("field") && !w.summary.fieldNotes) at("a rural track needs summary.fieldNotes");
  const outcome = w.steps[w.steps.length - 1];
  if (outcome?.type === "outcome") {
    for (const t of tracks) if (!outcome[t]) at(`outcome needs a ${t} consequence`);
  }

  // Questions: explanation everywhere, a why for every option, cited claims with a grade, tier-honest options.
  for (const { where, tier, has, lines, q } of questionsOf(w)) {
    if (!q.explanation.trim()) at(`${where}: explanation is empty`);
    if (q.correctIndex < 0 || q.correctIndex >= q.options.length) at(`${where}: correctIndex out of range`);
    q.options.forEach((o, k) => {
      if (!o.text.trim()) at(`${where}: option ${k} is empty`);
      if (!o.why.trim()) at(`${where}: option ${k} has no why (no naked right or wrong)`);
      const missing = (o.requires ?? []).filter((cap) => !has.includes(cap));
      if (missing.length) at(`${where}: option ${k} needs ${missing.join(", ")}, which a ${TIER_LABEL[tier]} does not have`);
      if (!TRAVEL.test(o.text)) {
        for (const [word, cap] of IMPLIED) {
          if (word.test(o.text) && !has.includes(cap) && !missing.includes(cap)) at(`${where}: option ${k} uses ${cap}, which a ${TIER_LABEL[tier]} does not have`);
        }
      }
      if (tier === "health-post" && HOSPITAL_ANTIBIOTIC.test(o.text) && !/unusually well stocked/i.test(lines)) {
        at(`${where}: option ${k} offers a hospital antibiotic; the tierLine must say this health post is unusually well stocked`);
      }
      if (!has.includes("xray") && IMAGING.test(o.text) && !TRAVEL.test(o.text)) {
        at(`${where}: option ${k} offers imaging at a ${TIER_LABEL[tier]}, which has none (only a trip or transfer for it)`);
      }
    });
    if (q.claims.length === 0) at(`${where}: needs at least one cited claim with an evidence grade`);
  }
  const allClaims = w.steps.flatMap((s) =>
    s.type === "gate" || s.type === "manage" || s.type === "hardStop" ? s.question.claims : s.type === "outcome" ? s.claims : [],
  );
  for (const cl of allClaims) {
    const src = w.sources[cl.source];
    if (!src) at(`claim "${cl.text.slice(0, 40)}" cites source ${cl.source}, which does not exist`);
    else if (!src.pmid && !src.doi) at(`source "${src.label}" needs a PMID or DOI`);
    if (!["A", "B", "C", "D"].includes(cl.grade)) at(`claim "${cl.text.slice(0, 40)}" needs a grade A to D`);
  }
  for (const s of w.sources) if (!s.pmid && !s.doi) at(`source "${s.label}" needs a PMID or DOI`);
  for (const [i, s] of w.steps.entries()) {
    if (s.type === "hardStop" && (!s.fail.title.trim() || !s.fail.detail.trim())) at(`step ${i}: a hard stop needs a fail title and detail`);
  }

  if (walkthroughStrings(w).some((str) => str.includes("\u2014"))) at("contains an em dash (CLAUDE.md tone rule)");
  return errors;
}

// ---------------------------------------------------------------------------------------------
// Progress (separate from Learn: progress.walkthroughs, never progress.cases)

/** Record a finished walkthrough. Scheduling reuses the case scheduler on the walkthrough's own entry; confidence is only asked in Learn. */
export function recordWalkthrough(
  progress: Progress,
  walkthroughId: string,
  result: WalkResult,
  today: string,
): Progress {
  const prev = progress.walkthroughs?.[walkthroughId];
  const next = scheduleCase(prev, { correct: walkSchedulerCorrect(result), confidence: null }, today);
  const after: Progress = { ...progress, walkthroughs: { ...progress.walkthroughs, [walkthroughId]: next } };
  if (after.walkthroughRun?.id === walkthroughId) delete after.walkthroughRun;
  return after;
}

/**
 * A run left part way, back where it was. Null when it no longer fits the walkthrough (its steps changed since), so the
 * patient starts over.
 * shortcut: answers are option indexes, so reordering a question's options in the content would show a past pick on the wrong
 * option for a run left open across that update; store option text if content starts to be reordered.
 */
export function resumeWalk(w: Walkthrough, c: Case, run: WalkRun): WFlowState | null {
  const fresh = initWalk(w, run.setting);
  if (run.id !== w.id || run.answers.length !== fresh.steps.length || run.pos >= fresh.steps.length) return null;
  const fits = fresh.steps.every((s, i) => {
    const a = run.answers[i];
    if (!isQuestionStep(s) || i > run.pos) return a === null;
    // Every question before this one was answered, and a missed hard stop would have ended the case.
    if (a === null) return i === run.pos;
    return a < optionCount(c, s) && (s.type !== "hardStop" || i === run.pos || a === keyOf(c, s));
  });
  return fits ? { ...fresh, pos: run.pos, answers: run.answers } : null;
}

export interface NextUp {
  kind: "resume" | "start" | "review";
  id: string;
}

/**
 * The one patient the hub offers: the case left part way, else the first not done yet, else the weakest. Weakest: missed last
 * time first, then the lowest share of runs right, then the longest unseen. `steps`: how many steps a run's patient has.
 */
export function nextUp(ids: string[], progress: Progress, steps: (id: string, mode: DecideMode) => number): NextUp | null {
  const run = progress.walkthroughRun;
  if (run && ids.includes(run.id) && run.answers.length === steps(run.id, run.setting)) return { kind: "resume", id: run.id };
  const done = progress.walkthroughs ?? {};
  const fresh = ids.find((id) => !done[id]);
  if (fresh) return { kind: "start", id: fresh };
  const [weakest] = [...ids].sort((a, b) => {
    const [x, y] = [done[a], done[b]];
    return +x.lastCorrect - +y.lastCorrect || x.correctCount / x.attempts - y.correctCount / y.attempts || x.lastSeen.localeCompare(y.lastSeen);
  });
  return weakest ? { kind: "review", id: weakest } : null;
}

/** Page of one walkthrough (also precached by the service worker). */
export function walkthroughHref(id: string): string {
  return `/walkthrough/${encodeURIComponent(id)}`;
}

/** Short label for a step, shown in the header. */
export function stepTitle(s: Step): string {
  switch (s.type) {
    case "presentation": return "Presentation";
    case "gate": return "Before imaging";
    case "imaging": return "Imaging";
    case "locate": return "Locate";
    case "classify": return "Classify";
    case "info": return s.title;
    case "manage": return s.track === "standard" ? "Management (standard clinical)" : "Management (rural)";
    case "hardStop": return "Red flag";
    case "outcome": return "Outcome";
  }
}
