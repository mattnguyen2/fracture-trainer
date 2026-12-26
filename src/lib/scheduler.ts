// Spaced repetition scheduler (specs/case-flow.md §3). Pure functions only:
// "today" is always injected as a YYYY-MM-DD string, never read from the clock.

import { addDays } from "./dates";
import { standardCounts } from "./field";
import type { CaseProgress, CaseResult, Progress, Streak } from "./types";

/** "Fairly sure" ladder (DECISIONS.md 2026-12-19: 1 -> 3 -> 7 -> 14, not strict doubling). */
export const FAIRLY_SURE_LADDER = [1, 3, 7, 14] as const;
export const GUESSED_INTERVAL = 2;
export const WRONG_INTERVAL = 1;
export const RETIRE_INTERVAL = 30;
export const RETIRE_AFTER_CERTAIN = 3;
export const DAILY_SET_SIZE = 5;

/** A case counts as correct when classify (Q2) and decide (Q3) are right. Q1 is warm-up. */
export function isCaseCorrect(result: CaseResult): boolean {
  return result.correct[1] && result.correct[2];
}

/** Classify (Q2) wrong while fairly sure or certain. Locate and Decide never count (DECISIONS.md 2026-12-24). */
export function isConfidentWrong(result: CaseResult): boolean {
  return (result.confidence === "fairly-sure" || result.confidence === "certain") && !result.correct[1];
}

/**
 * Next rung on the fairly-sure ladder: the smallest rung above the current interval
 * and above the guessed interval (so "fairly sure" never schedules sooner than "guessed").
 * Past the top rung, stays at the top rung.
 */
export function nextLadderInterval(current: number): number {
  const floor = Math.max(current, GUESSED_INTERVAL);
  const rung = FAIRLY_SURE_LADDER.find((r) => r > floor);
  return rung ?? FAIRLY_SURE_LADDER[FAIRLY_SURE_LADDER.length - 1];
}

/** Apply one finished attempt to a case's stored progress. */
export function scheduleCase(
  prev: CaseProgress | undefined,
  result: CaseResult,
  today: string,
): CaseProgress {
  const correct = isCaseCorrect(result);
  const confidentWrong = isConfidentWrong(result);
  const prevInterval = prev?.intervalDays ?? 0;

  let intervalDays: number;
  let certainStreak: number;

  if (!correct) {
    // Wrong on Q2 or Q3, so confident and wrong too: tomorrow, ease resets.
    intervalDays = WRONG_INTERVAL;
    certainStreak = 0;
  } else if (result.confidence === "guessed") {
    intervalDays = GUESSED_INTERVAL;
    certainStreak = 0;
  } else if (result.confidence !== "certain") {
    // Fairly sure, or confidence not recorded: the normal ladder.
    intervalDays = nextLadderInterval(prevInterval);
    certainStreak = 0;
  } else {
    certainStreak = (prev?.certainStreak ?? 0) + 1;
    intervalDays =
      certainStreak >= RETIRE_AFTER_CERTAIN ? RETIRE_INTERVAL : nextLadderInterval(prevInterval);
  }

  return {
    attempts: (prev?.attempts ?? 0) + 1,
    correctCount: (prev?.correctCount ?? 0) + (correct ? 1 : 0),
    lastCorrect: correct,
    confidence: result.confidence,
    intervalDays,
    dueDate: addDays(today, intervalDays),
    lastSeen: today,
    certainStreak,
    confidentWrong,
  };
}

export interface SchedulableCase {
  id: string;
  fractureType: string;
}

/**
 * Case-level accuracy per fractureType, from stored progress. Types with no attempts are omitted.
 * Standard attempts only: Field setting attempts are tracked separately (src/lib/field.ts).
 */
