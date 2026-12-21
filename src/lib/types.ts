// Shapes of case content (content/cases/*.json) and stored progress (localStorage "ft:v1").
// The JSON Schema in content/cases/case.schema.json is the source of truth for Case;
// keep the two in step.

export type QuestionKind = "locate" | "classify" | "decide";

export interface Question {
  kind: QuestionKind;
  prompt: string;
  options: string[];
  /** Index into options in authored order (options are shuffled at runtime). */
  correctIndex: number;
  explanation: string;
}

export interface Annotation {
  /** Normalized 0-1 coordinates on the image. */
  x: number;
  y: number;
  label: string;
  /** Label of the view the pin sits on; omitted = the primary film (image.src). */
  view?: string;
}

/** One film in the view switcher. */
export interface ImageView {
  label: string;
  src: string;
  alt: string;
  attributionId: string;
}

/**
 * An image from a different patient, shown only on the reveal (never before answering), e.g. an
 * MRI showing what a radiographically occult injury looks like. Not part of image.views.
 */
export interface TeachingImage {
  /** Heading shown above the image; should make clear it is not this patient. */
  label: string;
  caption: string;
  src: string;
  alt: string;
  attributionId: string;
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

export interface Case {
  id: string;
  pack: string;
  fractureType: string;
  classificationSystem: string;
  difficulty: 1 | 2 | 3;
  history: string;
  image: FilmImage | NoFilmImage;
  questions: [Question, Question, Question];
  reveal: {
    annotations: Annotation[];
    scienceCard: ScienceCard;
    pearl: string;
    /** Optional reveal-only image from another patient. */
    teachingImage?: TeachingImage;
  };
  tags: string[];
  sources: Source[];
}

export type Confidence = "guessed" | "fairly-sure" | "certain";

/** One finished attempt at a case: per-question correctness in Q1, Q2, Q3 order. */
export interface CaseResult {
  correct: [boolean, boolean, boolean];
  confidence: Confidence;
}

export interface CaseProgress {
  attempts: number;
  /** Attempts where the case counted as correct (Q2 and Q3 right). */
  correctCount: number;
  lastCorrect: boolean;
  confidence: Confidence;
  intervalDays: number;
  /** YYYY-MM-DD */
  dueDate: string;
  /** YYYY-MM-DD of the last attempt; used so a case is never served twice in one day. */
  lastSeen: string;
  /** Consecutive correct + certain attempts; 3 retires the case to 30-day maintenance. */
  certainStreak: number;
  /** Last attempt was answered confidently but had a wrong answer (the danger zone). */
  confidentWrong: boolean;
}

export interface Streak {
  count: number;
  /** YYYY-MM-DD of the last completed daily set, or null if never. */
  lastDay: string | null;
}

export interface Progress {
  version: 1;
  streak: Streak;
  cases: Record<string, CaseProgress>;
  settings: Record<string, unknown>;
}
