"use client";

import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/Menu";
import { APP_NAME } from "@/lib/brand";
import { departFrom, useCardEntrance, useSwapIn } from "@/lib/motion";
import type { CaseSummary, PackSummary, Summary } from "@/lib/dashboard";
import { BRO_DONE_TODAY, BRO_IDLE, BRO_REST_DAY } from "@/lib/mascot";
import { MODES, streakPill } from "@/lib/nav";
import { Bro } from "@/components/Bro";
import { Flame, pct, SectionTitle, TypeAccuracy } from "@/components/ProgressParts";
import { Skeleton } from "@/components/Skeleton";
import { useSummary } from "@/components/useSummary";

interface Props {
  cases: CaseSummary[];
  packs: PackSummary[];
}

/** Home screen (specs/case-flow.md §6). Static shell; progress fills in after mount. */
export function HomeScreen({ cases, packs }: Props) {
  const s = useSummary(cases, packs);
  const modesRef = useRef<HTMLUListElement>(null);
  useCardEntrance(modesRef);
  const mainRef = useRef<HTMLElement>(null);
  useSwapIn(mainRef, s !== null);
  const labelOf = (type: string) => s?.byType.find((r) => r.fractureType === type)?.label ?? type;

  return (
    <main ref={mainRef} data-wide className="flex flex-1 flex-col gap-4 px-gutter pt-4 pb-4 lg:grid lg:flex-none lg:grid-cols-3 lg:gap-6 lg:pt-8 lg:pb-8">
      <h1 className="sr-only max-lg:hidden">{APP_NAME}</h1>
      <header className="lg:hidden">
        <TopBar>
          <h1 className="whitespace-nowrap text-xl font-bold text-ink">{APP_NAME}</h1>
        </TopBar>
      </header>

      <TodayCard s={s} labelOf={labelOf} />
      <StreakCard s={s} />
      <AccuracyCard s={s} />

      <section className="lg:col-span-3">
        <SectionTitle>Modes</SectionTitle>
        <ul ref={modesRef} className="mt-2 grid grid-cols-2 gap-2 lg:mt-3 lg:grid-cols-5 lg:gap-3">
          {MODES.map((m) => (
              <li key={m.name} className="last:odd:col-span-2 lg:last:odd:col-span-1">
                <Link
                  href={m.href}
                  onClick={(e) => departFrom(e.currentTarget, m.href)}
                  className="press block h-full rounded-card border border-line px-3 py-2.5 text-muted active:bg-raised lg:p-4"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span data-shared-title className="block w-fit font-medium text-ink">{m.name}</span>
                    <Icon name="chevron-right" className="h-5 w-5 text-muted" />
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug">{m.blurb}</span>
                </Link>
              </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function TodayCard({ s, labelOf }: { s: Summary | null; labelOf: (type: string) => string }) {
  const t = s?.today;
  let status = "";
  let detail = "";
  const mood = t && (t.done ? BRO_DONE_TODAY : t.caseIds.length === 0 ? BRO_REST_DAY : null);
  let cta = "Start Today\u2019s Cases";
  if (s && t) {
    if (t.done) {
      status = "Today\u2019s set is done";
      cta = t.caseIds.length > 0 ? `Practice ${t.caseIds.length} more` : "See today\u2019s set";
    } else if (t.caseIds.length === 0) {
      status = "Nothing due today";
      detail = "You have done every case today. Try Rounds, or come back after midnight Eastern.";
    } else {
      status = `${t.caseIds.length} case${t.caseIds.length === 1 ? "" : "s"} ready`;
      const parts = [];
      if (t.reviews) parts.push(`${t.reviews} review${t.reviews === 1 ? "" : "s"}`);
      if (t.fresh) parts.push(`${t.fresh} new`);
      if (t.topUp) parts.push(`${t.topUp} seen longest ago`);
      detail = parts.join(", ");
      if (t.leadType && s.weakest?.fractureType === t.leadType) {
        detail += `. New cases lead with ${labelOf(t.leadType).toLowerCase()}, your weakest type.`;
      } else if (t.fresh && s.totalAttempts === 0) {
        detail += ", one from each fracture type.";
      } else {
        detail += ".";
      }
    }
  }
  return (
    <section className="relative flex flex-col rounded-sheet bg-surface p-5 lg:col-span-2 lg:row-span-2 lg:p-8">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-sm font-semibold text-muted">Today</h2>
        <StreakPill s={s} />
      </div>
      <p className="mt-2 text-3xl font-bold" aria-live="polite">
        {s ? <span data-swap className="block">{status}</span> : <Skeleton className="h-9 w-48 bg-raised" />}
      </p>
      {!t?.done && (
        <p className="mt-1 min-h-12 text-muted lg:max-w-md lg:text-lg">
          {s ? <span data-swap className="block">{detail}</span> : <Skeleton className="h-5 w-3/4 bg-raised" />}
        </p>
      )}
      {mood ? (
        <Bro reaction={mood} size={52} className="mt-2" />
      ) : (
        <Bro reaction={BRO_IDLE} size={150} className="max-lg:hidden lg:absolute lg:right-10 lg:bottom-8" />
      )}
      <Link
        href="/learn"
        data-go
        onClick={(e) => departFrom(e.currentTarget.closest("section")!, "/learn")}
        className={`press mt-3 flex min-h-14 items-center justify-center rounded-card px-6 text-lg font-semibold lg:mt-8 lg:min-w-64 lg:self-start ${
          t?.done
            ? "border border-line text-ink active:bg-raised"
            : "bg-primary text-on-primary active:bg-primary-press"
        }`}
      >
        {cta}
      </Link>
    </section>
  );
}

/** The one streak element on home on a phone. 36px tall to look at, 44px to tap. */
function StreakPill({ s }: { s: Summary | null }) {
  if (!s) return <Skeleton className="h-9 w-36 rounded-full bg-raised lg:hidden" />;
  const { label, cue } = streakPill(s.streak, s.today.done);
  return (
    <Link
      href="/dashboard"
      data-swap
      className="press relative flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-raised pr-3 pl-2 after:absolute after:-inset-1 active:bg-line lg:hidden"
    >
      <Flame lit={s.streak > 0} />
      <span className="font-bold tabular-nums text-ink">{label}</span>
      {cue && <span className="text-xs text-muted">{cue}</span>}
      <span className="sr-only">Open progress</span>
    </Link>
  );
}

const SIDE_CARD = "hidden rounded-sheet border border-line p-6 lg:block";

/** Desktop only: a phone has the pill. */
function StreakCard({ s }: { s: Summary | null }) {
  return (
    <section aria-label="Streak" className={SIDE_CARD}>
      <SectionTitle>Streak</SectionTitle>
      {s ? (
        <p data-swap className="mt-2 flex items-center gap-2 text-3xl font-bold tabular-nums">
          <Flame lit={s.streak > 0} />
          {s.streak} <span className="text-base font-normal text-muted">day{s.streak === 1 ? "" : "s"}</span>
        </p>
      ) : (
        <Skeleton className="mt-2 h-9 w-24 bg-raised" />
      )}
      <p className="mt-1 text-sm text-muted">{s && (s.streak === 0 ? "Finish today\u2019s set to start one." : s.today.done ? "Safe for today." : "Finish today\u2019s set by midnight Eastern to keep it.")}</p>
    </section>
  );
}

/** Desktop only: overall accuracy and the three weakest types. A phone has all of it on Progress. */
function AccuracyCard({ s }: { s: Summary | null }) {
  const weakest = (s?.byType ?? []).filter((r) => r.attempts > 0).sort((a, b) => a.correct / a.attempts - b.correct / b.attempts).slice(0, 3);
  return (
    <section aria-label="Accuracy" className={SIDE_CARD}>
      <SectionTitle>Accuracy</SectionTitle>
      {!s ? (
        <Skeleton className="mt-2 h-9 w-24 bg-raised" />
      ) : s.overallAccuracy === null ? (
        <p className="mt-2 text-muted">Shows up after your first case.</p>
      ) : (
        <>
          <p data-swap className="mt-2 text-3xl font-bold tabular-nums">
            {pct(s.overallAccuracy)} <span className="text-base font-normal text-muted">over {s.totalAttempts} attempt{s.totalAttempts === 1 ? "" : "s"}</span>
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {weakest.map((row) => (
              <TypeAccuracy key={row.fractureType} row={row} compact />
            ))}
          </ul>
        </>
      )}
      <Link href="/dashboard" className="mt-2 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-2">
        All progress
      </Link>
    </section>
  );
}
