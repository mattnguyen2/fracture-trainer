// Tap grading (specs/case-flow.md §2): one tap on the film before the questions, graded on the reveal
// against the case's target pins. Pure: the viewer supplies where the tap landed. In a pack with normal films the
// learner may answer "No fracture visible" instead (specs/normal-packs.md).

import { filmsFor, type Film } from "./films";
import { isMixedPack, isNormalCase } from "./mixedPack";
import type { Annotation, Case, Confidence } from "./types";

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

/** The learner's answer to the film: a spot, or no fracture. */
export type FilmAnswer = FilmTap | "no-fracture";

export interface LockedTap {
  answer: FilmAnswer;
  confidence: Confidence;
}

/** The answer now, and the one it replaced. */
export interface FilmChoice {
  now: FilmAnswer | null;
  before: FilmAnswer | null;
}

/** The last choice wins. Null is a double tap undoing its first tap (it zooms), which brings "no fracture" back. */
export function chooseOnFilm(c: FilmChoice, next: FilmAnswer | null): FilmChoice {
  if (next !== null) return { now: next, before: c.now };
  if (c.now === "no-fracture") return c;
  return { now: c.before === "no-fracture" ? c.before : null, before: null };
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
const canGrade = (films: Film[]): boolean => films.some(hasTarget);

export type TapMode = "off" | "tap" | "tap-or-none";

/**
 * Whether a pack's film step asks for a tap. One answer for the whole pack: if only some cases asked, a missing question
 * would mark the films with no fracture. So every broken case needs a target, and every normal one a film to show.
 */
export function tapMode(pack: Case[]): TapMode {
  const mixed = isMixedPack(pack);
  const ready = pack.every((c) => {
    const films = filmsFor(c);
    return isNormalCase(c) ? films.some((f) => !f.pending && !f.noFilm) : canGrade(films);
  });
  return !ready ? "off" : mixed ? "tap-or-none" : "tap";
}

const KEY_STEP = 0.02;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Keyboard marker after one arrow key: the same distance on the film in every direction, never off it. Null for other keys. */
export function stepMarker(from: { x: number; y: number }, key: string, ratio: number): { x: number; y: number } | null {
  const arrow = ARROWS[key];
  if (!arrow) return null;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { x: clamp(from.x + arrow[0] * KEY_STEP), y: clamp(from.y + (arrow[1] * KEY_STEP) / ratio) };
}

const toleranceOf = (pin: Annotation): number => Math.round((pin.radius ?? TAP_TOLERANCE) * 100);
/** Tap to pin, and how far counts. Whole percents on both sides, so the numbers shown always agree with the grade. */
const reach = (pin: Annotation, tap: FilmTap) => ({
  percent: Math.round(Math.hypot(tap.x - pin.x, (tap.y - pin.y) * tap.ratio) * 100),
  tolerance: toleranceOf(pin),
});

/** Graded against the target pin the tap fits best. Other pins never count. Null when there is no target. */
export function gradeTap(films: Film[], tap: FilmTap): TapGrade | null {
  if (!canGrade(films)) return null;
  const tapped = films.findIndex((f) => f.src === tap.src && hasTarget(f));
  const filmIndex = tapped >= 0 ? tapped : films.findIndex(hasTarget);
  const graded = films[filmIndex].annotations
    // Numbered before filtering: pinIndex matches the number on the film.
    .map((pin, pinIndex) => ({
      kind: pin.kind,
      pinIndex,
      ...reach(pin, tap),
    }))
    .filter((g) => g.kind === "target");
  const { pinIndex, percent, tolerance } = tapped < 0 ? graded[0] : graded.reduce((a, b) => (b.percent - b.tolerance < a.percent - a.tolerance ? b : a));
  return { hit: tapped >= 0 && percent <= tolerance, filmIndex, pinIndex, percent: tapped < 0 ? null : percent, tolerance };
}

const SURE: Record<Confidence, string> = { guessed: "You were guessing", "fairly-sure": "You were fairly sure", certain: "You were certain" };

/** How sure the learner was, and what to do about it. */
function confidenceLine(right: boolean, confidence: Confidence): string {
  const next = right
    ? confidence === "guessed"
      ? ", and you were right. Look at what is there so next time you know it."
      : "."
    : confidence === "guessed"
      ? "."
      : ". Find what misled you before you move on.";
  return SURE[confidence] + next;
}

const CLEAR_FILM = "A clear film does not clear the patient.";

/** The card on the reveal about the film step. */
export interface TapResult {
  heading: string;
  right: boolean;
  title: string;
  lines: string[];
  confidence: string;
  /** The film to open the reveal on. Null: the primary one. */
  filmIndex: number | null;
  /** The target pin to circle, if the film has one. */
  grade: TapGrade | null;
}

/** Null when a broken case has no target pin, which the pack gate prevents. */
export function tapResult(films: Film[], { answer, confidence }: LockedTap, normal: boolean): TapResult | null {
  const done = (r: Omit<TapResult, "heading" | "confidence">): TapResult => ({
    ...r,
    heading: answer === "no-fracture" ? "Your first read" : "Your tap",
    confidence: confidenceLine(r.right, confidence),
  });

  if (normal) {
    if (answer === "no-fracture") {
      return done({ right: true, title: "Right, no fracture visible", lines: ["The pins show what to check each time.", CLEAR_FILM], filmIndex: null, grade: null });
    }
    const filmIndex = films.findIndex((f) => f.src === answer.src);
    const near = films[filmIndex].annotations
      .map((pin, i) => ({ pin, i, ...reach(pin, answer) }))
      .filter((p) => p.pin.kind === "normal" && p.percent <= p.tolerance)
      .sort((a, b) => a.percent - b.percent)[0];
    const line = near ? `You marked pin ${near.i + 1}: ${near.pin.label}. Nothing is broken there.` : "No fracture is visible where you tapped. The pins show what to check.";
    return done({ right: false, title: "False alarm", lines: [line, CLEAR_FILM], filmIndex, grade: null });
  }

  if (answer === "no-fracture") {
    const filmIndex = films.findIndex(hasTarget);
    if (filmIndex < 0) return null;
    const film = films[filmIndex];
    const pinIndex = film.annotations.findIndex((a) => a.kind === "target");
    const pin = film.annotations[pinIndex];
    const where = films.length > 1 ? ` on the ${film.label} view` : "";
    const grade = { hit: false, filmIndex, pinIndex, percent: null, tolerance: toleranceOf(pin) };
    return done({ right: false, title: "Missed fracture", lines: [`You called this film clear. Look at pin ${pinIndex + 1}${where}: ${pin.label}.`], filmIndex, grade });
  }

  const grade = gradeTap(films, answer);
  if (!grade) return null;
  const film = films[grade.filmIndex];
  const pin = `pin ${grade.pinIndex + 1}`;
  const distance =
    grade.percent === null
      ? `The view you tapped has no target pin. Look at ${pin} on the ${film.label} view.`
      : `Your tap was ${grade.percent < 1 ? "less than 1" : grade.percent}% of the film's width from ${pin}: ${film.annotations[grade.pinIndex].label}. Up to ${grade.tolerance}% counts.`;
  return done({ right: grade.hit, title: grade.hit ? "On target" : "Off target", lines: [distance], filmIndex: grade.filmIndex, grade });
}
