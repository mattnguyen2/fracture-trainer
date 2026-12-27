// Field Setting layer (specs/underserved-field-setting.md Phase 1) and Paired Decide
// (specs/paired-decide.md). Pure helpers. The learner picks a decide mode; a case with a field
// variant is asked in that mode, every other case in standard mode. Q1 and Q2 never change.
//   standard: Q3 standard only.
//   paired:   Q3a standard, then Q3b field (fixed order, so the contrast lands). The default.
//   field:    Q3 field only.

import type { Case, FieldProgress, Progress, Question } from "./types";

export type DecideMode = "standard" | "paired" | "field";
export const DECIDE_MODES: DecideMode[] = ["standard", "paired", "field"];
export const DEFAULT_DECIDE_MODE: DecideMode = "paired";

/**
 * User-facing setting names (specs/walkthrough.md "Naming gap"): labels only, the logic keys stay.
 * Standard clinical = standard, Rural = field, Mixed = paired. Chosen in Settings before a case,
 * read by Learn, daily sets and Walkthrough.
 */
export const SETTING_LABEL: Record<DecideMode, string> = { standard: "Standard clinical", field: "Rural", paired: "Mixed" };
/** Display order in Settings. */
export const SETTING_ORDER: DecideMode[] = ["standard", "field", "paired"];

/** progress.settings key for the mode. */
export const DECIDE_MODE_KEY = "decideMode";
/** Field Setting toggle key from before Paired Decide: true maps to field mode. */
export const LEGACY_FIELD_SETTING_KEY = "fieldSetting";

/** The learner's mode. Unset means paired; the old Field setting toggle, if on, means field. */
export function decideModeOf(progress: Progress): DecideMode {
  const m = progress.settings[DECIDE_MODE_KEY];
  if (m === "standard" || m === "paired" || m === "field") return m;
  if (progress.settings[LEGACY_FIELD_SETTING_KEY] === true) return "field";
  return DEFAULT_DECIDE_MODE;
}

export function withDecideMode(progress: Progress, mode: DecideMode): Progress {
  const settings: Record<string, unknown> = { ...progress.settings, [DECIDE_MODE_KEY]: mode };
  delete settings[LEGACY_FIELD_SETTING_KEY];
  return { ...progress, settings };
}

/** The mode this case is actually asked in: cases without a field variant are always standard. */
export function caseMode(c: Case, mode: DecideMode): DecideMode {
  return c.fieldVariant ? mode : "standard";
}

/** The field variant as a decide Question. Caller checks c.fieldVariant. */
export function fieldQuestion(c: Case): Question {
  const v = c.fieldVariant!;
  return { kind: "decide", prompt: v.stem, options: v.options, correctIndex: v.correctIndex, explanation: v.explanation, distractors: v.distractors };
}

/** Questions in the order asked: 3, or 4 in paired mode (standard Q3 then field Q3). */
export function askedQuestions(c: Case, mode: DecideMode): Question[] {
  const m = caseMode(c, mode);
  const [q1, q2, q3] = c.questions;
  if (m === "field") return [q1, q2, fieldQuestion(c)];
  if (m === "paired") return [q1, q2, q3, fieldQuestion(c)];
  return [q1, q2, q3];
}

/** Whether question i (in asked order) is the field decide question. */
export function isFieldQuestion(mode: DecideMode, i: number): boolean {
  return (mode === "field" && i === 2) || (mode === "paired" && i === 3);
}

/** Index into a case's per-question option shuffles ([3] is the field variant's). */
export function orderIndex(mode: DecideMode, i: number): number {
  return isFieldQuestion(mode, i) ? 3 : i;
}

/** Step label for question i in asked order. */
export function stepLabel(mode: DecideMode, i: number): string {
  if (i === 0) return "Locate";
  if (i === 1) return "Classify";
  if (mode === "paired") return i === 2 ? "Decide (standard clinical)" : "Decide (rural)";
  return mode === "field" ? "Decide (rural)" : "Decide";
}

/** Authored correctIndex per asked question. */
export function answerKey(c: Case, mode: DecideMode): number[] {
  return askedQuestions(c, mode).map((q) => q.correctIndex);
}

/**
 * Q1, Q2, Q3 for the scheduler. In paired mode Q3 is the weaker of the two decide results, so a
 * miss on either one (standard or field) brings the case back soon.
 */
export function schedulerCorrect(mode: DecideMode, correct: boolean[]): [boolean, boolean, boolean] {
  const q3 = mode === "paired" ? correct[2] && correct[3] : correct[2];
  return [correct[0], correct[1], q3];
}

/** Case-level result per track (classify and that track's decide both right); undefined = not asked. */
export function trackResults(mode: DecideMode, correct: boolean[]): { standard?: boolean; field?: boolean } {
  if (mode === "paired") return { standard: correct[1] && correct[2], field: correct[1] && correct[3] };
  if (mode === "field") return { field: correct[1] && correct[2] };
  return { standard: correct[1] && correct[2] };
}

const bump = (prev: FieldProgress | undefined, ok: boolean): FieldProgress => ({
  attempts: (prev?.attempts ?? 0) + 1,
  correctCount: (prev?.correctCount ?? 0) + (ok ? 1 : 0),
});

/**
 * Standard track counts derived from data written before tracks were stored explicitly: then
 * every attempt was standard or field-only, so standard = all attempts minus field attempts.
 */
