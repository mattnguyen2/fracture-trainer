// Rounds mode (specs/case-flow.md §5): 10 cases, 45 s per case soft timer (visual only, no
// lockout), classify + decide only, no feedback until the end summary, which links each case
// into the Learn reveal and offers a text score card to share. Which decide questions are asked
// follows the learner's setting (src/lib/field.ts), fixed when the round starts.
// Pure: no clock, no storage, no Math.random. The component injects rng and elapsed time.

import { APP_NAME } from "./brand";
import { askedQuestions, DECIDE_MODES, isFieldQuestion, type DecideMode } from "./field";
import { hasPendingFilm } from "./films";
import { permutation } from "./shuffle";
import type { Case, Question } from "./types";

export const ROUND_SIZE = 10;
export const SOFT_LIMIT_SECONDS = 45;

/** Questions asked in Rounds, in order: classify, then the decide question(s) for the mode. Locate is skipped. */
export const roundQuestions = (c: Case, mode: DecideMode): Question[] => askedQuestions(c, mode).slice(1);
/** Answers in a finished record: classify plus one decide, or two in paired mode. */
const answerCount = (mode: DecideMode) => (mode === "paired" ? 3 : 2);
/** Whether answer k of a record is the rural decide. */
const isRural = (mode: DecideMode, k: number) => isFieldQuestion(mode, k + 1);

/**
 * Pick a round: cases with every film licensed (a timed read needs a film), mixed across
 * fracture types. Type order and the cases within each type are shuffled, then taken one per
 * type in turn, so 10 cases from 5 types gives 2 of each. Fewer eligible cases = shorter round.
 */
export function buildRound(cases: Case[], rng: () => number, size = ROUND_SIZE): string[] {
  const byType = new Map<string, Case[]>();
  for (const c of cases) {
    if (hasPendingFilm(c)) continue;
    byType.set(c.fractureType, [...(byType.get(c.fractureType) ?? []), c]);
  }
  const types = [...byType.keys()];
  const queues = permutation(types.length, rng).map((t) => {
    const list = byType.get(types[t])!;
    return permutation(list.length, rng).map((i) => list[i].id);
  });
  const picked: string[] = [];
  while (picked.length < size && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      if (picked.length >= size) break;
      const id = q.shift();
      if (id !== undefined) picked.push(id);
    }
  }
  return picked;
}

export interface RoundRecord {
  caseId: string;
  /** The mode this case was asked in: standard when it has no rural version, whatever the setting. */
  mode: DecideMode;
  /** Selected options in the order asked (roundQuestions), as indexes in authored order. */
  answers: number[];
  correct: boolean[];
  /** Whole seconds spent on the case, film shown to last answer. */
  seconds: number;
}

export interface RoundState {
  caseIds: string[];
  /** Mode per case, same order as caseIds. */
  modes: DecideMode[];
  caseIndex: number;
  /** Answers given so far on the current case; its length is the question being asked. */
  pending: number[];
  records: RoundRecord[];
  done: boolean;
}

export function initRound(caseIds: string[], modes: DecideMode[]): RoundState {
  return { caseIds, modes, caseIndex: 0, pending: [], records: [], done: caseIds.length === 0 };
}

export interface RoundAnswer {
  authoredIndex: number;
  /** Seconds since the current case appeared (used when the case finishes). */
  elapsedSeconds: number;
}

/** keyFor: authored correctIndex of each question asked (roundQuestions). */
export function roundReducer(
  state: RoundState,
  action: RoundAnswer,
  keyFor: (caseId: string, mode: DecideMode) => number[],
): RoundState {
  if (state.done) return state;
  const caseId = state.caseIds[state.caseIndex];
  const mode = state.modes[state.caseIndex];
  const key = keyFor(caseId, mode);
  const answers = [...state.pending, action.authoredIndex];
  if (answers.length < key.length) return { ...state, pending: answers };
  const record: RoundRecord = {
    caseId,
    mode,
    answers,
    correct: answers.map((a, k) => a === key[k]),
    seconds: Math.max(0, Math.round(action.elapsedSeconds)),
  };
  const last = state.caseIndex >= state.caseIds.length - 1;
  return {
    ...state,
    caseIndex: last ? state.caseIndex : state.caseIndex + 1,
    pending: [],
    records: [...state.records, record],
    done: last,
  };
}

export interface Tally {
  right: number;
  asked: number;
}

