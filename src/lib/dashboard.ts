// Home screen (specs/case-flow.md §6) and dashboard (§4) numbers. Pure: cases, packs and stored
// progress in, plain data out; "today" is injected. Uses the scheduler so what the home screen
// promises is exactly what Learn serves.

import { accuracyByType, buildDailySet, currentStreak } from "./scheduler";
import type { Progress } from "./types";

/** Attempts a type needs before its accuracy is shown as a percentage (spec §4). */
export const MIN_ATTEMPTS_FOR_PERCENT = 5;

/** The slice of a case the home screen and dashboard need (keeps the client payload small). */
export interface CaseSummary {
  id: string;
  pack: string;
  fractureType: string;
  difficulty: 1 | 2 | 3;
  /** First sentence of the history, used to name a case without giving away the answer. */
  teaser: string;
}

export interface PackSummary {
  id: string;
  title: string;
  system: string;
}

export interface TypeRow {
  fractureType: string;
  /** Display name: the title of the type's first pack. */
  label: string;
  attempts: number;
  correct: number;
  /** 0-1, or null below MIN_ATTEMPTS_FOR_PERCENT attempts. */
  accuracy: number | null;
}

export interface TodaySet {
  /** Today's daily set was already completed. */
  done: boolean;
  /** Case ids Learn will serve next (the daily set, or the optional practice set when done). */
  caseIds: string[];
  reviews: number;
  fresh: number;
  /** Type the new cases lead with (weakness targeting), or null when the set has no new cases. */
  leadType: string | null;
}

export interface DangerItem {
  caseId: string;
  packTitle: string;
  teaser: string;
  dueDate: string;
}

export interface Summary {
  /** The day these numbers are for (YYYY-MM-DD). */
  day: string;
  streak: number;
  /** Distinct cases attempted at least once. */
  casesSeen: number;
  totalCases: number;
  totalAttempts: number;
  /** Case-level accuracy over all attempts (Q2 and Q3 right), or null with no attempts. */
  overallAccuracy: number | null;
  /** Reviews due today or earlier and not yet seen today. */
  dueToday: number;
  today: TodaySet;
  /** One row per fractureType in pack order, including types not yet attempted. */
  byType: TypeRow[];
  /**
   * The type with the lowest accuracy among types with attempts (ties: pack order); new
   * cases are targeted at it. Null before any attempt.
   */
  weakest: TypeRow | null;
  dangerZone: DangerItem[];
  packs: { id: string; title: string; system: string; seen: number; total: number }[];
}

/** First sentence of a history, capped so it fits one or two lines on a phone. */
export function teaserOf(history: string, max = 90): string {
  const first = history.split(/(?<=\.)\s/)[0] ?? history;
  return first.length <= max ? first : `${first.slice(0, max - 1).trimEnd()}…`;
}

export function summarize(
  cases: CaseSummary[],
  packs: PackSummary[],
  progress: Progress,
  today: string,
): Summary {
  const packTitle = new Map(packs.map((p) => [p.id, p.title]));
  const byId = new Map(cases.map((c) => [c.id, c]));

  // Types in pack order, labelled by their first pack.
  const typeLabel = new Map<string, string>();
  for (const c of cases) if (!typeLabel.has(c.fractureType)) typeLabel.set(c.fractureType, packTitle.get(c.pack) ?? c.fractureType);

  const acc = accuracyByType(cases, progress);
  const byType: TypeRow[] = [...typeLabel].map(([fractureType, label]) => {
    const row = acc[fractureType];
    const attempts = row?.attempts ?? 0;
    const correct = row?.correct ?? 0;
    return {
      fractureType,
      label,
      attempts,
      correct,
      accuracy: attempts >= MIN_ATTEMPTS_FOR_PERCENT ? correct / attempts : null,
    };
  });

  let weakest: TypeRow | null = null;
  for (const row of byType) {
    if (row.attempts === 0) continue;
    if (weakest === null || row.correct / row.attempts < weakest.correct / weakest.attempts) weakest = row;
  }

  const seen = cases.filter((c) => (progress.cases[c.id]?.attempts ?? 0) > 0);
  const totalAttempts = seen.reduce((s, c) => s + progress.cases[c.id].attempts, 0);
  const totalCorrect = seen.reduce((s, c) => s + progress.cases[c.id].correctCount, 0);

  const isDue = (id: string) => {
    const p = progress.cases[id];
    return !!p && p.lastSeen !== today && p.dueDate <= today;
  };

  const caseIds = buildDailySet(cases, progress, today);
  const reviews = caseIds.filter((id) => progress.cases[id]).length;
  const firstFresh = caseIds.find((id) => !progress.cases[id]);

  const dangerZone: DangerItem[] = seen
    .filter((c) => progress.cases[c.id].confidentWrong)
    .map((c) => ({
      caseId: c.id,
      packTitle: packTitle.get(c.pack) ?? c.pack,
      teaser: c.teaser,
      dueDate: progress.cases[c.id].dueDate,
    }))
    .sort((a, b) => (a.dueDate === b.dueDate ? 0 : a.dueDate < b.dueDate ? -1 : 1));

  return {
    day: today,
    streak: currentStreak(progress.streak, today),
    casesSeen: seen.length,
    totalCases: cases.length,
    totalAttempts,
    overallAccuracy: totalAttempts > 0 ? totalCorrect / totalAttempts : null,
    dueToday: cases.filter((c) => isDue(c.id)).length,
    today: {
      done: progress.streak.lastDay === today,
      caseIds,
      reviews,
      fresh: caseIds.length - reviews,
      leadType: firstFresh ? byId.get(firstFresh)!.fractureType : null,
    },
    byType,
    weakest,
    dangerZone,
    packs: packs.map((p) => {
      const inPack = cases.filter((c) => c.pack === p.id);
      return {
        id: p.id,
        title: p.title,
        system: p.system,
        seen: inPack.filter((c) => (progress.cases[c.id]?.attempts ?? 0) > 0).length,
        total: inPack.length,
      };
    }),
  };
}

/** Learn URL that reviews the given cases right now (one-tap review from the danger zone). */
export function reviewHref(caseIds: string[]): string {
  return `/learn?review=${caseIds.map(encodeURIComponent).join(",")}`;
}

/** Case ids from a Learn URL's ?review= list, keeping only known ids, deduplicated, in order. */
export function parseReviewIds(search: string, known: Set<string>): string[] {
  const raw = new URLSearchParams(search).get("review");
  if (!raw) return [];
  return [...new Set(raw.split(",").map((s) => s.trim()))].filter((id) => known.has(id));
}
