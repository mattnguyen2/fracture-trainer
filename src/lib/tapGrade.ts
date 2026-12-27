// Tap grading (specs/case-flow.md §2): one tap on the film before the questions, graded on the reveal
// against the case's target pins. Pure: the viewer supplies where the tap landed.

import type { Film } from "./films";
import type { Confidence } from "./types";

/** How far from a pin still counts, as a share of the film's width. A pin's own `radius` replaces it. */
export const TAP_TOLERANCE = 0.1;

export interface FilmTap {
  /** The film tapped. */
  src: string;
  /** Normalized 0-1 coordinates on the film, like a pin's. */
  x: number;
  y: number;
  /** Film height / width, so distances are true in both directions. */
  ratio: number;
}

export interface LockedTap extends FilmTap {
  confidence: Confidence;
}

export interface TapGrade {
  hit: boolean;
  /** The film to open the reveal on, and the pin the tap was graded against. */
  filmIndex: number;
  pinIndex: number;
  /** Tap to pin, in whole percent of the film's width. Null when the tapped film has no target pin. */
  percent: number | null;
  /** The furthest that counts, in the same unit. */
  tolerance: number;
}

const hasTarget = (f: Film): boolean => !f.pending && f.annotations.some((a) => a.kind === "target");

/** Only a case with a target pin on a film that can be shown has anything to grade. */
export const canTap = (films: Film[]): boolean => films.some(hasTarget);

const KEY_STEP = 0.02;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Keyboard marker after one arrow key: the same distance on the film in every direction, never off it. Null for other keys. */
export function stepMarker(from: { x: number; y: number }, key: string, ratio: number): { x: number; y: number } | null {
  const arrow = ARROWS[key];
  if (!arrow) return null;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { x: clamp(from.x + arrow[0] * KEY_STEP), y: clamp(from.y + (arrow[1] * KEY_STEP) / ratio) };
}

/** Graded against the target pin the tap fits best. Other pins never count. Null when there is no target. */
export function gradeTap(films: Film[], tap: FilmTap): TapGrade | null {
  if (!canTap(films)) return null;
  const tapped = films.findIndex((f) => f.src === tap.src && hasTarget(f));
  const filmIndex = tapped >= 0 ? tapped : films.findIndex(hasTarget);
  const graded = films[filmIndex].annotations
    // Numbered before filtering: pinIndex matches the number on the film.
    .map((pin, pinIndex) => ({
      kind: pin.kind,
      pinIndex,
      // Whole percents on both sides, so the numbers shown always agree with the grade.
      percent: Math.round(Math.hypot(tap.x - pin.x, (tap.y - pin.y) * tap.ratio) * 100),
      tolerance: Math.round((pin.radius ?? TAP_TOLERANCE) * 100),
    }))
    .filter((g) => g.kind === "target");
  const { pinIndex, percent, tolerance } = tapped < 0 ? graded[0] : graded.reduce((a, b) => (b.percent - b.tolerance < a.percent - a.tolerance ? b : a));
  return { hit: tapped >= 0 && percent <= tolerance, filmIndex, pinIndex, percent: tapped < 0 ? null : percent, tolerance };
}

const SURE: Record<Confidence, string> = { guessed: "You were guessing", "fairly-sure": "You were fairly sure", certain: "You were certain" };

/** What the reveal says about the tap: how far it was, then how sure the learner was. */
export function tapLines(films: Film[], grade: TapGrade, confidence: Confidence): { distance: string; confidence: string } {
  const film = films[grade.filmIndex];
  const pin = `pin ${grade.pinIndex + 1}`;
  const distance =
    grade.percent === null
      ? `The view you tapped has no target pin. Look at ${pin} on the ${film.label} view.`
      : `Your tap was ${grade.percent < 1 ? "less than 1" : grade.percent}% of the film's width from ${pin}: ${film.annotations[grade.pinIndex].label}. Up to ${grade.tolerance}% counts.`;
  const next = grade.hit
    ? confidence === "guessed"
      ? ", and you were right. Look at what is there so next time you know it."
      : "."
    : confidence === "guessed"
      ? "."
      : ". Find what misled you before you move on.";
  return { distance, confidence: SURE[confidence] + next };
}
