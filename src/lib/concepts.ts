// Concept spaced repetition (specs/case-flow.md §3). What comes back is the missed concept, not the
// film: a concept is one skill (classify or decide) on one fractureType, so it can be reviewed on any
// film of that type. Pure functions: "today" is always injected.

import { addDays } from "./dates";
import type { CaseResult, ConceptProgress, Progress } from "./types";

export const CONCEPT_LADDER = [1, 3, 7, 14, 30] as const;
/** Right, but the Classify confidence was "guessed". */
export const GUESSED_INTERVAL = 2;

const SKILLS = [
  { skill: "classify", q: 1 },
  { skill: "decide", q: 2 },
] as const;
export type Skill = (typeof SKILLS)[number]["skill"];

/** The slice of a case scheduling needs. */
export interface SchedulableCase {
  id: string;
  fractureType: string;
  /** No fracture visible on its film (specs/normal-packs.md). Set by the content loader. */
  normal?: boolean;
}

export const conceptId = (fractureType: string, skill: Skill): string => `${fractureType}:${skill}`;

/** Next rung up; holds at the top one (30-day maintenance). */
export function nextConceptInterval(current: number): number {
  return CONCEPT_LADDER.find((r) => r > current) ?? CONCEPT_LADDER[CONCEPT_LADDER.length - 1];
}

/**
 * Stored concepts, or for progress saved before concepts existed, the ones its case history shows
 * were missed (or guessed), keeping their interval and due date. Reads only: the old data stays.
 */
export function conceptsOf(cases: SchedulableCase[], progress: Progress): Record<string, ConceptProgress> {
  if (progress.concepts) return progress.concepts;
  const out: Record<string, ConceptProgress> = {};
  for (const c of cases) {
    const p = progress.cases[c.id];
    if (!p) continue;
    const missed = p.attempts > p.correctCount;
    const sure = p.confidence === "fairly-sure" || p.confidence === "certain";
    const skills: Skill[] = !missed
      ? p.confidence === "guessed" ? ["classify"] : []
      : p.lastCorrect || !sure
        ? ["classify", "decide"] // old data does not say which one was missed
        : [p.confidentWrong ? "classify" : "decide"];
    for (const skill of skills) {
      const id = conceptId(c.fractureType, skill);
      if (!out[id] || p.dueDate < out[id].dueDate) {
        out[id] = { intervalDays: p.intervalDays, dueDate: p.dueDate, lastCase: c.id };
      }
    }
  }
  return out;
}

/**
 * Update the schedule from one finished case. Call before recordAttempt, so older progress is
 * converted from its history as it was. A miss is due tomorrow. A right answer moves a concept up
 * the ladder only when it was due, so early practice never stretches the gap. A concept never
 * missed is not scheduled, unless Classify was a guess.
 */
export function recordConcepts(
  cases: SchedulableCase[],
  progress: Progress,
  caseId: string,
  result: CaseResult,
  today: string,
): Progress {
  const concepts = { ...conceptsOf(cases, progress) };
  const c = cases.find((x) => x.id === caseId);
  if (!c) return { ...progress, concepts };
  for (const { skill, q } of SKILLS) {
    const id = conceptId(c.fractureType, skill);
    const prev = concepts[id];
    const guessed = skill === "classify" && result.confidence === "guessed";
    let intervalDays: number;
    if (!result.correct[q]) intervalDays = CONCEPT_LADDER[0];
    else if (prev ? prev.dueDate > today : !guessed) continue;
    else intervalDays = guessed ? GUESSED_INTERVAL : nextConceptInterval(prev.intervalDays);
    concepts[id] = { intervalDays, dueDate: addDays(today, intervalDays), lastCase: caseId };
  }
  return { ...progress, concepts };
}

/**
 * One case per fractureType with a due concept (a case asks both skills, so it reviews both).
 * Oldest due first; on the same date, confident and wrong first, then the order of `cases`.
 * The film is one not yet seen when there is one, else the longest unseen, and the film the
 * concept was last answered on only when it is the only one. Never a case already seen today.
 * The first review after a wrong Classify stays on the kind of film that was missed, broken or normal, when there is
 * one: otherwise a missed fracture could be passed by saying "No fracture visible" again on a normal film.
 */
export function dueReviews<T extends SchedulableCase>(cases: T[], progress: Progress, today: string): T[] {
  const concepts = conceptsOf(cases, progress);
  const reviews: { pick: T; due: string; sure: boolean }[] = [];
  for (const type of new Set(cases.map((c) => c.fractureType))) {
    const due = SKILLS.map((s) => concepts[conceptId(type, s.skill)]).filter((k) => k && k.dueDate <= today);
    if (due.length === 0) continue;
    const last = new Set(due.map((k) => k.lastCase));
    const rank = (c: T) => `${last.has(c.id) ? 1 : 0}${progress.cases[c.id]?.lastSeen ?? ""}`;
    const open = cases.filter((c) => c.fractureType === type && progress.cases[c.id]?.lastSeen !== today);
    const classify = concepts[conceptId(type, "classify")];
    // One day is the gap after a miss, and only after a miss.
    const missed = due.includes(classify) && classify.intervalDays === CONCEPT_LADDER[0] ? cases.find((c) => c.id === classify.lastCase) : undefined;
    const sameKind = missed ? open.filter((c) => !c.normal === !missed.normal) : [];
    const pick = (sameKind.length > 0 ? sameKind : open)
      .reduce<T | null>((best, c) => (best === null || rank(c) < rank(best) ? c : best), null);
    if (!pick) continue;
    reviews.push({
      pick,
      due: due.map((k) => k.dueDate).sort()[0],
      sure: due.some((k) => progress.cases[k.lastCase]?.confidentWrong),
    });
  }
  return reviews
    .sort((a, b) => (a.due === b.due ? Number(b.sure) - Number(a.sure) : a.due < b.due ? -1 : 1))
    .map((r) => r.pick);
}
