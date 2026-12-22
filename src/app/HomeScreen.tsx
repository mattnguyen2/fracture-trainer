"use client";

import Link from "next/link";
import { useRef } from "react";
import { TopBar } from "@/components/Menu";
import { APP_NAME } from "@/lib/brand";
import { departFrom, useCardEntrance, useSwapIn } from "@/lib/motion";
import type { CaseSummary, PackSummary, Summary } from "@/lib/dashboard";
import { streakPill } from "@/lib/nav";
import { Flame, SectionTitle } from "@/components/ProgressParts";
import { Skeleton } from "@/components/Skeleton";
import { useSummary } from "@/components/useSummary";

interface Props {
  cases: CaseSummary[];
  packs: PackSummary[];
}

const MODES: { name: string; blurb: string; href: string; edge: string; tint: string }[] = [
  { name: "Walkthrough", blurb: "One patient from first look to outcome, setting by setting", href: "/walkthrough", edge: "border-l-primary", tint: "text-primary" },
  { name: "Rounds", blurb: "10 cases, quick fire, scored at the end", href: "/rounds", edge: "border-l-accent", tint: "text-accent" },
  { name: "Browse", blurb: "Classification references and every case", href: "/browse", edge: "border-l-sky", tint: "text-sky" },
  { name: "Compare", blurb: "Two films, one question", href: "/compare", edge: "border-l-violet", tint: "text-violet" },
  { name: "3D Identifier", blurb: "Turn the ankle and foot, and name every bone", href: "/anatomy", edge: "border-l-gold", tint: "text-gold" },
];

/** Home screen (specs/case-flow.md §6). Static shell; progress fills in after mount. */
export function HomeScreen({ cases, packs }: Props) {
  const s = useSummary(cases, packs);
  const modesRef = useRef<HTMLUListElement>(null);
  useCardEntrance(modesRef);
  const mainRef = useRef<HTMLElement>(null);
  useSwapIn(mainRef, s !== null);
  const labelOf = (type: string) => s?.byType.find((r) => r.fractureType === type)?.label ?? type;

  return (
    <main ref={mainRef} className="flex flex-1 flex-col gap-5 px-4 pt-2 pb-4">
      <header>
        <TopBar>
          <h1 className="whitespace-nowrap text-[1.3125rem] font-bold uppercase leading-none tracking-widest text-primary">{APP_NAME}</h1>
        </TopBar>
      </header>

      <TodayCard s={s} labelOf={labelOf} />

      <section>
        <SectionTitle>Modes</SectionTitle>
        <ul ref={modesRef} className="mt-2 grid grid-cols-2 gap-2">
          {MODES.map((m) => (
              <li key={m.name} className="last:odd:col-span-2">
                <Link
                  href={m.href}
                  onClick={(e) => departFrom(e.currentTarget, m.href)}
                  className={`press block h-full rounded-2xl border border-l-4 border-line bg-surface px-3 py-2.5 text-muted active:bg-raised ${m.edge}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span data-shared-title className="block w-fit font-medium text-ink">{m.name}</span>
                    <span aria-hidden className={`shrink-0 text-xl leading-none ${m.tint}`}>›</span>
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
  let cta = "Start Today\u2019s Cases";
  if (s && t) {
    if (t.done) {
      status = "Today\u2019s set is done";
      detail = t.caseIds.length > 0 ? `Come back tomorrow, or practice ${t.caseIds.length} more now.` : "Come back tomorrow.";
      cta = t.caseIds.length > 0 ? "Practice more" : "See today\u2019s set";
    } else if (t.caseIds.length === 0) {
      status = "Nothing due today";
      detail = "Every case is scheduled for later. Come back tomorrow.";
    } else {
      status = `${t.caseIds.length} case${t.caseIds.length === 1 ? "" : "s"} ready`;
      const parts = [];
      if (t.reviews) parts.push(`${t.reviews} review${t.reviews === 1 ? "" : "s"}`);
      if (t.fresh) parts.push(`${t.fresh} new`);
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
    <section className="rounded-3xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">Today</p>
        <StreakPill s={s} />
      </div>
      <p className="mt-1 text-xl font-semibold" aria-live="polite">
        {s ? <span data-swap className="block">{status}</span> : <Skeleton className="h-7 w-40 bg-raised" />}
      </p>
      <p className="mt-1 min-h-12 text-ink">
        {s ? <span data-swap className="block">{detail}</span> : <Skeleton className="h-5 w-3/4 bg-raised" />}
      </p>
      <Link
        href="/learn"
        onClick={(e) => departFrom(e.currentTarget.closest("section")!, "/learn")}
        className={`press mt-3 flex min-h-14 items-center justify-center rounded-2xl px-6 text-lg font-semibold ${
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

/** The one streak element on home. 36px tall to look at, 44px to tap. */
function StreakPill({ s }: { s: Summary | null }) {
  if (!s) return <Skeleton className="h-9 w-36 rounded-full bg-raised" />;
  const { label, cue } = streakPill(s.streak, s.today.done);
  return (
    <Link
      href="/dashboard"
      data-swap
      className="press relative flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-raised pr-3 pl-2 after:absolute after:-inset-1 active:bg-line"
    >
      <Flame lit={s.streak > 0} />
      <span className="font-bold tabular-nums text-ink">{label}</span>
      {cue && <span className="text-xs text-muted">{cue}</span>}
      <span className="sr-only">Open progress</span>
    </Link>
  );
}
