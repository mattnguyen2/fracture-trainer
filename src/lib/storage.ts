// localStorage persistence (specs/case-flow.md §7). Parsing and migration are pure;
// only readProgress/writeProgress touch the browser.

import { APP_NAME } from "./brand";
import { ERROR_CATEGORIES, type ErrorCount } from "./errors";
import { deriveStandardTrack } from "./field";
import type { CaseProgress, ConceptProgress, FieldProgress, Progress, WalkRun } from "./types";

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
      : null; // unrecorded, not low confidence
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

function migrateField(raw: unknown): FieldProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.attempts !== "number" || typeof r.correctCount !== "number") return null;
  if (r.attempts < 0 || r.correctCount < 0 || r.correctCount > r.attempts) return null;
  return { attempts: r.attempts, correctCount: r.correctCount };
}

function migrateConcept(raw: unknown): ConceptProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.dueDate !== "string" || !DAY.test(r.dueDate)) return null;
  return {
    intervalDays: typeof r.intervalDays === "number" ? r.intervalDays : 1,
    dueDate: r.dueDate,
    lastCase: typeof r.lastCase === "string" ? r.lastCase : "",
  };
}

function migrateErrors(raw: unknown): Progress["errors"] {
  if (!raw || typeof raw !== "object") return undefined;
  const out: NonNullable<Progress["errors"]> = {};
  for (const category of ERROR_CATEGORIES) {
    const { seen, picked } = ((raw as Record<string, unknown>)[category] ?? {}) as Partial<ErrorCount>;
    if (typeof seen === "number" && typeof picked === "number" && picked >= 0 && seen >= picked) out[category] = { seen, picked };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

const isIndex = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

/** Shape only: resumeWalk checks it against the walkthrough itself. */
function migrateRun(raw: unknown): WalkRun | null {
  if (!raw || typeof raw !== "object") return null;
  const { id, setting, pos, answers, examined } = raw as Record<string, unknown>;
  if (typeof id !== "string" || !isIndex(pos)) return null;
  if (setting !== "standard" && setting !== "field" && setting !== "paired") return null;
  if (!Array.isArray(answers) || !answers.every((a) => a === null || isIndex(a))) return null;
  return { id, setting, pos, answers, examined: Array.isArray(examined) ? examined.filter(isIndex) : [] };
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
  // Left absent when absent or unusable: conceptsOf then derives it from the cases.
  if (r.concepts && typeof r.concepts === "object" && !Array.isArray(r.concepts)) {
    base.concepts = {};
    for (const [id, c] of Object.entries(r.concepts as Record<string, unknown>)) {
      const m = migrateConcept(c);
      if (m) base.concepts[id] = m;
    }
  }
  const track = (raw: unknown): Record<string, FieldProgress> | undefined => {
    if (!raw || typeof raw !== "object") return undefined;
    const out: Record<string, FieldProgress> = {};
    for (const [id, f] of Object.entries(raw as Record<string, unknown>)) {
      const m = migrateField(f);
      if (m) out[id] = m;
    }
    return out;
  };
  const field = track(r.field);
  if (field && Object.keys(field).length > 0) base.field = field;
  // Standard track: stored since Paired Decide; older data derives it (all attempts minus field).
  base.standard = track(r.standard) ?? deriveStandardTrack(base);
  if (r.walkthroughs && typeof r.walkthroughs === "object") {
    const w: Record<string, CaseProgress> = {};
    for (const [id, c] of Object.entries(r.walkthroughs as Record<string, unknown>)) {
      const m = migrateCase(c);
      if (m) w[id] = m;
    }
    if (Object.keys(w).length > 0) base.walkthroughs = w;
  }
  const run = migrateRun(r.walkthroughRun);
  if (run) base.walkthroughRun = run;
  const errors = migrateErrors(r.errors);
  if (errors) base.errors = errors;
  if (r.settings && typeof r.settings === "object") base.settings = r.settings as Record<string, unknown>;
  return base;
}

/** Stored JSON to progress. Unreadable data becomes empty progress with `ok` false; nothing stored yet is ok. */
function parseStored(json: string | null): { progress: Progress; ok: boolean } {
  if (!json) return { progress: emptyProgress(), ok: true };
  try {
    const raw = JSON.parse(json);
    const ok = !!raw && typeof raw === "object" && !Array.isArray(raw) && (raw.version === undefined || raw.version === 1);
    return { progress: migrate(raw), ok };
  } catch {
    return { progress: emptyProgress(), ok: false };
  }
}

export function parseProgress(json: string | null): Progress {
  return parseStored(json).progress;
}

/** What StorageWarning tells the learner: the last read or the last write failed. */
export type StorageProblem = "load" | "save" | null;
let problem: StorageProblem = null;
const listeners = new Set<() => void>();

function setProblem(next: StorageProblem): void {
  if (next === problem) return;
  problem = next;
  listeners.forEach((l) => l());
}

export const storageProblem = (): StorageProblem => problem;

export function onStorageProblem(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Never throws: a failed or corrupt read gives empty progress and raises the warning. */
export function readProgress(): Progress {
  let json: string | null;
  try {
    json = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    setProblem("load");
    return emptyProgress();
  }
  const { progress, ok } = parseStored(json);
  if (!ok) setProblem("load");
  else if (problem === "load") setProblem(null);
  return progress;
}

/** Never throws: when storage is full or blocked the flow still works, the warning shows, and this returns false. */
export function writeProgress(p: Progress): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    setProblem(null);
    return true;
  } catch {
    setProblem("save");
    return false;
  }
}

// Export / import (spec §7): the learner owns their data. Pure; the settings page does the
// file download, file reading and the final writeProgress.

/** Data identifier inside export files. Not the display name: kept so older exports still import. */
export const EXPORT_APP = "fracture-trainer";
/** Largest import accepted. A full pack history is a few KB; this only stops accidents. */
export const MAX_IMPORT_BYTES = 1_000_000;

export interface ProgressExport {
  app: typeof EXPORT_APP;
  format: 1;
  /** ISO timestamp, passed in (no clock here). */
  exportedAt: string;
  storageKey: typeof STORAGE_KEY;
  progress: Progress;
}

export function exportProgress(progress: Progress, exportedAt: string): string {
  const data: ProgressExport = { app: EXPORT_APP, format: 1, exportedAt, storageKey: STORAGE_KEY, progress };
  return JSON.stringify(data, null, 2);
}

/** File name for an export, e.g. fracturewise-progress-2026-12-19.json. */
export function exportFileName(day: string): string {
  return `${APP_NAME.toLowerCase()}-progress-${day}.json`;
}

export type ImportResult =
  | { ok: true; progress: Progress; cases: number; dropped: number }
  | { ok: false; error: string };

/**
 * Validate an imported file. Accepts an export file or a bare stored value (the ft:v1 JSON).
 * Runs the same migration as loading, drops entries that are malformed or name cases this
 * version does not have, and reports how many were dropped. Never throws.
 */
export function parseImport(text: string, knownCaseIds: Set<string>): ImportResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: "This file is too large to be a progress export." };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not valid JSON." };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: `This file does not look like ${APP_NAME} progress.` };
  }
  const outer = data as Record<string, unknown>;
  if (outer.app !== undefined && outer.app !== EXPORT_APP) {
    return { ok: false, error: "This file is from a different app." };
  }
  const raw = (outer.app === EXPORT_APP ? outer.progress : outer) as Record<string, unknown> | undefined;
  if (!raw || typeof raw !== "object" || (typeof raw.cases !== "object" && typeof raw.streak !== "object")) {
    return { ok: false, error: `This file does not look like ${APP_NAME} progress.` };
  }
  if (raw.version !== undefined && raw.version !== 1) {
    return { ok: false, error: "This file was made by a newer version of the app. Update, then try again." };
  }
  const migrated = migrate(raw);
  const total = raw.cases && typeof raw.cases === "object" ? Object.keys(raw.cases).length : 0;
  const cases: Progress["cases"] = {};
  for (const [id, c] of Object.entries(migrated.cases)) if (knownCaseIds.has(id)) cases[id] = c;
  const kept = Object.keys(cases).length;
  const progress: Progress = { ...migrated, cases };
  if (migrated.field) {
    const field = Object.fromEntries(Object.entries(migrated.field).filter(([id]) => knownCaseIds.has(id)));
    if (Object.keys(field).length > 0) progress.field = field;
    else delete progress.field;
  }
  if (migrated.standard) {
    progress.standard = Object.fromEntries(Object.entries(migrated.standard).filter(([id]) => knownCaseIds.has(id)));
  }
  return { ok: true, progress, cases: kept, dropped: total - kept };
}
