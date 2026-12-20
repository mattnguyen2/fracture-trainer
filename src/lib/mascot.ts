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

/** Home screen idle: shoulder press with a bone overhead. */
export const BRO_IDLE: BroReaction = { pose: "press", line: "Ready?" };

/**
 * A case answered this fast (time on the three question screens only, not reading the
 * explanations between them) and correct gets the excited reaction.
 */
export const FAST_CORRECT_MS = 5000;

/** Case reveal in Learn: same "correct" rule as scoring (classify and decide both right). */
export function revealReaction(correct: [boolean, boolean, boolean], answerMs: number | null): BroReaction {
  if (!isCaseCorrect({ correct, confidence: "guessed" })) return { pose: "facepalm", line: "Bro..." };
  if (answerMs !== null && answerMs >= 0 && answerMs < FAST_CORRECT_MS) {
    return { pose: "jump", line: "ANCEF!", screenShake: true };
  }
  return { pose: "thumbs", line: "Nice." };
}

/** After the confidence tap: only confident-and-wrong (the scheduler's rule) gets a reaction. */
export function confidenceReaction(result: CaseResult): BroReaction | null {
  return isConfidentWrong(result) ? { pose: "facepalm", line: "Bro. Confidence?", hard: true } : null;
}

/** Normal pause after a confidence tap, and the longer one that lets the facepalm play. */
export const CONFIDENCE_BEAT_MS = 350;
export const CONFIDENT_WRONG_BEAT_MS = 900;

/** Set or review complete, which is also when a streak milestone is reached. */
export const BRO_SET_COMPLETE: BroReaction = { pose: "deadlift", line: "Gains secured." };

/** Sum of time spent on each question screen until its answer tap. */
export function answerTime(perQuestionMs: number[]): number | null {
  if (perQuestionMs.length !== 3) return null;
  let total = 0;
  for (let i = 0; i < 3; i++) {
    const ms = perQuestionMs[i]; // indexed, so a hole (unanswered question) is caught too
    if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return null;
    total += ms;
  }
  return total;
}
