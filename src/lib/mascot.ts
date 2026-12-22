import { isCaseCorrect, isConfidentWrong } from "@/lib/scheduler";
import type { CaseResult } from "@/lib/types";

/** The Fracturely mascot ("ortho bro"): which pose and line to show for each moment. Pure, testable. */
export type BroPose = "press" | "thumbs" | "jump" | "facepalm" | "deadlift";

export interface BroReaction {
  pose: BroPose;
  /** Speech bubble text. No em dashes (user-facing copy). */
  line: string;
  /** Harder version of the pose's animation (confident and wrong). */
  hard?: boolean;
  /** Small one-shot shake of the reveal around the mascot (fast correct). */
  screenShake?: boolean;
}

/** Idle: shoulder press with a bone overhead. Not on screen since Home was cut to one phone screen. */
export const BRO_IDLE: BroReaction = { pose: "press", line: "Ready?" };

/**
 * A case answered this fast (time on the three question screens only, not reading the
 * explanations between them) and correct gets the excited reaction.
 */
export const FAST_CORRECT_MS = 5000;

/**
 * Fast-correct budget for a case with `questions` question screens: the same pace per screen as a
 * three-question case, so a Mixed (paired) case with four screens gets 4/3 of the budget.
 */
export function fastCorrectMs(questions: number): number {
  return (FAST_CORRECT_MS * questions) / 3;
}

/**
 * Case reveal in Learn: same "correct" rule as scoring (classify and decide both right).
 * questions: question screens asked (3, or 4 in Mixed), which sets the fast-correct budget.
 */
export function revealReaction(correct: [boolean, boolean, boolean], answerMs: number | null, questions = 3): BroReaction {
  if (!isCaseCorrect({ correct, confidence: "guessed" })) return { pose: "facepalm", line: "Bro..." };
  if (answerMs !== null && answerMs >= 0 && answerMs < fastCorrectMs(questions)) {
    return { pose: "jump", line: "ANCEF!", screenShake: true };
  }
  return { pose: "thumbs", line: "Nice." };
}

/** After the confidence tap: only confident-and-wrong (the scheduler's rule) gets a reaction. */
export function confidenceReaction(result: CaseResult): BroReaction | null {
  return isConfidentWrong(result) ? { pose: "facepalm", line: "Bro. Confidence?", hard: true } : null;
}

/** Normal pause after a confidence tap, and the longer one that lets the facepalm play. */
export const CONFIDENCE_BEAT_MS = 160;
export const CONFIDENT_WRONG_BEAT_MS = 650;

/** Set or review complete, which is also when a streak milestone is reached. */
export const BRO_SET_COMPLETE: BroReaction = { pose: "deadlift", line: "Gains secured." };

/**
 * Sum of time spent on each question screen until its answer tap. questions: screens asked
 * (3, or 4 in a Mixed paired case); null unless every one has a valid time.
 */
export function answerTime(perQuestionMs: number[], questions = 3): number | null {
  if (perQuestionMs.length !== questions) return null;
  let total = 0;
  for (let i = 0; i < questions; i++) {
    const ms = perQuestionMs[i]; // indexed, so a hole (unanswered question) is caught too
    if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return null;
    total += ms;
  }
  return total;
}
