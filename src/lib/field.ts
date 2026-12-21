// Field Setting layer (specs/underserved-field-setting.md Phase 1). Pure helpers: the toggle lives
// in progress.settings, field attempts are counted apart from standard ones, and a case's field
// variant (when it has one) replaces Q3 only. Q1 and Q2 never change.

import type { Case, FieldProgress, Progress, Question } from "./types";

/** progress.settings key for the toggle. Absent or anything but true means off (the default). */
export const FIELD_SETTING_KEY = "fieldSetting";

export function isFieldSettingOn(progress: Progress): boolean {
  return progress.settings[FIELD_SETTING_KEY] === true;
}

export function withFieldSetting(progress: Progress, on: boolean): Progress {
  return { ...progress, settings: { ...progress.settings, [FIELD_SETTING_KEY]: on } };
}

/** Whether this case is asked in its field version: toggle on and the case has a variant. */
export function usesField(c: Case, on: boolean): boolean {
  return on && !!c.fieldVariant;
}

/** The decide question to ask: the field variant as a Question, or the standard Q3. */
export function decideQuestion(c: Case, field: boolean): Question {
  const v = c.fieldVariant;
  if (!field || !v) return c.questions[2];
  return { kind: "decide", prompt: v.stem, options: v.options, correctIndex: v.correctIndex, explanation: v.explanation };
}

/** Q1..Q3 as asked: Q3 is the field variant when `field` is true. */
export function askedQuestions(c: Case, field: boolean): [Question, Question, Question] {
  return [c.questions[0], c.questions[1], decideQuestion(c, field)];
}

/** Authored correctIndex per asked question. */
export function answerKey(c: Case, field: boolean): [number, number, number] {
  return askedQuestions(c, field).map((q) => q.correctIndex) as [number, number, number];
}

/** Count one field attempt (same correctness rule as the scheduler: classify and decide right). */
export function recordFieldAttempt(progress: Progress, caseId: string, correct: [boolean, boolean, boolean]): Progress {
  const prev: FieldProgress = progress.field?.[caseId] ?? { attempts: 0, correctCount: 0 };
  const next: FieldProgress = { attempts: prev.attempts + 1, correctCount: prev.correctCount + (correct[1] && correct[2] ? 1 : 0) };
  return { ...progress, field: { ...progress.field, [caseId]: next } };
}

/** Standard-only counts for a case: all attempts minus field attempts. */
export function standardCounts(progress: Progress, caseId: string): FieldProgress {
  const p = progress.cases[caseId];
  const f = progress.field?.[caseId];
  if (!p) return { attempts: 0, correctCount: 0 };
  return {
    attempts: Math.max(0, p.attempts - (f?.attempts ?? 0)),
    correctCount: Math.max(0, p.correctCount - (f?.correctCount ?? 0)),
  };
}

// Cosmetic-variant check (validator). A variant must teach a different decision, not reword Q3.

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

/** Reasons a variant is cosmetic (same reasoning as the standard Q3). Empty = it teaches something new. */
export function cosmeticReasons(c: Case): string[] {
  const v = c.fieldVariant;
  if (!v) return [];
  const q = c.questions[2];
  const out: string[] = [];
  const fieldKey = v.options[v.correctIndex] ?? "";
  const stdKey = q.options[q.correctIndex] ?? "";
  if (norm(fieldKey) === norm(stdKey)) out.push("its key is the standard Q3 key");
  else if (wordOverlap(fieldKey, stdKey) >= COSMETIC_KEY_OVERLAP) {
    out.push(`its key reuses the standard Q3 key's wording (overlap ${wordOverlap(fieldKey, stdKey).toFixed(2)})`);
  }
  const sameOptions = [...v.options].map(norm).sort().join("|") === [...q.options].map(norm).sort().join("|");
  if (sameOptions) out.push("its options are the standard Q3 options");
  if (norm(v.explanation) === norm(q.explanation)) out.push("its explanation is the standard Q3 explanation");
  return out;
}

/** Every user-facing string in a variant (for the em dash rule). */
export function variantStrings(c: Case): string[] {
  const v = c.fieldVariant;
  if (!v) return [];
  const n = v.fieldNotes;
  return [v.setting, v.stem, ...v.options, v.explanation, n.changes, n.unchanged, n.evidence, n.transferTrigger, ...v.sources.map((s) => s.label)];
}
