// Learn mode state machine (specs/case-flow.md §2):
// FILM -> Q1 -> Q2 -> Q3 -> REVEAL -> CONFIDENCE -> NEXT (next case's FILM, or SUMMARY).
// Pure reducer: no clock, no storage. The component persists results on CONFIDENCE.

import type { Confidence } from "./types";

export type Phase = "film" | "question" | "reveal" | "confidence" | "summary";

export interface CaseRecord {
  caseId: string;
  /** Selected option per question, as an index in authored order. */
  answers: [number, number, number];
  correct: [boolean, boolean, boolean];
  confidence: Confidence;
  /** Q3 was the case's field variant (Field setting on). */
  field: boolean;
}

export interface FlowState {
  caseIds: string[];
  caseIndex: number;
  phase: Phase;
  /** 0..2 while phase is "question". */
  qIndex: number;
  /** Authored-order answer per question for the current case; null until answered. */
  answers: (number | null)[];
  /** The current case is asked in its field version; fixed at "begin" so Q3 never swaps mid-case. */
  field: boolean;
  records: CaseRecord[];
}

export type FlowAction =
  /** field: ask this case's field variant as Q3 (toggle on and the case has one). */
  | { type: "begin"; field?: boolean }
  | { type: "answer"; authoredIndex: number }
  | { type: "continue" }
  | { type: "confidence"; confidence: Confidence };

export function initFlow(caseIds: string[]): FlowState {
  return {
    caseIds,
    caseIndex: 0,
    phase: caseIds.length === 0 ? "summary" : "film",
    qIndex: 0,
    answers: [null, null, null],
    field: false,
    records: [],
  };
}

/** correctIndexes: authored correctIndex for Q1..Q3 of the current case as asked (field Q3 when field). */
export function flowReducer(
  state: FlowState,
  action: FlowAction,
  correctIndexes: (caseId: string, field: boolean) => [number, number, number],
): FlowState {
  switch (action.type) {
    case "begin":
      if (state.phase !== "film") return state;
      return { ...state, phase: "question", qIndex: 0, field: action.field === true };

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
        if (state.qIndex < 2) return { ...state, qIndex: state.qIndex + 1 };
        return { ...state, phase: "reveal" };
      }
      if (state.phase === "reveal") return { ...state, phase: "confidence" };
      return state;

    case "confidence": {
      if (state.phase !== "confidence") return state;
      const caseId = state.caseIds[state.caseIndex];
      const key = correctIndexes(caseId, state.field);
      const answers = state.answers as [number, number, number];
      const record: CaseRecord = {
        caseId,
        answers,
        correct: [answers[0] === key[0], answers[1] === key[1], answers[2] === key[2]],
        confidence: action.confidence,
        field: state.field,
      };
      const records = [...state.records, record];
      const last = state.caseIndex >= state.caseIds.length - 1;
      return {
        ...state,
        records,
        caseIndex: last ? state.caseIndex : state.caseIndex + 1,
        phase: last ? "summary" : "film",
        qIndex: 0,
        answers: [null, null, null],
        field: false,
      };
    }
  }
}
