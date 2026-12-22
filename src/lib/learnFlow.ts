// Learn mode state machine (specs/case-flow.md §2, specs/paired-decide.md):
// FILM -> Q1 -> Q2 -> Q3 [-> Q3b in paired mode] -> REVEAL -> CONFIDENCE -> NEXT (next case's FILM, or SUMMARY).
// Pure reducer: no clock, no storage. The component persists results on CONFIDENCE.

import type { DecideMode } from "./field";
import type { Confidence } from "./types";

export type Phase = "film" | "question" | "reveal" | "confidence" | "summary";

export interface CaseRecord {
  caseId: string;
  /** Selected option per asked question, as an index in authored order (4 in paired mode). */
  answers: number[];
  correct: boolean[];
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
  /** The current case's mode; fixed at "begin" so the questions never change mid-case. */
  mode: DecideMode;
  records: CaseRecord[];
}

export type FlowAction =
  /** mode: the mode this case is asked in (caseMode: standard when it has no field variant). */
  | { type: "begin"; mode?: DecideMode }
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
    mode: "standard",
    records: [],
  };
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
      return { ...state, phase: "question", qIndex: 0, mode, answers: blank(mode) };
    }

    case "answer": {
      // Selecting locks the answer: a second tap on the same question is ignored.
      if (state.phase !== "question" || state.answers[state.qIndex] !== null) return state;
      const answers = [...state.answers];
      answers[state.qIndex] = action.authoredIndex;
      return { ...state, answers };
    }

    case "continue":
      if (state.phase === "question") {
        if (state.answers[state.qIndex] === null) return state; // must answer first; no skipping
        if (state.qIndex < state.answers.length - 1) return { ...state, qIndex: state.qIndex + 1 };
        return { ...state, phase: "reveal" };
      }
      if (state.phase === "reveal") return { ...state, phase: "confidence" };
      return state;

    case "confidence": {
      // One confidence tap per case, after the last decide question (paired included).
      if (state.phase !== "confidence") return state;
      const caseId = state.caseIds[state.caseIndex];
      const key = correctIndexes(caseId, state.mode);
      const answers = state.answers as number[];
      const record: CaseRecord = {
        caseId,
        answers,
        correct: answers.map((a, i) => a === key[i]),
        confidence: action.confidence,
        mode: state.mode,
      };
      const records = [...state.records, record];
      const last = state.caseIndex >= state.caseIds.length - 1;
      return {
        ...state,
        records,
        caseIndex: last ? state.caseIndex : state.caseIndex + 1,
        phase: last ? "summary" : "film",
        qIndex: 0,
        answers: blank("standard"),
        mode: "standard",
      };
    }
  }
}

/** How far through the set, 0 to 1: every answer, reveal and confidence tap moves it, and only the summary is 1. */
export function flowProgress(s: FlowState): number {
  if (s.phase === "summary") return 1;
  const questions = s.answers.length;
  // Screens in a case: the questions, the reveal, the confidence tap.
  const done =
    s.phase === "film" ? 0 : s.phase === "question" ? s.qIndex + (s.answers[s.qIndex] === null ? 0 : 1) : s.phase === "reveal" ? questions : questions + 1;
  return (s.caseIndex + done / (questions + 2)) / s.caseIds.length;
}
