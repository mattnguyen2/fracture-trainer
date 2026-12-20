"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { FilmViewer } from "@/components/FilmViewer";
import { studyHref } from "@/lib/browse";
import { filmsFor, primaryFilmIndex, type Film } from "@/lib/films";
import { compareHref, correctIndex, type ComparePair } from "@/lib/reference";
import type { Case } from "@/lib/types";

interface Props {
  pair: ComparePair;
  /** In authored order: cases[i] is film i and option i. Never reordered (the explanation names films by position). */
  cases: [Case, Case];
  credits: Record<string, string>;
  position: { index: number; total: number; next: string | null };
  reference: { href: string; system: string } | null;
}

const POSITION = ["First film", "Second film"];

/**
 * Neutral until answered: no history, no pair title, no credits (source titles name the diagnosis),
 * no pins, and alt text that says only which film it is. After the answer the real alt text,
 * pins and credits come back.
 */
function neutral(films: Film[], label: string): Film[] {
  return films.map((f) => ({ ...f, alt: films.length > 1 && f.label ? `${label}, ${f.label} view` : label }));
}

export function ComparePairView({ pair, cases, credits, position, reference }: Props) {
  const [choice, setChoice] = useState<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const answer = correctIndex(pair);
  const answered = choice !== null;

  const choose = (i: number) => {
    if (answered) return;
    setChoice(i);
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <main className="flex flex-col gap-4 px-4 pt-4 pb-6">
      <div className="flex items-center justify-between text-sm text-zinc-400">
        <Link href="/compare" className="min-h-11 py-3 underline underline-offset-2">
          All pairs
        </Link>
        <span>
          Pair {position.index + 1} of {position.total}
        </span>
      </div>

      <h1 className="text-xl font-semibold leading-snug">{pair.prompt}</h1>

      {cases.map((c, i) => {
        const films = filmsFor(c);
        return (
          <section key={c.id} aria-label={POSITION[i]} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">{POSITION[i]}</h2>
              {answered && i === answer && (
                <span className="rounded-full border border-emerald-700 px-2 py-0.5 text-xs text-emerald-300">The answer</span>
              )}
            </div>
            <FilmViewer
              key={`${c.id}-${answered ? "reveal" : "film"}`}
              films={answered ? films : neutral(films, POSITION[i])}
              initialIndex={primaryFilmIndex(c, films)}
              credits={credits}
              compact
              withPins={answered}
              withCredits={answered}
            />
            {answered && (
              <Link
                href={studyHref(c.id)}
                className="flex min-h-11 items-center justify-center rounded-xl border border-zinc-800 text-sm active:bg-zinc-900"
              >
                Study this case: {c.classificationSystem}
              </Link>
            )}
          </section>
        );
      })}

      <div className="flex flex-col gap-2" role="group" aria-label="Which film?">
        {pair.options.map((label, i) => {
          let style = "border-zinc-700 bg-zinc-900 active:bg-zinc-800";
          if (answered && i === answer) style = "border-emerald-500 bg-emerald-950 text-emerald-100";
          else if (answered && i === choice) style = "border-rose-500 bg-rose-950 text-rose-100";
          else if (answered) style = "border-zinc-800 bg-zinc-900 text-zinc-500";
          return (
            <button
              key={label}
              type="button"
              disabled={answered}
              aria-pressed={choice === i}
              onClick={() => choose(i)}
              className={`min-h-14 rounded-xl border px-4 py-3 text-left text-base font-medium ${style}`}
            >
              {label}
              {answered && i === answer && <span className="sr-only"> (correct answer)</span>}
              {answered && i === choice && i !== answer && <span className="sr-only"> (your answer, incorrect)</span>}
            </button>
          );
        })}
      </div>

      {answered && (
        <div ref={resultRef} className="flex scroll-mt-4 flex-col gap-4" aria-live="polite">
          <div>
            <p className={`text-lg font-semibold ${choice === answer ? "text-emerald-400" : "text-rose-400"}`}>
              {choice === answer ? "Correct." : "Not quite."}
            </p>
            <p className="mt-1 text-sm text-zinc-500">{pair.title}</p>
            <p className="mt-2 leading-relaxed text-zinc-200">{pair.explanation}</p>
          </div>

          <section aria-labelledby="discriminators">
            <h2 id="discriminators" className="text-sm font-medium uppercase tracking-wider text-zinc-500">
              What separates them
            </h2>
            <div className="mt-2 flex flex-col gap-3">
              {pair.discriminatingFeatures.map((f) => (
                <article key={f.feature} className="rounded-2xl border border-zinc-800 p-4">
                  <h3 className="font-semibold">{f.feature}</h3>
                  <dl className="mt-2 flex flex-col gap-2 text-sm">
                    {[f.caseA, f.caseB].map((v, i) => (
                      <div key={i}>
                        <dt className={`text-xs font-semibold uppercase tracking-wider ${i === answer ? "text-emerald-400" : "text-zinc-500"}`}>
                          {POSITION[i]}
                        </dt>
                        <dd className="mt-0.5 leading-snug text-zinc-200">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Pearl</p>
            <p className="mt-1 text-lg font-medium leading-snug">{pair.pearl}</p>
          </section>

          <details className="rounded-2xl border border-zinc-800 px-4 py-3">
            <summary className="min-h-8 cursor-pointer text-sm text-zinc-400">Sources ({pair.sources.length})</summary>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {pair.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </details>

          {reference && (
            <Link
              href={reference.href}
              className="flex min-h-12 items-center justify-center rounded-xl border border-zinc-700 px-3 text-center text-sm font-medium active:bg-zinc-900"
            >
              {reference.system} reference
            </Link>
          )}
          <Link
            href={position.next ? compareHref(position.next) : "/compare"}
            className="flex min-h-14 items-center justify-center rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400"
          >
            {position.next ? "Next pair" : "All pairs"}
          </Link>
        </div>
      )}
    </main>
  );
}
