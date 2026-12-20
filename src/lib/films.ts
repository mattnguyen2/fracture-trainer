// The films the viewer shows for a case, in switcher order. Pure; shared by the Learn flow,
// the validator and the launch check.

import { PLACEHOLDER_ATTRIBUTION } from "./attribution";
import type { Annotation, Case } from "./types";

export interface Film {
  /** View label, or null for a case with a single unlabeled image. */
  label: string | null;
  src: string;
  alt: string;
  attributionId: string;
  pending: boolean;
  annotations: Annotation[];
}

export function filmsFor(c: Case): Film[] {
  const pins = c.reveal?.annotations ?? [];
  const views = c.image?.views ?? [];
  if (views.length === 0) {
    return [
      {
        label: null,
        src: c.image.src,
        alt: c.image.alt,
        attributionId: c.image.attributionId,
        pending: c.image.attributionId === PLACEHOLDER_ATTRIBUTION,
        annotations: pins.filter((a) => a.view === undefined),
      },
    ];
  }
  return views.map((v) => ({
    label: v.label,
    src: v.src,
    alt: v.alt,
    attributionId: v.attributionId,
    pending: v.attributionId === PLACEHOLDER_ATTRIBUTION,
    // Pins without a view sit on the primary film (the view whose src is image.src).
    annotations: pins.filter((a) => (a.view === undefined ? v.src === c.image.src : a.view === v.label)),
  }));
}

/** Index of the primary film (image.src), shown first. */
export function primaryFilmIndex(c: Case, films: Film[]): number {
  const i = films.findIndex((f) => f.src === c.image.src);
  return i < 0 ? 0 : i;
}

/**
 * Every licensed attributionId the app shows, in case order, de-duplicated: the primary image
 * plus every view. Placeholders are left out. The credits page lists exactly these, so a film
 * that appears anywhere (with its credit hidden until the reveal) is always credited there.
 */
export function shippedAttributionIds(cases: Case[]): string[] {
  const ids = cases.flatMap((c) => [c.image.attributionId, ...filmsFor(c).map((f) => f.attributionId)]);
  return [...new Set(ids)].filter((id) => id !== PLACEHOLDER_ATTRIBUTION);
}

/** True when any film of the case is still pending license check. */
export function hasPendingFilm(c: Case): boolean {
  return c.image.attributionId === PLACEHOLDER_ATTRIBUTION || filmsFor(c).some((f) => f.pending);
}
