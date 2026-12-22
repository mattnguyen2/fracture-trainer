"use client";

import Link from "next/link";
import { reviewHref, type CaseSummary, type PackSummary, type Summary } from "@/lib/dashboard";
import { daysBetween } from "@/lib/dates";
import { Bar, Flame, pct, SectionTitle, TypeAccuracy } from "@/components/ProgressParts";
import { RiseIn } from "@/components/Motion";
import { Skeleton } from "@/components/Skeleton";
import { useSummary } from "@/components/useSummary";

interface Props {
  cases: CaseSummary[];
  packs: PackSummary[];
}

/** Dashboard (specs/case-flow.md §4). Everything comes from this device's localStorage. */
export function Dashboard({ cases, packs }: Props) {
  const s = useSummary(cases, packs);

  return (
    <main className="flex flex-col gap-7 px-4 pt-4 pb-6">
      <Link href="/" className="min-h-11 self-start py-3 text-sm text-zinc-300 underline underline-offset-2">
        Home
      </Link>
      <h1 className="-mt-4 text-2xl font-semibold">Progress</h1>

      {!s ? (
        <div className="grid grid-cols-2 gap-3">
          <p role="status" className="sr-only">
            Loading your progress
          </p>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[90px] rounded-2xl" />
          ))}
          <Skeleton className="col-span-2 mt-4 h-[134px] rounded-2xl" />
          <Skeleton className="col-span-2 mt-4 h-[600px] rounded-2xl" />
        </div>
      ) : (
        <RiseIn className="flex flex-col gap-7">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Streak">
              <span className="flex items-center gap-1">
                <Flame lit={s.streak > 0} />
                {s.streak}
                <span className="text-base font-normal text-zinc-400">day{s.streak === 1 ? "" : "s"}</span>
              </span>
            </Stat>
            <Stat label="Due today">{s.dueToday}</Stat>
            <Stat label="Cases seen">
              {s.casesSeen}
              <span className="text-base font-normal text-zinc-400">/{s.totalCases}</span>
            </Stat>
            <Stat label="Accuracy">
              {s.overallAccuracy === null ? <span className="text-zinc-500">–</span> : pct(s.overallAccuracy)}
              {s.totalAttempts > 0 && (
                <span className="block text-xs font-normal text-zinc-400">
                  over {s.totalAttempts} attempt{s.totalAttempts === 1 ? "" : "s"}
                </span>
              )}
            </Stat>
          </div>

          <Targeting s={s} />

          <section>
            <SectionTitle>Accuracy by type</SectionTitle>
            <p className="mt-1 text-sm text-zinc-400">
              A case counts as correct when classify and decide are both right. Percentages show after 5 attempts.
            </p>
            <ul className="mt-3 flex flex-col gap-4">
              {s.byType.map((row) => (
                <TypeAccuracy key={row.fractureType} row={row} />
              ))}
            </ul>
          </section>

          <FieldAccuracy s={s} />

          <DangerZone s={s} />

          <section>
            <SectionTitle>Pack progress</SectionTitle>
            <ul className="mt-3 flex flex-col gap-4">
              {s.packs.map((p) => (
                <li key={p.id}>
                  <div className="flex justify-between">
                    <span>
                      {p.title} <span className="text-zinc-400">· {p.system}</span>
                    </span>
                    <span className="tabular-nums text-zinc-300">
                      {p.seen}/{p.total}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Bar value={p.total ? p.seen / p.total : 0} label={`${p.title} cases seen`} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <p className="text-sm text-zinc-400">
            Progress is stored on this device only. Your answers and scores are never sent anywhere.
          </p>
        </RiseIn>
      )}
      <Link
        href="/settings"
        className="flex min-h-14 items-center justify-between rounded-2xl border border-zinc-800 px-4 text-zinc-300 active:bg-zinc-900"
      >
        <span>
          Settings <span className="block text-sm text-zinc-500">Export or import your progress</span>
        </span>
        <span aria-hidden className="text-xl text-zinc-500">›</span>
      </Link>
    </main>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-800 p-4">
      <p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p>
      <div className="mt-1 text-3xl font-semibold tabular-nums">{children}</div>
    </div>
  );
}

