// localStorage persistence (specs/case-flow.md §7). Parsing and migration are pure;
// only readProgress/writeProgress touch the browser.

import type { CaseProgress, Progress } from "./types";

export const STORAGE_KEY = "ft:v1";

export function emptyProgress(): Progress {
  return { version: 1, streak: { count: 0, lastDay: null }, cases: {}, settings: {} };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function migrateCase(raw: unknown): CaseProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.dueDate !== "string" || !DAY.test(r.dueDate)) return null;
  const attempts = typeof r.attempts === "number" ? r.attempts : 1;
  const lastCorrect = r.lastCorrect === true;
  const confidence =
    r.confidence === "guessed" || r.confidence === "fairly-sure" || r.confidence === "certain"
      ? r.confidence
      : "guessed";
  return {
    attempts,
    correctCount: typeof r.correctCount === "number" ? r.correctCount : lastCorrect ? 1 : 0,
    lastCorrect,
    confidence,
    intervalDays: typeof r.intervalDays === "number" ? r.intervalDays : 1,
    dueDate: r.dueDate,
    lastSeen: typeof r.lastSeen === "string" && DAY.test(r.lastSeen) ? r.lastSeen : "1970-01-01",
    certainStreak: typeof r.certainStreak === "number" ? r.certainStreak : 0,
    confidentWrong: r.confidentWrong === true,
  };
}

/** Bring any stored shape up to the current version. Unknown or corrupt data becomes empty progress. */
export function migrate(raw: unknown): Progress {
  const base = emptyProgress();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  if (r.version !== undefined && r.version !== 1) return base;

  const streak = r.streak as Record<string, unknown> | undefined;
  if (streak && typeof streak.count === "number") {
    base.streak = {
      count: streak.count,
      lastDay: typeof streak.lastDay === "string" && DAY.test(streak.lastDay) ? streak.lastDay : null,
    };
  }
  if (r.cases && typeof r.cases === "object") {
    for (const [id, c] of Object.entries(r.cases as Record<string, unknown>)) {
      const m = migrateCase(c);
      if (m) base.cases[id] = m;
    }
  }
  if (r.settings && typeof r.settings === "object") base.settings = r.settings as Record<string, unknown>;
  return base;
}

export function parseProgress(json: string | null): Progress {
  if (!json) return emptyProgress();
  try {
    return migrate(JSON.parse(json));
  } catch {
    return emptyProgress();
  }
}

export function readProgress(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyProgress();
  }
}

export function writeProgress(p: Progress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage full or blocked (private mode). Progress for this session is lost; the flow still works.
  }
}
