"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CaseReveal } from "@/components/CaseReveal";
import { CaseSplit } from "@/components/CaseSplit";
import { FilmViewer } from "@/components/FilmViewer";
import { Icon } from "@/components/Icon";
import { RevealStage } from "@/components/Motion";
import { browseHref, studyHref, type PackRef } from "@/lib/browse";
import { filmsFor, primaryFilmIndex } from "@/lib/films";
import { goBackTo } from "@/lib/motion";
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

  const history = (
    <section className="rounded-card bg-surface p-4">
      <p className="text-sm font-semibold text-muted">History</p>
      <p className="mt-1 text-lg leading-snug">{c.history}</p>
    </section>
  );

  return (
    <main data-wide className="flex flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6">
      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        <Link href={browseHref(c.pack)} className="min-h-11 py-3 underline underline-offset-2">
          {pack.title} cases
        </Link>
        <span>
          Case {position.index + 1} of {position.total}
        </span>
      </div>

      {revealed ? (
        <div ref={revealRef} className="flex scroll-mt-4 flex-col gap-4">
        {/* The reveal's Key info card repeats the whole history, so only one of the two shows. */}
        {!c.keyInfo?.length && history}
        <RevealStage>
          <CaseReveal c={c} films={films} first={first} credits={credits} />
          {reference && (
            <Link
              href={reference.href}
              className="press flex min-h-14 items-center justify-center rounded-card border border-line px-4 text-center font-medium active:bg-raised"
            >
              {reference.system} reference: criteria, pearls, pitfalls
            </Link>
          )}
        </RevealStage>
        </div>
      ) : (
        <CaseSplit before={history} film={<FilmViewer key={c.id} films={films} initialIndex={first} credits={credits} />}>
          <p className="text-sm text-muted">Make your read first: where is it, what class, what next?</p>
          <button
            type="button"
            data-go
            onClick={reveal}
            className="press min-h-14 rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press"
          >
            Show answers and reveal
          </button>
          <Link
            href={`/learn?review=${encodeURIComponent(c.id)}`}
            className="press flex min-h-14 items-center justify-center rounded-card border border-line text-lg font-medium active:bg-raised"
          >
            Quiz me on this case
          </Link>
        </CaseSplit>
      )}

      <nav aria-label="Other cases in this pack" className="mt-2 grid grid-cols-2 gap-2">
        {position.prev ? (
          <Link
            href={studyHref(position.prev)}
            onNavigate={() => goBackTo(studyHref(position.prev!))}
            prefetch
            className="press flex min-h-12 items-center justify-center gap-1 rounded-control border border-line text-sm active:bg-raised"
          >
            <Icon name="chevron-left" className="h-4 w-4" />
            Previous case
          </Link>
        ) : (
          <span />
        )}
        {position.next ? (
          <Link
            href={studyHref(position.next)}
            prefetch
            className="press flex min-h-12 items-center justify-center gap-1 rounded-control border border-line text-sm active:bg-raised"
          >
            Next case
            <Icon name="chevron-right" className="h-4 w-4" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </main>
  );
}
