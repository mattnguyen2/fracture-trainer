// Spaced repetition scheduler (specs/case-flow.md §3). Pure functions only:
// "today" is always injected as a YYYY-MM-DD string, never read from the clock.

import { dueReviews, GUESSED_INTERVAL, type SchedulableCase } from "./concepts";
import { addDays } from "./dates";
import { standardCounts } from "./field";
import { permutation, seededRng } from "./shuffle";
import type { CaseProgress, CaseResult, Progress, Streak } from "./types";

/** "Fairly sure" ladder (DECISIONS.md 2026-12-19: 1 -> 3 -> 7 -> 14, not strict doubling). */
export const FAIRLY_SURE_LADDER = [1, 3, 7, 14] as const;
export const WRONG_INTERVAL = 1;
export const RETIRE_INTERVAL = 30;
export const RETIRE_AFTER_CERTAIN = 3;
export const DAILY_SET_SIZE = 5;
/** Most reviews in one daily set; the other slots are for new cases, then the top-up. */
export const MAX_DAILY_REVIEWS = 3;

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

/**
 * Apply one finished attempt to a case's (or walkthrough's) stored progress. The daily set does not
 * read a case's interval or due date: it schedules concepts (src/lib/concepts.ts).
 */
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
 * Plan today's set. `cases` must be in pack order. The whole pack is shuffled once, seeded by
 * `today`, so the order changes daily but not within a day (Home and Learn agree).
 * 1. Reviews: due concepts (src/lib/concepts.ts), at most MAX_DAILY_REVIEWS. The rest wait.
 * 2. New cases, mixed across fractureTypes: one per type in turn (round-robin), the weakest
 *    type first, everything else in shuffled order. So a fresh user's set covers five types.
 * 3. Top-up: once every case is seen, the ones seen longest ago fill the set, same-day ties in shuffled order.
 * A case attempted today is never included.
 */
export function planDailySet(
  cases: SchedulableCase[],
  progress: Progress,
  today: string,
  size: number = DAILY_SET_SIZE,
): { reviews: string[]; fresh: string[]; topUp: string[] } {
  const shuffled = permutation(cases.length, seededRng(Number(today.replaceAll("-", "")))).map((i) => cases[i]);
  const reviews = dueReviews(shuffled, progress, today).slice(0, Math.min(MAX_DAILY_REVIEWS, size)).map((c) => c.id);
  const unseen = shuffled.filter((c) => !progress.cases[c.id] && !reviews.includes(c.id));
  const fresh = interleaveByType(unseen, weakestType(cases, progress)).slice(0, size - reviews.length).map((c) => c.id);
  // Short here means every unseen case is already in the set.
  const topUp = shuffled
    .filter((c) => progress.cases[c.id] && progress.cases[c.id].lastSeen !== today && !reviews.includes(c.id))
    .sort((a, b) => progress.cases[a.id].lastSeen.localeCompare(progress.cases[b.id].lastSeen))
    .slice(0, size - reviews.length - fresh.length)
    .map((c) => c.id);
  return { reviews, fresh, topUp };
}

/** Today's set in the order Learn serves it: reviews, new cases, then the top-up. */
export function buildDailySet(cases: SchedulableCase[], progress: Progress, today: string, size?: number): string[] {
  const { reviews, fresh, topUp } = planDailySet(cases, progress, today, size);
  return [...reviews, ...fresh, ...topUp];
}

/**
 * Round-robin across fractureTypes: [A1, B1, C1, A2, B2, ...]. Types rotate in order of
 * first appearance, with `first` moved to the front. Order within a type is kept.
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

/**
 * Today's set is finished. A last day of tomorrow counts too: days saved before 2026-12-29 used the device's
 * own date, which can be one ahead of Eastern, and those streaks must survive.
 */
export function isDoneToday(streak: Streak, today: string): boolean {
  return streak.lastDay === today || streak.lastDay === addDays(today, 1);
}

/** Record a completed daily set on `today`. Same day: unchanged. Yesterday: +1. Otherwise: restart at 1. */
export function updateStreak(streak: Streak, today: string): Streak {
  if (isDoneToday(streak, today)) return streak;
  if (streak.lastDay !== null && addDays(streak.lastDay, 1) === today) {
    return { count: streak.count + 1, lastDay: today };
  }
  return { count: 1, lastDay: today };
}

/** Streak to display on `today`: alive if the last set was today or yesterday, else 0. */
export function currentStreak(streak: Streak, today: string): number {
  if (streak.lastDay === null) return 0;
  if (isDoneToday(streak, today) || addDays(streak.lastDay, 1) === today) return streak.count;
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
