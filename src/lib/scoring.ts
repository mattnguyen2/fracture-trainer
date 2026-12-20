// Case scoring (specs/case-flow.md §2). Classify and decide are the skills; locate is warm-up.
// Weights are a product choice logged in DECISIONS.md.

import type { QuestionKind } from "./types";

export const QUESTION_WEIGHTS: Record<QuestionKind, number> = {
  locate: 1,
  classify: 2,
  decide: 2,
};

const ORDER: QuestionKind[] = ["locate", "classify", "decide"];
export const MAX_CASE_POINTS = ORDER.reduce((s, k) => s + QUESTION_WEIGHTS[k], 0);

export function scoreCase(correct: [boolean, boolean, boolean]): { points: number; max: number } {
  const points = ORDER.reduce((s, k, i) => s + (correct[i] ? QUESTION_WEIGHTS[k] : 0), 0);
  return { points, max: MAX_CASE_POINTS };
}