export function accuracyByType(
  cases: SchedulableCase[],
  progress: Progress,
): Record<string, { attempts: number; correct: number; accuracy: number }> {
  const out: Record<string, { attempts: number; correct: number; accuracy: number }> = {};
  for (const c of cases) {
    const p = standardCounts(progress, c.id);
    if (p.attempts === 0) continue;
    const row = (out[c.fractureType] ??= { attempts: 0, correct: 0, accuracy: 0 });
    row.attempts += p.attempts;
    row.correct += p.correctCount;
  }
  for (const row of Object.values(out)) row.accuracy = row.correct / row.attempts;
  return out;
}

/** The fractureType with the lowest accuracy among types with attempts; ties go to pack order. */
export function weakestType(cases: SchedulableCase[], progress: Progress): string | null {
  const acc = accuracyByType(cases, progress);
  let weakest: string | null = null;
  for (const c of cases) {
    const row = acc[c.fractureType];
    if (!row) continue;
    if (weakest === null || row.accuracy < acc[weakest].accuracy) weakest = c.fractureType;
  }
  return weakest;
}

/**
 * Build today's set. `cases` must be in pack order.
 * 1. Due reviews (dueDate <= today), oldest due first.
 * 2. New cases, mixed across fractureTypes: one per type in turn (round-robin), the weakest
 *    type first, then the other types in pack order; within a type, pack order.
 *    So a fresh user's first set covers every type (DECISIONS.md 2026-12-19).
 * A case already attempted today is never included.
 */
export function buildDailySet(
  cases: SchedulableCase[],
  progress: Progress,
  today: string,
  size: number = DAILY_SET_SIZE,
): string[] {
  const order = new Map(cases.map((c, i) => [c.id, i]));

  const due = cases
    .filter((c) => {
      const p = progress.cases[c.id];
      return p && p.lastSeen !== today && p.dueDate <= today;
    })
    .sort((a, b) => {
      const da = progress.cases[a.id].dueDate;
      const db = progress.cases[b.id].dueDate;
      return da === db ? order.get(a.id)! - order.get(b.id)! : da < db ? -1 : 1;
    });

  const fresh = cases.filter((c) => !progress.cases[c.id]);
  return [...due, ...interleaveByType(fresh, weakestType(cases, progress))].slice(0, size).map((c) => c.id);
}

/**
 * Round-robin across fractureTypes: [A1, B1, C1, A2, B2, ...]. Types rotate in pack order
 * (first appearance), with `first` moved to the front. Order within a type is kept.
 */
export function interleaveByType<T extends SchedulableCase>(cases: T[], first: string | null = null): T[] {
  const queues = new Map<string, T[]>();
  if (first !== null && cases.some((c) => c.fractureType === first)) queues.set(first, []);
  for (const c of cases) {
    const q = queues.get(c.fractureType);
    if (q) q.push(c);
    else queues.set(c.fractureType, [c]);
  }
  const out: T[] = [];
  const lists = [...queues.values()];
  for (let round = 0; out.length < cases.length; round++) {
    for (const q of lists) if (round < q.length) out.push(q[round]);
  }
  return out;
}

/** Record a completed daily set on `today`. Same day: unchanged. Yesterday: +1. Otherwise: restart at 1. */
export function updateStreak(streak: Streak, today: string): Streak {
  if (streak.lastDay === today) return streak;
  if (streak.lastDay !== null && addDays(streak.lastDay, 1) === today) {
    return { count: streak.count + 1, lastDay: today };
  }
  return { count: 1, lastDay: today };
}

/** Streak to display on `today`: alive if the last set was today or yesterday, else 0. */
export function currentStreak(streak: Streak, today: string): number {
  if (streak.lastDay === null) return 0;
  if (streak.lastDay === today || addDays(streak.lastDay, 1) === today) return streak.count;
  return 0;
}

/** Record one case attempt into the whole progress object (returns a new object). */
export function recordAttempt(
  progress: Progress,
  caseId: string,
  result: CaseResult,
  today: string,
): Progress {
  return {
    ...progress,
    cases: { ...progress.cases, [caseId]: scheduleCase(progress.cases[caseId], result, today) },
  };
}
