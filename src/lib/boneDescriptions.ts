// Clue, look-alike and "why it matters" lines for the 3D games (specs/matching-game-descriptions.md).
// Apart from anatomy.ts, so the text loads with the viewer and not with every page that links to it.

import data from "../../content/bone-descriptions.json";

interface Line {
  text: string;
  /** Keys of SOURCES. */
  sources: string[];
}

export interface BoneDescription {
  /** Exact structure names. A bone may be named differently in two regions. */
  names: string[];
  /** Shape does not tell it from its neighbors, so a game keeps them in full view, to be counted. */
  neighbors?: boolean;
  /** The clue. Never holds the bone's own name. */
  identify: Line;
  /** Names bones: shown only after the answer. */
  lookAlike: Line;
  why?: Line;
}

export const SOURCES: Record<string, { label: string; url: string }> = data.sources;
export const BONE_DESCRIPTIONS: BoneDescription[] = data.bones;

const byName = new Map(BONE_DESCRIPTIONS.flatMap((d) => d.names.map((n) => [n, d])));
export const describeBone = (name: string): BoneDescription | undefined => byName.get(name);
