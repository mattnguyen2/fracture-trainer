// Browse mode case library (see DECISIONS.md for how this relates to spec §5): every case,
// filterable by pack, each opening a study page with the full reveal. Pure.

import { teaserOf } from "./dashboard";
import { hasPendingFilm } from "./films";
import type { Case, Progress } from "./types";

export interface PackRef {
  id: string;
  title: string;
  system: string;
}

/** Where the learner stands on a case. Spoiler-free: never names the classification. */
export type CaseStatus = "new" | "right" | "wrong" | "danger";

export interface BrowseItem {
  id: string;
  pack: string;
  difficulty: 1 | 2 | 3;
  /** First sentence of the history; the list never names the answer. */
  teaser: string;
  status: CaseStatus;
  pendingImage: boolean;
}

export function caseStatus(id: string, progress: Progress): CaseStatus {
  const p = progress.cases[id];
  if (!p || p.attempts === 0) return "new";
  if (p.confidentWrong) return "danger";
  return p.lastCorrect ? "right" : "wrong";
}

/** Cases in pack order (as loaded), narrowed to one pack when `pack` is set. */
export function browseItems(cases: Case[], progress: Progress, pack: string | null): BrowseItem[] {
  return cases
    .filter((c) => !pack || c.pack === pack)
    .map((c) => ({
      id: c.id,
      pack: c.pack,
      difficulty: c.difficulty,
      teaser: teaserOf(c.history),
      status: caseStatus(c.id, progress),
      pendingImage: hasPendingFilm(c),
    }));
}

/** ?pack=<id> when it names a known pack; anything else means all packs. */
export function parsePackFilter(search: string, packIds: string[]): string | null {
  const v = new URLSearchParams(search).get("pack");
  return v && packIds.includes(v) ? v : null;
}

export function browseHref(pack: string | null): string {
  return pack ? `/browse?pack=${encodeURIComponent(pack)}` : "/browse";
}

export function studyHref(caseId: string): string {
  return `/browse/case/${encodeURIComponent(caseId)}`;
}
