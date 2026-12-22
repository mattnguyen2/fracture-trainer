"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CaseReveal } from "@/components/CaseReveal";
import { FilmViewer } from "@/components/FilmViewer";
import { RevealStage } from "@/components/Motion";
import { browseHref, studyHref, type PackRef } from "@/lib/browse";
import { filmsFor, primaryFilmIndex } from "@/lib/films";
import type { Case } from "@/lib/types";

interface Props {
  c: Case;
  pack: PackRef;
  position: { index: number; total: number; prev: string | null; next: string | null };
  credits: Record<string, string>;
  /** The pack's classification reference page, linked after the reveal. */
  reference: { href: string; system: string } | null;
}

/**
 * Study one case (Browse). History and film first, so the learner can commit to a read; one tap
 * shows the full reveal with each question's answer and explanation. Credits only on the reveal.
 * Nothing is recorded; "Quiz me" runs the case in Learn as a normal one-tap review.
 */
export function StudyCase({ c, pack, position, credits, reference }: Props) {
  const [revealed, setRevealed] = useState(false);
  const revealRef = useRef<HTMLDivElement>(null);
  const reveal = () => {
    setRevealed(true);
    // Before the next paint. Otherwise the browser keeps the links under the button in place and shows the reveal's end.
    requestAnimationFrame(() => revealRef.current?.scrollIntoView({ block: "start" }));
  };
  const films = filmsFor(c);
  const first = primaryFilmIndex(c, films);

  return (
    <main className="flex flex-col gap-4 px-4 pt-4 pb-6">
      <div className="flex items-center justify-between gap-3 text-sm text-zinc-400">
        <Link href={browseHref(c.pack)} className="min-h-11 py-3 underline underline-offset-2">
          {pack.title} cases
        </Link>
        <span>
          Case {position.index + 1} of {position.total}
        </span>
      </div>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <p className="text-xs uppercase tracking-wider text-zinc-500">History</p>
        <p className="mt-1 text-lg leading-snug">{c.history}</p>
      </section>

      {revealed ? (
        <div ref={revealRef} className="scroll-mt-4">
        <RevealStage>
          <CaseReveal c={c} films={films} first={first} credits={credits} />
          {reference && (
            <Link
              href={reference.href}
              className="flex min-h-14 items-center justify-center rounded-2xl border border-zinc-700 px-4 text-center font-medium active:bg-zinc-900"
            >
              {reference.system} reference: criteria, pearls, pitfalls
            </Link>
          )}
        </RevealStage>
        </div>
      ) : (
        <>
          <FilmViewer key={c.id} films={films} initialIndex={first} credits={credits} />
          <p className="text-sm text-zinc-400">Make your read first: where is it, what class, what next?</p>
          <button
            type="button"
            onClick={reveal}
            className="press min-h-14 rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400"
          >
            Show answers and reveal
          </button>
          <Link
            href={`/learn?review=${encodeURIComponent(c.id)}`}
            className="flex min-h-14 items-center justify-center rounded-2xl border border-zinc-700 text-lg font-medium active:bg-zinc-900"
          >
            Quiz me on this case
          </Link>
        </>
      )}

      <nav aria-label="Other cases in this pack" className="mt-2 grid grid-cols-2 gap-2">
        {position.prev ? (
          <Link
            href={studyHref(position.prev)}
            prefetch
            className="press flex min-h-12 items-center justify-center rounded-xl border border-zinc-800 text-sm active:bg-zinc-900"
          >
            ‹ Previous case
          </Link>
        ) : (
          <span />
        )}
        {position.next ? (
          <Link
            href={studyHref(position.next)}
            prefetch
            className="press flex min-h-12 items-center justify-center rounded-xl border border-zinc-800 text-sm active:bg-zinc-900"
          >
            Next case ›
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </main>
  );
}
