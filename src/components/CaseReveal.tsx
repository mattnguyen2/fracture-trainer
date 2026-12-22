"use client";

import Link from "next/link";
import { FilmViewer } from "@/components/FilmViewer";
import { ResultRows } from "@/components/ResultRows";
import { askedQuestions, contrastLine, schedulerCorrect, stepLabel, type DecideMode } from "@/lib/field";
import { teachingFilmFor, type Film } from "@/lib/films";
import { MAX_CASE_POINTS, scoreCase } from "@/lib/scoring";
import type { Case, FieldVariant, ScienceCard } from "@/lib/types";

export const SCIENCE_ROWS: { key: keyof ScienceCard; label: string }[] = [
  { key: "mechanism", label: "Mechanism" },
  { key: "stability", label: "Stability" },
  { key: "bloodSupply", label: "Blood supply" },
  { key: "healing", label: "Healing" },
  { key: "missRisk", label: "Miss risk" },
];

export const STEP_LABEL = ["Locate", "Classify", "Decide"];

const PRIMARY =
  "press flex min-h-14 items-center justify-center rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400";

/**
 * The teaching reveal (specs/case-flow.md §2.3): annotated film with its credit (credits show
 * here and nowhere earlier), the optional teaching image from another patient (shown here and
 * nowhere earlier), pearl, science card, sources. Shared by Learn, the Rounds case
 * review and Browse.
 *
 * answers: authored-order answer per question, null = not asked (locate in Rounds).
 * Omit answers for study mode (Browse): each question's key and explanation are listed instead.
 * mode: the decide mode the case was asked in (Learn, Rounds). Field and paired add the Field notes card;
 * paired also adds the contrast line. Omitted = standard (Browse).
 */