export interface RoundSummary {
  cases: number;
  /** Cases with every question right (the same "correct" as the scheduler). */
  casesCorrect: number;
  classify: Tally;
  /** The two decide tracks are scored apart; `asked` is 0 when the round had none. */
  standard: Tally;
  rural: Tally;
  avgSeconds: number;
  overLimit: number;
}

export function summarizeRound(records: RoundRecord[]): RoundSummary {
  const n = records.length;
  const total = records.reduce((s, r) => s + r.seconds, 0);
  const tally = (wanted: (mode: DecideMode, k: number) => boolean): Tally => {
    const results = records.flatMap((r) => r.correct.filter((_, k) => wanted(r.mode, k)));
    return { right: results.filter(Boolean).length, asked: results.length };
  };
  return {
    cases: n,
    casesCorrect: records.filter((r) => r.correct.every(Boolean)).length,
    classify: tally((_, k) => k === 0),
    standard: tally((mode, k) => k > 0 && !isRural(mode, k)),
    rural: tally(isRural),
    avgSeconds: n ? Math.round(total / n) : 0,
    overLimit: records.filter((r) => r.seconds > SOFT_LIMIT_SECONDS).length,
  };
}

/** One square per case: all right, some right, none right. Spoiler-free (no case names). */
export function caseGlyph(r: RoundRecord): string {
  return r.correct.every(Boolean) ? "🟩" : r.correct.some(Boolean) ? "🟨" : "🟥";
}

/** Plain-text score card for sharing. No case names or answers, so it spoils nothing. */
export function shareText(records: RoundRecord[], url?: string): string {
  const s = summarizeRound(records);
  const skills = [`classify ${s.classify.right}/${s.classify.asked}`];
  if (s.standard.asked) skills.push(`${s.rural.asked ? "standard decide" : "decide"} ${s.standard.right}/${s.standard.asked}`);
  if (s.rural.asked) skills.push(`rural decide ${s.rural.right}/${s.rural.asked}`);
  const lines = [
    `${APP_NAME} Rounds`,
    `${s.casesCorrect}/${s.cases} cases right (${skills.join(", ")})`,
    `Avg ${s.avgSeconds}s per case`,
    records.map(caseGlyph).join(""),
  ];
  if (url) lines.push(url);
  lines.push("Educational practice, not for clinical use.");
  return lines.join("\n");
}

/** Link from the Rounds summary into the Learn reveal for one case, carrying the mode and answers given. */
export function revealHref(r: RoundRecord): string {
  return `/learn?reveal=${encodeURIComponent(r.caseId)}&m=${r.mode}&a=${r.answers.join(",")}`;
}

export interface RevealRequest {
  caseId: string;
  mode: DecideMode;
  /** One answer per asked question, locate first; null = not asked (locate in Rounds) or not given. */
  answers: (number | null)[];
}

/** Parse ?reveal=<id>&m=<mode>&a=<classify>,<decide>[,<rural decide>]. Unknown case = null; bad answers are dropped; no mode = standard. */
export function parseRevealRequest(search: string, known: Set<string>): RevealRequest | null {
  const params = new URLSearchParams(search);
  const caseId = params.get("reveal");
  if (!caseId || !known.has(caseId)) return null;
  const nums = (params.get("a") ?? "").split(",").map((s) => (/^\d+$/.test(s.trim()) ? Number(s) : null));
  const mode = DECIDE_MODES.find((m) => m === params.get("m")) ?? "standard";
  return { caseId, mode, answers: [null, ...Array.from({ length: answerCount(mode) }, (_, k) => nums[k] ?? null)] };
}

/** sessionStorage key for the last finished round, so review links can come back to the summary. */
export const LAST_ROUND_KEY = "ft:rounds:last";

/** Parse a stored finished round; anything malformed or naming unknown cases = null. */
export function parseStoredRound(raw: string | null, known: Set<string>): RoundRecord[] | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data) || data.length === 0) return null;
    const ok = data.every(
      (r) =>
        r &&
        typeof r.caseId === "string" &&
        known.has(r.caseId) &&
        DECIDE_MODES.includes(r.mode) &&
        Array.isArray(r.answers) &&
        r.answers.length === answerCount(r.mode) &&
        r.answers.every(Number.isInteger) &&
        Array.isArray(r.correct) &&
        r.correct.length === answerCount(r.mode) &&
        r.correct.every((b: unknown) => typeof b === "boolean") &&
        Number.isFinite(r.seconds),
    );
    return ok ? (data as RoundRecord[]) : null;
  } catch {
    return null;
  }
}
