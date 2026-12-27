"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { Bro } from "@/components/Bro";
import { Icon } from "@/components/Icon";
import { SharedTarget } from "@/components/Motion";
import { Bar } from "@/components/ProgressParts";
import { Skeleton } from "@/components/Skeleton";
import { decideModeOf, type DecideMode } from "@/lib/field";
import { BRO_ALL_PATIENTS } from "@/lib/mascot";
import { readProgress } from "@/lib/storage";
import type { Progress } from "@/lib/types";
import { nextUp, type NextUp } from "@/lib/walkthrough";

export interface WalkthroughCard {
  id: string;
  href: string;
  /** Names the patient, never the diagnosis: it shows before the case. */
  title: string;
  /** Tier where the patient presents. */
  tier: string;
  /** Steps asked under each setting. */
  steps: Record<DecideMode, number>;
}

/** Rough, for planning a sitting. The same for every patient: they have 7 to 9 steps. */
const MINUTES = 10;

const KIND: Record<NextUp["kind"], { label: string; cta: string }> = {
  resume: { label: "Pick up where you left off", cta: "Resume" },
  start: { label: "Next up", cta: "Start" },
  review: { label: "Your weakest, to review", cta: "Review" },
};

/** Walkthrough hub (specs/walkthrough.md): one patient to do next. The full list is a tap away on a phone and beside it on a desktop. */
export function WalkthroughHub({ cards }: { cards: WalkthroughCard[] }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [listOpen, setListOpen] = useState(false);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is browser-only
    setProgress(readProgress());
  }, []);

  const byId = (id: string) => cards.find((c) => c.id === id)!;
  const done = progress?.walkthroughs ?? {};
  const doneCount = cards.filter((c) => done[c.id]).length;
  const next = progress && nextUp(cards.map((c) => c.id), progress, (id, mode) => byId(id).steps[mode]);
  const run = progress?.walkthroughRun;

  return (
    <main data-wide className="flex flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-4">
        <Link href="/" className="min-h-11 self-start py-3 text-sm text-muted underline underline-offset-2 lg:hidden">
          Home
        </Link>
        <SharedTarget path="/walkthrough" className="w-fit">
          <h1 className="text-2xl font-semibold">Walkthrough</h1>
        </SharedTarget>
        {!progress || !next ? (
          <Skeleton className="h-64 rounded-sheet" />
        ) : (
          <section aria-labelledby="next-up" className="flex flex-col rounded-sheet bg-surface p-5 lg:p-8">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <h2 id="next-up" className="font-semibold text-muted">
                {KIND[next.kind].label}
              </h2>
              <span className="shrink-0 tabular-nums text-muted">
                {doneCount} of {cards.length} done
              </span>
            </div>
            {doneCount === cards.length && next.kind === "review" && <Bro reaction={BRO_ALL_PATIENTS} size={72} className="mt-4" />}
            <p className="mt-3 text-3xl font-bold">{byId(next.id).title}</p>
            <p className="mt-2 text-muted">
              {next.kind === "resume" && run
                ? `Step ${run.pos + 1} of ${run.answers.length}`
                : `About ${MINUTES} min · ${byId(next.id).steps[decideModeOf(progress)]} steps`}
            </p>
            <div className="mt-5">
              <Bar value={doneCount / cards.length} label="Patients done" />
            </div>
            <Link
              href={byId(next.id).href}
              prefetch
              data-go
              className="press mt-5 flex min-h-14 items-center justify-center rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press lg:min-w-64 lg:self-start"
            >
              {KIND[next.kind].cta}
            </Link>
          </section>
        )}
        <button
          type="button"
          aria-expanded={listOpen}
          aria-controls="all-patients"
          onClick={() => setListOpen(!listOpen)}
          className="min-h-11 self-center px-3 text-sm text-muted underline underline-offset-2 lg:hidden"
        >
          {listOpen ? "Hide the list" : `All ${cards.length}`}
        </button>
      </div>

      <section id="all-patients" aria-label="All patients" className={`${listOpen ? "" : "max-lg:hidden"} lg:pt-1`}>
        <h2 className="text-sm font-semibold text-muted">All {cards.length} patients</h2>
        <ul className="mt-2 divide-y divide-line">
          {cards.map((c) => {
            const p = done[c.id];
            return (
              <li key={c.id}>
                <Link href={c.href} className="press flex min-h-14 items-center justify-between gap-3 rounded-control py-2 active:bg-raised">
                  <span className="min-w-0">
                    <span className="block font-medium leading-snug">{c.title}</span>
                    <span className="block text-sm text-muted">{c.tier}</span>
                  </span>
                  {run?.id === c.id ? (
                    <span className="shrink-0 text-sm text-ink">Step {run.pos + 1}</span>
                  ) : p ? (
                    <span className={`flex shrink-0 items-center gap-1 text-sm ${p.lastCorrect ? "text-correct" : "text-danger"}`}>
                      <Icon name={p.lastCorrect ? "check" : "x"} className="h-4 w-4 stroke-3" />
                      {p.lastCorrect ? "All right" : "To review"}
                    </span>
                  ) : (
                    <Icon name="chevron-right" className="h-5 w-5 text-muted" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-sm text-muted">Walkthrough results are kept apart from Learn stats.</p>
      </section>
    </main>
  );
}
