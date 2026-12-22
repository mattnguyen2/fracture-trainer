// Film zoom geometry (src/components/FilmViewer.tsx). Pure: the component supplies sizes and applies the result.
// A view is a scale about the film's center plus an offset in screen px, both measured from the frame's center.

export interface FilmView {
  scale: number;
  x: number;
  y: number;
}
export interface Size {
  w: number;
  h: number;
}
export interface Point {
  x: number;
  y: number;
}

export const MIN_SCALE = 1;
export const MAX_SCALE = 5;
/** Double-tap zoom level. */
export const TAP_SCALE = 2.5;
export const FIT: FilmView = { scale: 1, x: 0, y: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Keeps the film over its frame: it can be moved only as far as it overflows, and is centered when it does not. */
export function clampView(v: FilmView, film: Size, frame: Size): FilmView {
  const scale = clamp(v.scale, MIN_SCALE, MAX_SCALE);
  const maxX = Math.max(0, (film.w * scale - frame.w) / 2);
  const maxY = Math.max(0, (film.h * scale - frame.h) / 2);
  return { scale, x: clamp(v.x, -maxX, maxX), y: clamp(v.y, -maxY, maxY) };
}

export interface Tap extends Point {
  t: number;
}

/** Two quick taps on about the same spot. */
export function isDoubleTap(prev: Tap | null, next: Tap): boolean {
  return prev !== null && next.t - prev.t <= 300 && Math.hypot(next.x - prev.x, next.y - prev.y) <= 30;
}

/** Finger speed in px per ms over the last moves; zero if it had stopped before lifting. */
export function throwSpeed(trail: Tap[], liftedAt: number): Point {
  const a = trail[0];
  const b = trail[trail.length - 1];
  if (!a || b.t <= a.t || liftedAt - b.t > 60) return { x: 0, y: 0 };
  return { x: (b.x - a.x) / (b.t - a.t), y: (b.y - a.y) / (b.t - a.t) };
}

/** Zoom by `factor`, holding the part of the film under `at` still (at = offset from the frame's center). */
export function zoomAbout(v: FilmView, factor: number, at: Point, film: Size, frame: Size): FilmView {
  const scale = clamp(v.scale * factor, MIN_SCALE, MAX_SCALE);
  const k = scale / v.scale;
  return clampView({ scale, x: at.x - (at.x - v.x) * k, y: at.y - (at.y - v.y) * k }, film, frame);
}
