// Rounds mode (specs/case-flow.md §5): 10 cases, 45 s per case soft timer (visual only, no
// lockout), classify + decide only, no feedback until the end summary, which links each case
// into the Learn reveal and offers a text score card to share.
// Pure: no clock, no storage, no Math.random. The component injects rng and elapsed time.

import { APP_NAME } from "./brand";
import { hasPendingFilm } from "./films";
import { permutation } from "./shuffle";
import type { Case } from "./types";

export const ROUND_SIZE = 10;
export const SOFT_LIMIT_SECONDS = 45;
/** Question indexes asked in Rounds, in order: classify (Q2), decide (Q3). Locate is skipped. */
export const ROUND_QUESTIONS = [1, 2] as const;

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
  /** Selected options for classify and decide, as indexes in authored order. */
  answers: [number, number];
  correct: [boolean, boolean];
  /** Whole seconds spent on the case, film shown to second answer. */
  seconds: number;
}

export interface RoundState {
  caseIds: string[];
  caseIndex: number;
  /** 0 = classify, 1 = decide. */
  step: 0 | 1;
  /** Classify answer for the current case while on the decide step. */
  pendingClassify: number | null;
  records: RoundRecord[];
  done: boolean;
}

export function initRound(caseIds: string[]): RoundState {
  return { caseIds, caseIndex: 0, step: 0, pendingClassify: null, records: [], done: caseIds.length === 0 };
}

export interface RoundAnswer {
  authoredIndex: number;
  /** Seconds since the current case appeared (used when the case finishes). */
  elapsedSeconds: number;
}

/** correctIndexes: authored correctIndex of classify and decide for a case. */
export function roundReducer(
  state: RoundState,
  action: RoundAnswer,
  correctIndexes: (caseId: string) => [number, number],
): RoundState {
  if (state.done) return state;
  if (state.step === 0) return { ...state, step: 1, pendingClassify: action.authoredIndex };
  const caseId = state.caseIds[state.caseIndex];
  const key = correctIndexes(caseId);
  const answers: [number, number] = [state.pendingClassify!, action.authoredIndex];
  const record: RoundRecord = {
    caseId,
    answers,
    correct: [answers[0] === key[0], answers[1] === key[1]],
    seconds: Math.max(0, Math.round(action.elapsedSeconds)),
  };
  const last = state.caseIndex >= state.caseIds.length - 1;
  return {
    ...state,
    caseIndex: last ? state.caseIndex : state.caseIndex + 1,
    step: 0,
    pendingClassify: null,
    records: [...state.records, record],
    done: last,
  };
}

export interface RoundSummary {
  cases: number;
  /** Cases with classify and decide both right (the same "correct" as the scheduler). */
  casesCorrect: number;
  classifyCorrect: number;
  decideCorrect: number;
  avgSeconds: number;
  overLimit: number;
}

export function summarizeRound(records: RoundRecord[]): RoundSummary {
  const n = records.length;
  const total = records.reduce((s, r) => s + r.seconds, 0);
  return {
    cases: n,
    casesCorrect: records.filter((r) => r.correct[0] && r.correct[1]).length,
    classifyCorrect: records.filter((r) => r.correct[0]).length,
    decideCorrect: records.filter((r) => r.correct[1]).length,
    avgSeconds: n ? Math.round(total / n) : 0,
    overLimit: records.filter((r) => r.seconds > SOFT_LIMIT_SECONDS).length,
  };
}

/** One square per case: both right, one right, none right. Spoiler-free (no case names). */
export function caseGlyph(r: RoundRecord): string {
  const right = Number(r.correct[0]) + Number(r.correct[1]);
  return right === 2 ? "🟩" : right === 1 ? "🟨" : "🟥";
}

/** Plain-text score card for sharing. No case names or answers, so it spoils nothing. */
export function shareText(records: RoundRecord[], url?: string): string {
  const s = summarizeRound(records);
  const lines = [
    `${APP_NAME} Rounds`,
    `${s.casesCorrect}/${s.cases} cases right (classify ${s.classifyCorrect}/${s.cases}, decide ${s.decideCorrect}/${s.cases})`,
    `Avg ${s.avgSeconds}s per case`,
    records.map(caseGlyph).join(""),
  ];
  if (url) lines.push(url);
  lines.push("Educational practice, not for clinical use.");
  return lines.join("\n");
}

/** Link from the Rounds summary into the Learn reveal for one case, carrying the answers given. */
export function revealHref(r: RoundRecord): string {
  return `/learn?reveal=${encodeURIComponent(r.caseId)}&a=${r.answers[0]},${r.answers[1]}`;
}

export interface RevealRequest {
  caseId: string;
  /** Q1..Q3 answers in authored order; null = not asked (locate in Rounds) or not given. */
  answers: [number | null, number | null, number | null];
}

/** Parse ?reveal=<id>&a=<classify>,<decide>. Unknown case = null; bad answers are dropped. */
export function parseRevealRequest(search: string, known: Set<string>): RevealRequest | null {
  const params = new URLSearchParams(search);
  const caseId = params.get("reveal");
  if (!caseId || !known.has(caseId)) return null;
  const nums = (params.get("a") ?? "").split(",").map((s) => (/^\d+$/.test(s.trim()) ? Number(s) : null));
  return { caseId, answers: [null, nums[0] ?? null, nums[1] ?? null] };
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
        Array.isArray(r.answers) &&
        r.answers.length === 2 &&
        r.answers.every(Number.isInteger) &&
        Array.isArray(r.correct) &&
        r.correct.length === 2 &&
        r.correct.every((b: unknown) => typeof b === "boolean") &&
        Number.isFinite(r.seconds),
    );
    return ok ? (data as RoundRecord[]) : null;
  } catch {
    return null;
  }
}
