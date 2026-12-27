// Shapes of case content (content/cases/*.json) and stored progress (localStorage "ft:v1").
// The JSON Schema in content/cases/case.schema.json is the source of truth for Case;
// keep the two in step.

import type { ErrorCategory, ErrorCount } from "./errors";
import type { DecideMode } from "./field";

export type QuestionKind = "locate" | "classify" | "decide";

/** Why one wrong option is wrong, shown on the reveal. */
export interface Distractor {
  /** The wrong option, word for word. */
  option: string;
  /** The mistake that leads here. */
  error: string;
  /** The kind of mistake (specs/error-taxonomy.md). */
  category: ErrorCategory;
  why: string;
}

export interface Question {
  kind: QuestionKind;
  prompt: string;
  options: string[];
  /** Index into options in authored order (options are shuffled at runtime). */
  correctIndex: number;
  explanation: string;
  distractors?: Distractor[];
}

export interface Annotation {
  /** Normalized 0-1 coordinates on the image. */
  x: number;
  y: number;
  label: string;
  /** Label of the view the pin sits on; omitted = the primary film (image.src). */
  view?: string;
  /** Only "target" is graded by a tap. "normal" (checked, unbroken), "landmark" and no kind are shown, never scored. */
  kind?: "target" | "normal" | "landmark";
  /** How far a tap may land and still count, as a share of the film's width (src/lib/tapGrade.ts). */
  radius?: number;
}

/** Pixel size of a film. Read from the file by loadCases(), never written in the JSON. */
export interface ImageSize {
  w: number;
  h: number;
}

/** One film in the view switcher. */
export interface ImageView {
  label: string;
  src: string;
  alt: string;
  attributionId: string;
  size?: ImageSize;
}

/**
 * An image from a different patient, or this patient's other side, shown only on the reveal (never before answering), e.g. an
 * MRI showing what a radiographically occult injury looks like. Not part of image.views.
 */
export interface TeachingImage {
  /** Heading shown above the image; should make clear whose image it is. */
  label: string;
  caption: string;
  src: string;
  alt: string;
  attributionId: string;
  size?: ImageSize;
}

export interface ScienceCard {
  mechanism: string;
  stability: string;
  bloodSupply: string;
  healing: string;
  missRisk: string;
}

export interface Source {
  label: string;
  url: string;
}

/** A case's films: primary image plus optional views. */
export interface FilmImage {
  src: string;
  alt: string;
  /** Every film in switcher order; empty = just the image above. Must include image.src when non-empty. */
  views: ImageView[];
  attributionId: string;
  size?: ImageSize;
  noFilm?: never;
}

/** Text shown in place of a film for a deliberate no-film case. */
export interface NoFilm {
  label: string;
  detail: string;
}

/**
 * Deliberate no-film case (e.g. radiographs read as normal): the screens show a text panel.
 * Allowed at launch only for cases on the launch check's explicit allowlist.
 */
export interface NoFilmImage {
  noFilm: NoFilm;
  alt: string;
  views: [];
  src?: never;
  attributionId?: never;
}

/** A field-variant source: PMID or DOI required (schema enforces at least one). */
export interface FieldSource {
  label: string;
  url: string;
  pmid?: string;
  doi?: string;
}

export type FieldConstraint =
  | "no-imaging"
  | "imaging-is-a-trip"
  | "no-orthopedics"
  | "transfer-delay"
  | "limited-supplies"
  | "work-constraint"
  | "telehealth-available";

/**
 * Optional Field Setting variant (specs/underserved-field-setting.md Phase 1). Same patient, limited
 * resources. With Field setting on, it replaces Q3 (decide); the reveal adds a Field notes card.
 */
export interface FieldVariant {
  /** One line: distance to care, imaging, supplies, work. */
  setting: string;
  constraints: FieldConstraint[];
  stem: string;
  options: string[];
  /** The key: index into options in authored order. */
  correctIndex: number;
  explanation: string;
  distractors?: Distractor[];
  /** Set only on a same-answer pair: why the setting does not change the answer. The key is then the standard key word for word. */
  sameAnswerReason?: string;
  fieldNotes: {
    changes: string;
    unchanged: string;
    evidence: string;
    /** Index into sources: the evidence line's citation. */
    evidenceSource: number;
    transferTrigger: string;
  };
  evidenceGrade: "A" | "B" | "C" | "D";
  sources: FieldSource[];
}

