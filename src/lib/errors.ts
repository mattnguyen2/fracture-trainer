// Error taxonomy (specs/error-taxonomy.md): every distractor carries one of nine categories, and the
// dashboard ranks the ones the learner falls for. Pure. Counts stay in this device's progress.

import { MIN_ATTEMPTS_FOR_PERCENT } from "./dashboard";
import type { Progress, Question } from "./types";

/** Locate and Classify use the film categories, Decide and its rural version the plan categories. */
export const FILM_ERRORS = ["location", "pattern", "system", "reflex"] as const;
export const PLAN_ERRORS = ["workup", "undertreatment", "overtreatment", "timing", "fit"] as const;
export const ERROR_CATEGORIES = [...FILM_ERRORS, ...PLAN_ERRORS] as const;
export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export const ERROR_LABEL: Record<ErrorCategory, { label: string; hint: string }> = {
  location: { label: "Location", hint: "Naming the wrong bone, end or level." },
  pattern: { label: "Fracture pattern", hint: "Misreading direction, displacement, fragments or joint involvement." },
  system: { label: "Classification rules", hint: "Mixing up what each group or number means." },
  reflex: { label: "Reflex answers", hint: "Picking the common or expected injury over the one on the film." },
  workup: { label: "Choosing tests", hint: "Ordering a test that adds nothing, or skipping the one that decides." },
  undertreatment: { label: "Undertreatment", hint: "Giving less support, surgery or follow-up than the injury needs." },
  overtreatment: { label: "Overtreatment", hint: "Doing more than the injury needs." },
  timing: { label: "Timing", hint: "Rushing what can wait, or waiting on what cannot." },
  fit: { label: "Matching the plan", hint: "Using a plan that suits another injury, patient or place." },
};

/** How often a category was on offer as a wrong option, and how often it was picked. */
export interface ErrorCount {
  seen: number;
  picked: number;
}

/** Count one finished case. `answers` are authored-order picks, one per question. Untagged questions do not count. */
export function recordErrors(progress: Progress, questions: Question[], answers: number[]): Progress {
  const errors = { ...progress.errors };
  questions.forEach((q, i) => {
    const picked = q.distractors?.find((d) => d.option === q.options[answers[i]])?.category;
    for (const category of new Set(q.distractors?.map((d) => d.category))) {
      const prev = errors[category] ?? { seen: 0, picked: 0 };
      errors[category] = { seen: prev.seen + 1, picked: prev.picked + (category === picked ? 1 : 0) };
    }
  });
  return Object.keys(errors).length > 0 ? { ...progress, errors } : progress;
}

export interface ErrorRow extends ErrorCount {
  category: ErrorCategory;
  /** picked / seen, or null below MIN_ATTEMPTS_FOR_PERCENT questions. */
  rate: number | null;
}

/** Categories picked at least once, weakest first: by rate, then by picks. Those without enough questions for a rate come last. */
export function rankErrors(progress: Progress): ErrorRow[] {
  return ERROR_CATEGORIES.flatMap((category): ErrorRow[] => {
    const e = progress.errors?.[category];
    if (!e || e.picked === 0) return [];
    return [{ category, ...e, rate: e.seen >= MIN_ATTEMPTS_FOR_PERCENT ? e.picked / e.seen : null }];
  }).sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || b.picked - a.picked);
}
