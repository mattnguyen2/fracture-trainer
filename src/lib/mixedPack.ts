// Packs that mix normal and broken films (specs/normal-packs.md). Apart from validateCases.ts, which imports Ajv
// and must not ship to the browser.

import type { Case } from "./types";

export const NO_FRACTURE = "No fracture visible";

/** A normal case is keyed NO_FRACTURE in Classify. */
export const isNormalCase = (c: Case): boolean => c.questions[1].options[c.questions[1].correctIndex] === NO_FRACTURE;
/** A mixed pack has any case offering it. */
export const isMixedPack = (cases: Case[]): boolean => cases.some((c) => c.questions[1].options.includes(NO_FRACTURE));