/** Weakness targeting: which type the daily set is leaning on, and why. */
function Targeting({ s }: { s: Summary }) {
  const w = s.weakest;
  let body: React.ReactNode;
  if (!w) {
    body = "New cases rotate through every fracture type. After your first attempts, the daily set leads with your weakest type.";
  } else {
    const score = w.accuracy !== null ? pct(w.accuracy) : `${w.correct} of ${w.attempts} correct`;
    const leading = s.today.leadType === w.fractureType;
    body = (
      <>
        <span className="font-semibold text-zinc-100">{w.label}</span> is your weakest type ({score}
        {w.accuracy === null ? " so far" : ""}).{" "}
        {leading
          ? "New cases in your next set lead with it."
          : s.today.fresh === 0
            ? "No new cases left in the next set, so reviews drive practice."
            : `Every ${w.label.toLowerCase()} case has been seen; missed ones come back as reviews.`}
      </>
    );
  }
  return (
    <section className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4">
      <SectionTitle>Weakness targeting</SectionTitle>
      <p className="mt-2 text-zinc-300">{body}</p>
    </section>
  );
}

/** Field Setting accuracy (specs/underserved-field-setting.md), tracked apart from the numbers above. */
function FieldAccuracy({ s }: { s: Summary }) {
  const f = s.field;
  if (f.variants === 0) return null;
  const w = f.weakest;
  return (
    <section>
      <SectionTitle>Rural setting accuracy</SectionTitle>
      <p className="mt-1 text-sm text-zinc-400">
        Rural decide attempts (Rural or Mixed setting), counted separately. {f.variants} case{f.variants === 1 ? " has" : "s have"} a
        rural version so far.
      </p>
      {f.attempts === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-zinc-700 p-4 text-zinc-400">
          No rural attempts yet. Choose Rural or Mixed in Settings.
        </p>
      ) : (
        <>
          <p className="mt-3 text-zinc-300">
            {f.accuracy === null ? `${f.correct} of ${f.attempts} correct` : pct(f.accuracy)} overall
            {w && (
              <>
                {" "}
                · weakest: <span className="font-semibold text-zinc-100">{w.label}</span>
              </>
            )}
          </p>
          <ul className="mt-3 flex flex-col gap-4">
            {f.byType.map((row) => (
              <TypeAccuracy key={row.fractureType} row={row} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function dueLabel(due: string, today: string): string {
  const d = daysBetween(today, due);
  if (d <= 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  return `Due in ${d} days`;
}

/** Confident-and-wrong cases (spec §4 "danger zone"), each one tap from a review. */
function DangerZone({ s }: { s: Summary }) {
  return (
    <section id="danger-zone" className="scroll-mt-4">
      <SectionTitle>Confident and wrong</SectionTitle>
      <p className="mt-1 text-sm text-zinc-400">
        Cases you missed while fairly sure or certain. These come back soonest. Tap one to review it now.
      </p>
      {s.dangerZone.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-zinc-700 p-4 text-zinc-400">
          None right now.
        </p>
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-2">
            {s.dangerZone.map((d) => (
              <li key={d.caseId}>
                <Link
                  href={reviewHref([d.caseId])}
                  className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-red-900/70 bg-red-950/30 px-4 py-3 active:bg-red-950/60"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{d.packTitle}</span>
                    <span className="block text-sm text-zinc-300">{d.teaser}</span>
                    <span className="mt-0.5 block text-xs text-red-300">{dueLabel(d.dueDate, s.day)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-red-300">Review</span>
                </Link>
              </li>
            ))}
          </ul>
          {s.dangerZone.length > 1 && (
            <Link
              href={reviewHref(s.dangerZone.map((d) => d.caseId))}
              className="mt-3 flex min-h-14 items-center justify-center rounded-2xl border border-zinc-700 text-lg font-medium active:bg-zinc-900"
            >
              Review all {s.dangerZone.length}
            </Link>
          )}
        </>
      )}
    </section>
  );
}