export function deriveStandardTrack(progress: Progress): Record<string, FieldProgress> {
  const out: Record<string, FieldProgress> = {};
  for (const [id, p] of Object.entries(progress.cases)) {
    const f = progress.field?.[id];
    const attempts = Math.max(0, p.attempts - (f?.attempts ?? 0));
    if (attempts === 0) continue;
    out[id] = { attempts, correctCount: Math.min(attempts, Math.max(0, p.correctCount - (f?.correctCount ?? 0))) };
  }
  return out;
}

/**
 * Count one attempt on each track that was asked. Call after the scheduler's recordAttempt, on
 * progress that came through storage migrate (which fills in progress.standard for older data).
 */
export function recordTracks(progress: Progress, caseId: string, mode: DecideMode, correct: boolean[]): Progress {
  const r = trackResults(mode, correct);
  const next: Progress = { ...progress };
  if (r.standard !== undefined) next.standard = { ...progress.standard, [caseId]: bump(progress.standard?.[caseId], r.standard) };
  if (r.field !== undefined) next.field = { ...progress.field, [caseId]: bump(progress.field?.[caseId], r.field) };
  return next;
}

/** Standard track counts for a case. */
export function standardCounts(progress: Progress, caseId: string): FieldProgress {
  const track = progress.standard ?? deriveStandardTrack(progress);
  return track[caseId] ?? { attempts: 0, correctCount: 0 };
}

/** A sentence as the clause after "Because": no closing punctuation, lower-case start. */
function clause(s: string): string {
  const bare = s.trim().replace(/[.!?]$/, "");
  return /^[A-Z][a-z]/.test(bare) ? bare[0].toLowerCase() + bare.slice(1) : bare;
}

/** The contrast line on a paired reveal: same injury, different setting, then whether the right answer changes and why. */
export function contrastLine(c: Case): string | null {
  const v = c.fieldVariant;
  if (!v) return null;
  const q = c.questions[2];
  if (v.sameAnswerReason) {
    return `Same injury, different setting, same right answer. Standard clinical and rural: ${q.options[q.correctIndex]}. Because ${clause(v.sameAnswerReason)}.`;
  }
  const changes = v.fieldNotes.changes;
  const because = clause(changes.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? changes);
  return `Same injury, different setting, different right answer. Standard clinical: ${q.options[q.correctIndex]}. Rural: ${v.options[v.correctIndex]}. Because ${because}.`;
}

// Cosmetic-variant check (validator). A variant must teach a different decision, not reword Q3,
// unless sameAnswerReason marks it as a same-answer pair.

const STOP = new Set(["the", "and", "for", "with", "then", "than", "from", "into", "that", "this", "are", "not", "but"]);

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function tokens(s: string): Set<string> {
  return new Set(norm(s).split(" ").filter((w) => w.length >= 3 && !STOP.has(w)));
}

/** Jaccard overlap of content words, 0-1. */
export function wordOverlap(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 && tb.size === 0) return 1;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter++;
  return inter / (ta.size + tb.size - inter);
}

/** Key wording this close to the standard key counts as the same decision. */
export const COSMETIC_KEY_OVERLAP = 0.6;

const OR_MARK_IT = "use a different decision, or add sameAnswerReason and keep the key word for word";

/**
 * Reasons a variant is cosmetic (same reasoning as the standard Q3), or is wrongly marked as a
 * same-answer pair. Each reads on from "fieldVariant". Empty = it teaches something new.
 */
export function cosmeticReasons(c: Case): string[] {
  const v = c.fieldVariant;
  if (!v) return [];
  const q = c.questions[2];
  const out: string[] = [];
  const fieldKey = v.options[v.correctIndex] ?? "";
  const stdKey = q.options[q.correctIndex] ?? "";
  if (v.sameAnswerReason !== undefined) {
    if (fieldKey !== stdKey) out.push("sets sameAnswerReason but its key is not the standard Q3 key word for word");
    const reason = norm(v.sameAnswerReason);
    if ([v.explanation, q.explanation].some((e) => norm(e).includes(reason))) {
      out.push("sameAnswerReason must say why the setting does not change the answer, not repeat an explanation");
    }
  } else if (norm(fieldKey) === norm(stdKey)) out.push(`is cosmetic: its key is the standard Q3 key; ${OR_MARK_IT}`);
  else if (wordOverlap(fieldKey, stdKey) >= COSMETIC_KEY_OVERLAP) {
    out.push(`is cosmetic: its key reuses the standard Q3 key's wording (overlap ${wordOverlap(fieldKey, stdKey).toFixed(2)}); ${OR_MARK_IT}`);
  }
  const sameOptions = [...v.options].map(norm).sort().join("|") === [...q.options].map(norm).sort().join("|");
  if (sameOptions) out.push("is cosmetic: its options are the standard Q3 options");
  if (norm(v.explanation) === norm(q.explanation)) out.push("is cosmetic: its explanation is the standard Q3 explanation");
  return out;
}

/** Every user-facing string in a variant (for the em dash rule). */
export function variantStrings(c: Case): string[] {
  const v = c.fieldVariant;
  if (!v) return [];
  const n = v.fieldNotes;
  return [v.setting, v.stem, ...v.options, v.explanation, ...(v.sameAnswerReason ? [v.sameAnswerReason] : []), n.changes, n.unchanged, n.evidence, n.transferTrigger, ...v.sources.map((s) => s.label)];
}
