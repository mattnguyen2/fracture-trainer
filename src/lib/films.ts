// The films the viewer shows for a case, in switcher order. Pure; shared by the Learn flow,
// the validator and the launch check.

import { isPlaceholderAttribution } from "./attribution";
import type { Annotation, Case, ImageSize, NoFilm } from "./types";

export interface Film {
  /** View label, or null for a case with a single unlabeled image. */
  label: string | null;
  src: string;
  alt: string;
  attributionId: string;
  pending: boolean;
  annotations: Annotation[];
  /** Reserves the film's space while it loads. */
  size?: ImageSize;
  /** Set for a deliberate no-film case: the viewer shows this text panel, and src is "". */
  noFilm?: NoFilm;
}

export function filmsFor(c: Case): Film[] {
  const pins = c.reveal?.annotations ?? [];
  if (c.image.noFilm) {
    return [{ label: null, src: "", alt: c.image.alt, attributionId: "", pending: false, annotations: [], noFilm: c.image.noFilm }];
  }
  const views = c.image?.views ?? [];
  if (views.length === 0) {
    return [
      {
        label: null,
        src: c.image.src,
        alt: c.image.alt,
        attributionId: c.image.attributionId,
        pending: isPlaceholderAttribution(c.image.attributionId),
        annotations: pins.filter((a) => a.view === undefined),
        size: c.image.size,
      },
    ];
  }
  return views.map((v) => ({
    label: v.label,
    src: v.src,
    alt: v.alt,
    attributionId: v.attributionId,
    pending: isPlaceholderAttribution(v.attributionId),
    // Pins without a view sit on the primary film (the view whose src is image.src).
    annotations: pins.filter((a) => (a.view === undefined ? v.src === c.image.src : a.view === v.label)),
    size: v.size,
  }));
}

/**
 * The reveal-only teaching image (another patient), as a single unlabeled film, or null.
 * Deliberately not part of filmsFor: the film and question screens use filmsFor, so this
 * image can never appear before the answers.
 */
export function teachingFilmFor(c: Case): Film | null {
  const t = c.reveal?.teachingImage;
  if (!t) return null;
  return { label: null, src: t.src, alt: t.alt, attributionId: t.attributionId, pending: false, annotations: [], size: t.size };
}

/** Index of the primary film (image.src), shown first. */
export function primaryFilmIndex(c: Case, films: Film[]): number {
  if (c.image.noFilm) return 0;
  const i = films.findIndex((f) => f.src === c.image.src);
  return i < 0 ? 0 : i;
}

/**
 * Every licensed attributionId the app shows, in case order, de-duplicated: the primary image,
 * every view, and the reveal-only teaching image. Placeholders are left out. The credits page lists exactly these, so a film
 * that appears anywhere (with its credit hidden until the reveal) is always credited there.
 */
export function shippedAttributionIds(cases: Case[]): string[] {
  const ids = cases.flatMap((c) => [
    ...(c.image.noFilm ? [] : [c.image.attributionId]),
    ...filmsFor(c).filter((f) => !f.noFilm).map((f) => f.attributionId),
    ...(c.reveal?.teachingImage ? [c.reveal.teachingImage.attributionId] : []),
  ]);
  return [...new Set(ids)].filter((id) => !isPlaceholderAttribution(id));
}

/** True when any film of the case is still pending license check. */
export function hasPendingFilm(c: Case): boolean {
  if (c.image.noFilm) return false;
  return isPlaceholderAttribution(c.image.attributionId) || filmsFor(c).some((f) => f.pending);
}

/** True for a deliberate no-film case (text panel instead of a film). */
export function isNoFilmCase(c: Case): boolean {
  return Boolean(c.image.noFilm);
}
