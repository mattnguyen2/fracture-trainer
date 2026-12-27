// Learn mode state machine (specs/case-flow.md §2, specs/paired-decide.md):
// FILM [+ answer to the film, packs with the tap step] -> Q1 -> Q2 + confidence tap -> Q3 [-> Q3b in paired mode] -> REVEAL -> NEXT (next case's FILM, or SUMMARY).
// Pure reducer: no clock, no storage. The case is recorded when its reveal opens;
// the component then persists it with saveReveal.

import { recordConcepts, type SchedulableCase } from "./concepts";
import { recordTracks, schedulerCorrect, type DecideMode } from "./field";
import { recordAttempt, updateStreak } from "./scheduler";
import type { LockedTap } from "./tapGrade";
import type { Confidence, Progress } from "./types";

export type Phase = "film" | "question" | "reveal" | "summary";

/** Classify is the second question in every mode, and the only one with a confidence tap. */
export const CLASSIFY = 1;

export interface CaseRecord {
  caseId: string;
  /** Selected option per asked question, as an index in authored order (4 in paired mode). */
  answers: number[];
  correct: boolean[];
  /** How sure the learner was of Classify, tapped before its feedback. */
  confidence: Confidence;
  /** The mode this case was asked in (standard for cases without a field variant). */
  mode: DecideMode;
}

export interface FlowState {
  caseIds: string[];
  caseIndex: number;
  phase: Phase;
  /** 0..answers.length-1 while phase is "question". */
  qIndex: number;
  /** Authored-order answer per asked question for the current case; null until answered. */
  answers: (number | null)[];
  /** The current case's confidence tap; null until tapped. */
  confidence: Confidence | null;
  /** The current case's mode; fixed at "begin" so the questions never change mid-case. */
  mode: DecideMode;
  /** The current case's answer to the film, locked at "begin"; null when skipped or the pack has no tap step. */
  tap: LockedTap | null;
  records: CaseRecord[];
}

export type FlowAction =
  /** mode: the mode this case is asked in (caseMode: standard when it has no field variant). */
  | { type: "begin"; mode?: DecideMode; tap?: LockedTap }
  | { type: "answer"; authoredIndex: number }
  | { type: "continue" }
  | { type: "confidence"; confidence: Confidence };

/** Questions asked in a mode: paired adds the field decide question after the standard one. */
export function questionCount(mode: DecideMode): number {
  return mode === "paired" ? 4 : 3;
}

const blank = (mode: DecideMode): (number | null)[] => Array(questionCount(mode)).fill(null);

export function initFlow(caseIds: string[]): FlowState {
  return {
    caseIds,
    caseIndex: 0,
    phase: caseIds.length === 0 ? "summary" : "film",
    qIndex: 0,
    answers: blank("standard"),
    confidence: null,
    mode: "standard",
    tap: null,
    records: [],
  };
}

/** The current question's answer is final, so its feedback may show. Classify also waits for the confidence tap. */
export function isSettled(s: FlowState): boolean {
  return s.answers[s.qIndex] !== null && (s.qIndex !== CLASSIFY || s.confidence !== null);
}

/** correctIndexes: authored correctIndex per question of the current case as asked in `mode`. */
export function flowReducer(
  state: FlowState,
  action: FlowAction,
  correctIndexes: (caseId: string, mode: DecideMode) => number[],
): FlowState {
  switch (action.type) {
    case "begin": {
      if (state.phase !== "film") return state;
      const mode = action.mode ?? "standard";
      return { ...state, phase: "question", qIndex: 0, mode, answers: blank(mode), confidence: null, tap: action.tap ?? null };
    }

    case "answer": {
      // A settled answer is locked: feedback is showing. A Classify pick can change until the confidence tap.
      if (state.phase !== "question" || isSettled(state)) return state;
      const answers = [...state.answers];
      answers[state.qIndex] = action.authoredIndex;
      return { ...state, answers };
    }

    case "continue":
      if (state.phase === "question") {
        if (!isSettled(state)) return state; // must answer first; no skipping
        if (state.qIndex < state.answers.length - 1) return { ...state, qIndex: state.qIndex + 1 };
        return openReveal(state, correctIndexes);
      }
      if (state.phase === "reveal") return leaveReveal(state);
      return state;

    case "confidence":
      if (state.phase !== "question" || state.qIndex !== CLASSIFY || state.answers[CLASSIFY] === null || state.confidence !== null) return state;
      return { ...state, confidence: action.confidence };
  }
}

/** Every question is answered: record the case and show its reveal. */
function openReveal(state: FlowState, correctIndexes: (caseId: string, mode: DecideMode) => number[]): FlowState {
  const caseId = state.caseIds[state.caseIndex];
  const key = correctIndexes(caseId, state.mode);
  const answers = state.answers as number[];
  const record: CaseRecord = {
    caseId,
    answers,
    correct: answers.map((a, i) => a === key[i]),
    confidence: state.confidence!, // set: Classify cannot be left without it
    mode: state.mode,
  };
  return { ...state, phase: "reveal", records: [...state.records, record] };
}

const onLastCase = (s: FlowState) => s.caseIndex >= s.caseIds.length - 1;

/** Move to the next case, or to the summary. */
function leaveReveal(state: FlowState): FlowState {
  const last = onLastCase(state);
  return {
    ...state,
    caseIndex: last ? state.caseIndex : state.caseIndex + 1,
    phase: last ? "summary" : "film",
    qIndex: 0,
    answers: blank("standard"),
    confidence: null,
    mode: "standard",
    tap: null,
  };
}

/**
 * Progress with the case whose reveal just opened added. The set is finished, and counts for the
 * streak, once its last case is answered. `daily` is false for one-tap reviews, which earn no streak.
 */
export function saveReveal(cases: SchedulableCase[], progress: Progress, flow: FlowState, today: string, daily: boolean): Progress {
  const rec = flow.records[flow.records.length - 1];
  // Paired: the scheduler sees the weaker of the two decide results, so a field miss brings the concept back.
  const correct = schedulerCorrect(rec.mode, rec.correct);
  const result = { correct, confidence: rec.confidence };
  let next = recordConcepts(cases, progress, rec.caseId, result, today);
  next = recordAttempt(next, rec.caseId, result, today);
  next = recordTracks(next, rec.caseId, rec.mode, rec.correct);
  return daily && onLastCase(flow) ? { ...next, streak: updateStreak(next.streak, today) } : next;
}

/** How far through the set, 0 to 1: every settled answer and every reveal moves it, and only the summary is 1. */
export function flowProgress(s: FlowState): number {
  if (s.phase === "summary") return 1;
  const questions = s.answers.length;
  // Screens in a case: the questions, then the reveal.
  const done = s.phase === "film" ? 0 : s.phase === "question" ? s.qIndex + (isSettled(s) ? 1 : 0) : questions;
  return (s.caseIndex + done / (questions + 1)) / s.caseIds.length;
}

/**
 * Line under the Classify feedback, only where confidence teaches something: sure and wrong gets a
 * direct correction, a right guess gets reinforcement. Everything else gets nothing extra.
 */
export function confidenceNote(right: boolean, confidence: Confidence, key: string): string | null {
  if (!right && confidence !== "guessed") {
    const sure = confidence === "certain" ? "certain" : "fairly sure";
    return `You were ${sure}, but the answer is: ${key}. Find what misled you before you move on.`;
  }
  if (right && confidence === "guessed") return "You guessed right. Read the reason above so next time you know it.";
  return null;
}
