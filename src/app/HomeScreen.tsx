"use client";

import Link from "next/link";
import { useRef } from "react";
import { Bro } from "@/components/Bro";
import { APP_NAME } from "@/lib/brand";
import { BRO_IDLE } from "@/lib/mascot";
import { departFrom, useCardEntrance, useSwapIn } from "@/lib/motion";
import type { CaseSummary, PackSummary, Summary } from "@/lib/dashboard";
import { Bar, Flame, SectionTitle, TypeAccuracy } from "@/components/ProgressParts";
import { Skeleton } from "@/components/Skeleton";
import { useSummary } from "@/components/useSummary";

interface Props {
  cases: CaseSummary[];
  packs: PackSummary[];
}

const MODES: { name: string; blurb: string; href?: string }[] = [
  { name: "Walkthrough", blurb: "One patient from first look to outcome, setting by setting", href: "/walkthrough" },
  { name: "Rounds", blurb: "10 cases, quick fire, scored at the end", href: "/rounds" },
  { name: "Browse", blurb: "Classification references and every case", href: "/browse" },
  { name: "Compare", blurb: "Two films, one question", href: "/compare" },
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
    <main ref={mainRef} className="flex flex-1 flex-col gap-7 px-4 pt-6 pb-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-amber-500">{APP_NAME}</p>
          <h1 className="mt-1 text-2xl font-semibold leading-tight">Read the film. Name the pattern. Make the call.</h1>
        </div>
        <Link
          href="/dashboard"
          aria-label={s ? `Streak ${s.streak} days. Open progress` : "Open progress"}
          className="flex min-h-12 min-w-12 shrink-0 items-center gap-1 rounded-2xl border border-zinc-800 px-3 active:bg-zinc-900"
        >
          <Flame lit={!!s && s.streak > 0} />
          <span className="text-lg font-semibold tabular-nums">{s ? s.streak : "\u00a0"}</span>
        </Link>
      </header>

      <Bro reaction={BRO_IDLE} size={84} className="-mb-2" />

      <TodayCard s={s} labelOf={labelOf} />

      {s && s.dangerZone.length > 0 && (
        <Link
          href="/dashboard#danger-zone"
          className="flex min-h-14 items-center justify-between rounded-2xl border border-red-900/70 bg-red-950/40 px-4 active:bg-red-950/70"
        >
          <span>
            <span className="font-semibold text-red-300">{s.dangerZone.length}</span> confident and wrong
          </span>
          <span className="text-sm text-red-300">Review</span>
        </Link>
      )}

      <section>
        <SectionTitle>Modes</SectionTitle>
        <ul ref={modesRef} className="mt-3 grid gap-2">
          {MODES.map((m) => {
            const label = (
              <span className="min-w-0 flex-1">
                <span data-shared-title className="block w-fit font-medium text-zinc-200">{m.name}</span>
                <span className="block text-sm leading-snug">{m.blurb}</span>
              </span>
            );
            return (
              <li key={m.name}>
                {m.href ? (
                  <Link
                    href={m.href}
                    onClick={(e) => departFrom(e.currentTarget, m.href!)}
                    className="press flex min-h-16 items-center gap-3 rounded-2xl border border-zinc-700 px-4 py-3 text-zinc-400 active:bg-zinc-900"
                  >
                    {label}
                    <span aria-hidden className="shrink-0 text-xl text-amber-500">›</span>
                  </Link>
                ) : (
                  <div className="flex min-h-16 items-center gap-3 rounded-2xl border border-zinc-800 px-4 py-3 text-zinc-400">
                    {label}
                    <span className="shrink-0 text-xs uppercase tracking-wider">Coming soon</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <div className="flex items-baseline justify-between">
          <SectionTitle>Accuracy by type</SectionTitle>
          <Link href="/dashboard" className="-my-1 min-h-11 py-3 text-sm text-zinc-300 underline underline-offset-2">
            Progress
          </Link>
        </div>
        <ul data-swap className="mt-2 flex flex-col gap-3">
          {(s?.byType ?? []).map((row) => (
            <TypeAccuracy key={row.fractureType} row={row} compact />
          ))}
        </ul>
        {!s && (
          <div className="mt-2 flex h-40 flex-col justify-between" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-5" />
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle>Packs</SectionTitle>
        <ul className="mt-3 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
          {packs.map((p) => {
            const row = s?.packs.find((x) => x.id === p.id);
            const total = row?.total ?? cases.filter((c) => c.pack === p.id).length;
            return (
              <li key={p.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span>
                    {p.title} <span className="text-zinc-400">· {p.system}</span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums text-zinc-400">
                    {row ? `${row.seen}/${total}` : `${total}`} seen
                  </span>
                </div>
                {row && row.seen > 0 && (
                  <div className="mt-2">
                    <Bar value={row.seen / total} label={`${p.title} cases seen`} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>


      <Link
        href="/settings"
        className="flex min-h-14 items-center justify-between rounded-2xl border border-zinc-800 px-4 text-zinc-300 active:bg-zinc-900"
      >
        <span>
          Settings <span className="block text-sm text-zinc-500">Setting, export or import your progress</span>
        </span>
        <span aria-hidden className="text-xl text-zinc-500">›</span>
      </Link>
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
    <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Today</p>
      <p className="mt-1 text-xl font-semibold" aria-live="polite">
        {s ? <span data-swap className="block">{status}</span> : <Skeleton className="h-7 w-40 bg-zinc-800" />}
      </p>
      <p className="mt-1 min-h-12 text-zinc-300">
        {s ? <span data-swap className="block">{detail}</span> : <Skeleton className="h-5 w-3/4 bg-zinc-800" />}
      </p>
      <Link
        href="/learn"
        onClick={(e) => departFrom(e.currentTarget.closest("section")!, "/learn")}
        className={`press mt-3 flex min-h-14 items-center justify-center rounded-2xl px-6 text-lg font-semibold ${
          t?.done
            ? "border border-zinc-700 text-zinc-100 active:bg-zinc-800"
            : "bg-amber-500 text-zinc-950 active:bg-amber-400"
        }`}
      >
        {cta}
      </Link>
    </section>
  );
}