export function CaseReveal({
  c,
  answers,
  mode = "standard",
  films,
  first,
  credits,
  onContinue,
  continueHref,
  continueLabel = "Continue",
}: {
  c: Case;
  answers?: (number | null)[];
  mode?: DecideMode;
  films: Film[];
  first: number;
  credits: Record<string, string>;
  onContinue?: () => void;
  /** Render Continue as a link instead of a button. */
  continueHref?: string;
  continueLabel?: string;
}) {
  const teaching = teachingFilmFor(c);
  const fieldVariant = mode !== "standard" ? c.fieldVariant : undefined;
  const contrast = mode === "paired" ? contrastLine(c) : null;
  return (
    <>
      {answers ? <AnswerRows c={c} answers={answers} mode={fieldVariant ? mode : "standard"} /> : <StudyAnswers c={c} />}

      <FilmViewer key={`${c.id}-reveal`} films={films} initialIndex={first} credits={credits} withPins withCredits />

      {teaching && c.reveal.teachingImage && (
        <section aria-label={c.reveal.teachingImage.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">{c.reveal.teachingImage.label}</h3>
          <p className="leading-snug text-zinc-300">{c.reveal.teachingImage.caption}</p>
          <FilmViewer key={`${c.id}-teaching`} films={[teaching]} credits={credits} withCredits />
        </section>
      )}

      <section data-flip className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Pearl</p>
        <p className="mt-1 text-lg font-medium leading-snug">{c.reveal.pearl}</p>
      </section>

      {contrast && <ContrastCard line={contrast} />}

      <section>
        <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Science card</h3>
        <dl className="mt-2 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
          {SCIENCE_ROWS.map((r) => (
            <div key={r.key} className="px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{r.label}</dt>
              <dd className="mt-1 leading-snug text-zinc-200">{c.reveal.scienceCard[r.key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      {fieldVariant && <FieldNotes v={fieldVariant} />}

      <details className="rounded-2xl border border-zinc-800 px-4 py-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm text-zinc-400">Sources ({c.sources.length})</summary>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {c.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </details>

      {continueHref ? (
        <Link href={continueHref} className={PRIMARY}>
          {continueLabel}
        </Link>
      ) : onContinue ? (
        <button type="button" onClick={onContinue} className={PRIMARY}>
          {continueLabel}
        </button>
      ) : null}
    </>
  );
}

/** Mixed (paired) contrast line, labeled so it reads as its own lesson next to the pearl. */
export function ContrastCard({ line }: { line: string }) {
  return (
    <section aria-label="Setting contrast" className="rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Standard clinical vs rural</p>
      <p className="mt-1 leading-snug text-zinc-200">{line}</p>
    </section>
  );
}

function AnswerRows({ c, answers, mode }: { c: Case; answers: (number | null)[]; mode: DecideMode }) {
  const questions = askedQuestions(c, mode);
  const right = questions.map((q, i) => answers[i] === q.correctIndex);
  const asked = answers.map((a) => a !== null);
  // Points only mean something for a full Learn attempt; a Rounds review skipped locate.
  // Paired: decide earns its points only when both decide answers are right.
  const points = asked.every(Boolean) ? scoreCase(schedulerCorrect(mode, right)).points : null;
  return (
    <>
      <div className="flex items-baseline justify-between">
        <h2 className="text-2xl font-semibold">{c.classificationSystem}</h2>
        {points !== null && (
          <span className="text-zinc-400">
            {points}/{MAX_CASE_POINTS} pts
          </span>
        )}
      </div>
      <ResultRows
        rows={questions.map((q, i) => ({
          label: stepLabel(mode, i),
          answer: q.options[q.correctIndex],
          right: asked[i] ? right[i] : null,
        }))}
      />
    </>
  );
}

function StudyAnswers({ c }: { c: Case }) {
  return (
    <>
      <h2 className="text-2xl font-semibold">{c.classificationSystem}</h2>
      <ol className="flex flex-col gap-3">
        {c.questions.map((q, i) => (
          <li key={q.kind} className="rounded-2xl border border-zinc-800 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{STEP_LABEL[i]}</p>
            <p className="mt-1 text-sm text-zinc-400">{q.prompt}</p>
            <p className="mt-2 font-semibold text-emerald-300">{q.options[q.correctIndex]}</p>
            <p className="mt-2 leading-snug text-zinc-300">{q.explanation}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

const FIELD_ROWS: { key: "changes" | "unchanged" | "transferTrigger"; label: string }[] = [
  { key: "changes", label: "What changes" },
  { key: "unchanged", label: "What does not" },
  { key: "transferTrigger", label: "Transfer trigger" },
];

/** Field notes card (specs/underserved-field-setting.md): shown only after a field Q3. */
function FieldNotes({ v }: { v: FieldVariant }) {
  const n = v.fieldNotes;
  const cite = v.sources[n.evidenceSource];
  return (
    <section aria-label="Field notes">
      <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Field notes</h3>
      <dl className="mt-2 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
        <div className="px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Setting</dt>
          <dd className="mt-1 leading-snug text-zinc-200">{v.setting}</dd>
        </div>
        {FIELD_ROWS.slice(0, 2).map((r) => (
          <div key={r.key} className="px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{r.label}</dt>
            <dd className="mt-1 leading-snug text-zinc-200">{n[r.key]}</dd>
          </div>
        ))}
        <div className="px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Evidence <span className="normal-case tracking-normal text-zinc-500">· grade {v.evidenceGrade}</span>
          </dt>
          <dd className="mt-1 leading-snug text-zinc-200">
            {n.evidence}{" "}
            {cite && (
              <a href={cite.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
                {cite.label}
              </a>
            )}
          </dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wider text-rose-400">{FIELD_ROWS[2].label}</dt>
          <dd className="mt-1 leading-snug text-zinc-200">{n.transferTrigger}</dd>
        </div>
      </dl>
      {v.sources.length > 1 && (
        <details className="mt-2 rounded-2xl border border-zinc-800 px-4 py-3">
          <summary className="min-h-11 cursor-pointer py-3 text-sm text-zinc-400">Field sources ({v.sources.length})</summary>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {v.sources.map((src) => (
              <li key={src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
                  {src.label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
