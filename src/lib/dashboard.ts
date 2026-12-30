// Home screen (specs/case-flow.md §6) and dashboard (§4) numbers. Pure: cases, packs and stored
// progress in, plain data out; "today" is injected. Uses the scheduler so what the home screen
// promises is exactly what Learn serves.

import { conceptId, conceptsOf, dueReviews } from "./concepts";
import { rankErrors, type ErrorRow } from "./errors";
import { standardCounts } from "./field";
import { accuracyByType, currentStreak, isDoneToday, planDailySet } from "./scheduler";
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
  /** The case has a Field Setting variant. */
  hasField?: boolean;
  /** No fracture visible on its film: Home must plan the same reviews as Learn. */
  normal?: boolean;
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
  /** Cases seen longest ago, filling the set once every case is seen. */
  topUp: number;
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
  /** Standard attempts (Field setting attempts are in `field`). */
  totalAttempts: number;
  /** Case-level accuracy over standard attempts (Q2 and Q3 right), or null with none. */
  overallAccuracy: number | null;
  /** Every review due now, one per fracture type; today's set takes at most three. */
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
  /** Kinds of mistake the learner falls for, weakest first (specs/error-taxonomy.md). */
  errors: ErrorRow[];
  packs: { id: string; title: string; system: string; seen: number; total: number }[];
  /** Field Setting accuracy, kept apart from the standard numbers above. */
  field: FieldSummary;
}

export interface FieldSummary {
  /** Cases that have a field variant. */
  variants: number;
  attempts: number;
  correct: number;
  /** 0-1, or null below MIN_ATTEMPTS_FOR_PERCENT attempts. */
  accuracy: number | null;
  /** One row per fractureType that has a field variant, in pack order. */
  byType: TypeRow[];
  /** Same rule as the standard weakest type, over field attempts. Null before any field attempt. */
  weakest: TypeRow | null;
}

function weakestRow(rows: TypeRow[]): TypeRow | null {
  let weakest: TypeRow | null = null;
  for (const row of rows) {
    if (row.attempts === 0) continue;
    if (weakest === null || row.correct / row.attempts < weakest.correct / weakest.attempts) weakest = row;
  }
  return weakest;
}

/** Field Setting accuracy per type, from progress.field only. */
export function summarizeField(cases: CaseSummary[], typeLabel: Map<string, string>, progress: Progress): FieldSummary {
  const withVariant = cases.filter((c) => c.hasField);
  const rows = new Map<string, TypeRow>();
  for (const c of withVariant) {
    const row = rows.get(c.fractureType) ?? {
      fractureType: c.fractureType,
      label: typeLabel.get(c.fractureType) ?? c.fractureType,
      attempts: 0,
      correct: 0,
      accuracy: null,
    };
    const f = progress.field?.[c.id];
    row.attempts += f?.attempts ?? 0;
    row.correct += f?.correctCount ?? 0;
    rows.set(c.fractureType, row);
  }
  const byType = [...rows.values()].map((r) => ({
    ...r,
    accuracy: r.attempts >= MIN_ATTEMPTS_FOR_PERCENT ? r.correct / r.attempts : null,
  }));
  const attempts = byType.reduce((n, r) => n + r.attempts, 0);
  const correct = byType.reduce((n, r) => n + r.correct, 0);
  return {
    variants: withVariant.length,
    attempts,
    correct,
    accuracy: attempts >= MIN_ATTEMPTS_FOR_PERCENT ? correct / attempts : null,
    byType,
    weakest: weakestRow(byType),
  };
}

/** First sentence of a history, capped at a word boundary so it fits one or two lines on a phone. */
export function teaserOf(history: string, max = 90): string {
  const first = history.split(/(?<=\.)\s/)[0] ?? history;
  if (first.length <= max) return first;
  const cut = first.slice(0, max);
  const space = cut.lastIndexOf(" ");
  // One word longer than the cap has no boundary to cut at.
  return `${cut.slice(0, space > 0 ? space : max - 1).replace(/[\s,;:]+$/, "")}…`;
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

  const weakest = weakestRow(byType);

  const seen = cases.filter((c) => (progress.cases[c.id]?.attempts ?? 0) > 0);
  const totalAttempts = seen.reduce((s, c) => s + standardCounts(progress, c.id).attempts, 0);
  const totalCorrect = seen.reduce((s, c) => s + standardCounts(progress, c.id).correctCount, 0);

  const { reviews, fresh, topUp } = planDailySet(cases, progress, today);
  const concepts = conceptsOf(cases, progress);

  const dangerZone: DangerItem[] = seen
    .filter((c) => progress.cases[c.id].confidentWrong)
    .map((c) => ({
      caseId: c.id,
      packTitle: packTitle.get(c.pack) ?? c.pack,
      teaser: c.teaser,
      // When its concept comes back, usually on another film.
      dueDate: (concepts[conceptId(c.fractureType, "classify")] ?? progress.cases[c.id]).dueDate,
    }))
    .sort((a, b) => (a.dueDate === b.dueDate ? 0 : a.dueDate < b.dueDate ? -1 : 1));

  return {
    day: today,
    streak: currentStreak(progress.streak, today),
    casesSeen: seen.length,
    totalCases: cases.length,
    totalAttempts,
    overallAccuracy: totalAttempts > 0 ? totalCorrect / totalAttempts : null,
    dueToday: dueReviews(cases, progress, today).length,
    today: {
      done: isDoneToday(progress.streak, today),
      caseIds: [...reviews, ...fresh, ...topUp],
      reviews: reviews.length,
      fresh: fresh.length,
      topUp: topUp.length,
      leadType: fresh.length > 0 ? byId.get(fresh[0])!.fractureType : null,
    },
    byType,
    weakest,
    dangerZone,
    errors: rankErrors(progress),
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
    field: summarizeField(cases, typeLabel, progress),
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