export interface Case {
  id: string;
  pack: string;
  fractureType: string;
  classificationSystem: string;
  difficulty: 1 | 2 | 3;
  history: string;
  /** Exact pieces of history that decide the answer, highlighted on the reveal. */
  keyInfo?: string[];
  image: FilmImage | NoFilmImage;
  questions: [Question, Question, Question];
  reveal: {
    annotations: Annotation[];
    scienceCard: ScienceCard;
    pearl: string;
    attendingTip?: string;
    /** Optional reveal-only image, not one of the films asked about. */
    teachingImage?: TeachingImage;
  };
  tags: string[];
  sources: Source[];
  fieldVariant?: FieldVariant;
  /** No fracture visible on its film. Worked out by loadCases(), never written in the JSON. */
  normal?: boolean;
}

export type Confidence = "guessed" | "fairly-sure" | "certain";

/** One finished attempt at a case: per-question correctness in Q1, Q2, Q3 order. */
export interface CaseResult {
  correct: [boolean, boolean, boolean];
  /** Tapped on Classify. Null = not asked (Walkthrough), which is not the same as "guessed". */
  confidence: Confidence | null;
}

export interface CaseProgress {
  attempts: number;
  /** Attempts where the case counted as correct (Q2 and Q3 right). */
  correctCount: number;
  lastCorrect: boolean;
  /** Last attempt's confidence; null = unrecorded, never read as low confidence. */
  confidence: Confidence | null;
  intervalDays: number;
  /** YYYY-MM-DD */
  dueDate: string;
  /** YYYY-MM-DD of the last attempt; used so a case is never served twice in one day. */
  lastSeen: string;
  /** Consecutive correct + certain attempts; 3 retires the case to 30-day maintenance. */
  certainStreak: number;
  /** Last attempt got Classify wrong while fairly sure or certain (the danger zone). */
  confidentWrong: boolean;
}

/** Schedule of one missed concept: a skill on a fracture type (src/lib/concepts.ts). */
export interface ConceptProgress {
  intervalDays: number;
  /** YYYY-MM-DD */
  dueDate: string;
  /** Case the schedule was last set on, so the next review can use a different film. */
  lastCase: string;
}

export interface Streak {
  count: number;
  /** YYYY-MM-DD of the last completed daily set, or null if never. */
  lastDay: string | null;
}

/** Attempts on one decide track (standard or field) for a case. */
export interface FieldProgress {
  attempts: number;
  /** Attempts with classify and the field decide question both right. */
  correctCount: number;
}

/** A walkthrough left part way, so it can be picked up again (src/lib/walkthrough.ts). */
export interface WalkRun {
  id: string;
  /** The setting it was started under; it decides which steps are asked. */
  setting: DecideMode;
  pos: number;
  /** Authored-order answer per step, null where there is none. */
  answers: (number | null)[];
  /** Examine items opened, in order. */
  examined: number[];
}

export interface Progress {
  version: 1;
  streak: Streak;
  /** Every attempt, any mode. The scheduler uses Q3 as asked; in paired mode, the weaker of the two. */
  cases: Record<string, CaseProgress>;
  /**
   * Missed concepts by concept id, which the daily set reviews. Absent in progress saved before
   * concepts existed: conceptsOf derives it from `cases`.
   */
  concepts?: Record<string, ConceptProgress>;
  /** Standard decide track: attempts where the standard Q3 was asked (standard and paired). */
  standard?: Record<string, FieldProgress>;
  /** Field decide track: attempts where the field Q3 was asked (field and paired). */
  field?: Record<string, FieldProgress>;
  /**
   * Walkthrough attempts by walkthrough id (specs/walkthrough.md), scheduled like a case but kept
   * apart so Walkthrough accuracy never changes Learn stats or the daily set.
   */
  walkthroughs?: Record<string, CaseProgress>;
  /** The one walkthrough left part way. Gone once it is finished; starting another replaces it. */
  walkthroughRun?: WalkRun;
  /** Wrong options offered and picked, by kind of mistake (specs/error-taxonomy.md). Learn and Rounds. */
  errors?: Partial<Record<ErrorCategory, ErrorCount>>;
  settings: Record<string, unknown>;
}
