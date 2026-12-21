"use client";

import Link from "next/link";
import { FilmViewer } from "@/components/FilmViewer";
import { teachingFilmFor, type Film } from "@/lib/films";
import { MAX_CASE_POINTS, scoreCase } from "@/lib/scoring";
import type { Case, ScienceCard } from "@/lib/types";

const SCIENCE_ROWS: { key: keyof ScienceCard; label: string }[] = [
  { key: "mechanism", label: "Mechanism" },
  { key: "stability", label: "Stability" },
  { key: "bloodSupply", label: "Blood supply" },
  { key: "healing", label: "Healing" },
  { key: "missRisk", label: "Miss risk" },
];

export const STEP_LABEL = ["Locate", "Classify", "Decide"];

const PRIMARY =
  "flex min-h-14 items-center justify-center rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400";

/**
 * The teaching reveal (specs/case-flow.md §2.3): annotated film with its credit (credits show
 * here and nowhere earlier), the optional teaching image from another patient (shown here and
 * nowhere earlier), pearl, science card, sources. Shared by Learn, the Rounds case
 * review and Browse.
 *
 * answers: authored-order answer per question, null = not asked (locate in Rounds).
 * Omit answers for study mode (Browse): each question's key and explanation are listed instead.
 */
export function CaseReveal({
  c,
  answers,
  films,
  first,
  credits,
  onContinue,
  continueHref,
  continueLabel = "Continue",
}: {
  c: Case;
  answers?: (number | null)[];
  films: Film[];
  first: number;
  credits: Record<string, string>;
  onContinue?: () => void;
  /** Render Continue as a link instead of a button. */
  continueHref?: string;
  continueLabel?: string;
}) {
  const teaching = teachingFilmFor(c);
  return (
    <>
      {answers ? <AnswerRows c={c} answers={answers} /> : <StudyAnswers c={c} />}

      <FilmViewer key={`${c.id}-reveal`} films={films} initialIndex={first} credits={credits} withPins withCredits />

      {teaching && c.reveal.teachingImage && (
        <section aria-label={c.reveal.teachingImage.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">{c.reveal.teachingImage.label}</h3>
          <p className="leading-snug text-zinc-300">{c.reveal.teachingImage.caption}</p>
          <FilmViewer key={`${c.id}-teaching`} films={[teaching]} credits={credits} withCredits />
        </section>
      )}

      <section className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Pearl</p>
        <p className="mt-1 text-lg font-medium leading-snug">{c.reveal.pearl}</p>
      </section>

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

      <details className="rounded-2xl border border-zinc-800 px-4 py-3">
        <summary className="min-h-8 cursor-pointer text-sm text-zinc-400">Sources ({c.sources.length})</summary>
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

function AnswerRows({ c, answers }: { c: Case; answers: (number | null)[] }) {
  const correct = c.questions.map((q, i) => answers[i] === q.correctIndex) as [boolean, boolean, boolean];
  const asked = answers.map((a) => a !== null);
  // Points only mean something for a full Learn attempt; a Rounds review skipped locate.
  const points = asked.every(Boolean) ? scoreCase(correct).points : null;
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
      <ul className="flex flex-col gap-1 text-sm">
        {c.questions.map((q, i) => (
          <li key={q.kind} className="flex gap-2">
            {asked[i] ? (
              <span className={correct[i] ? "text-emerald-400" : "text-rose-400"}>{correct[i] ? "✓" : "✗"}</span>
            ) : (
              <span className="text-zinc-500" aria-label="not asked">
                ·
              </span>
            )}
            <span className="text-zinc-400">{STEP_LABEL[i]}:</span>
            <span>{q.options[q.correctIndex]}</span>
          </li>
        ))}
      </ul>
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
