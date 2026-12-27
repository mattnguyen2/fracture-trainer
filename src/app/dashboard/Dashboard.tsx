"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Bro } from "@/components/Bro";
import { TopBar } from "@/components/Menu";
import { reviewHref, type CaseSummary, type PackSummary, type Summary } from "@/lib/dashboard";
import { ERROR_LABEL } from "@/lib/errors";
import { daysBetween } from "@/lib/dates";
import { Bar, EmptyNote, Flame, pct, SectionTitle, TypeAccuracy } from "@/components/ProgressParts";
import { RiseIn } from "@/components/Motion";
import { Skeleton } from "@/components/Skeleton";
import { useSummary } from "@/components/useSummary";
import { BRO_FIRST_CASE } from "@/lib/mascot";

interface Props {
  cases: CaseSummary[];
  packs: PackSummary[];
}

/** Dashboard (specs/case-flow.md §4). Everything comes from this device's localStorage. */
export function Dashboard({ cases, packs }: Props) {
  const s = useSummary(cases, packs);

  return (
    <main data-wide className="flex flex-col gap-section px-gutter pt-4 lg:pt-8 pb-6">
      <TopBar>
        <Link href="/" className="min-h-11 py-3 text-sm text-muted underline underline-offset-2">
          Home
        </Link>
      </TopBar>
      <h1 className="-mt-4 text-2xl lg:mt-0 font-semibold">Progress</h1>

      {!s ? (
        <div className="grid grid-cols-2 gap-3">
          <p role="status" className="sr-only">
            Loading your progress
          </p>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[90px] rounded-card" />
          ))}
          <Skeleton className="col-span-2 mt-4 h-[134px] rounded-card" />
          <Skeleton className="col-span-2 mt-4 h-[600px] rounded-card" />
        </div>
      ) : s.casesSeen === 0 && s.errors.length === 0 ? (
        <section className="flex flex-col items-start rounded-sheet bg-surface p-5 lg:p-8">
          <Bro reaction={BRO_FIRST_CASE} size={96} />
          <p className="mt-4 text-3xl font-bold">Nothing to measure yet</p>
          <p className="mt-1 text-muted">Finish one case and your streak, accuracy by type and mistakes show up here.</p>
          <Link
            href="/learn"
            data-go
            className="press mt-5 flex min-h-14 w-full items-center justify-center rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press lg:w-64"
          >
            Start today&rsquo;s cases
          </Link>
        </section>
      ) : (
        <RiseIn className="flex flex-col gap-section">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Streak">
              <span className="flex items-center gap-1">
                <Flame lit={s.streak > 0} />
                {s.streak}
                <span className="text-base font-normal text-muted">day{s.streak === 1 ? "" : "s"}</span>
              </span>
            </Stat>
            <Stat label="Due today">{s.dueToday}</Stat>
            <Stat label="Cases seen">
              {s.casesSeen}
              <span className="text-base font-normal text-muted">/{s.totalCases}</span>
            </Stat>
            <Stat label="Accuracy">
              {s.overallAccuracy === null ? <span className="text-muted">–</span> : pct(s.overallAccuracy)}
              {s.totalAttempts > 0 && (
                <span className="block text-xs font-normal text-muted">
                  over {s.totalAttempts} attempt{s.totalAttempts === 1 ? "" : "s"}
                </span>
              )}
            </Stat>
          </div>

          <div className="flex flex-col gap-section lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
          <div className="flex flex-col gap-section">
          <Targeting s={s} />

          <ErrorPatterns s={s} />

          <section>
            <SectionTitle>Accuracy by type</SectionTitle>
            <p className="mt-1 text-sm text-muted">
              A case counts as correct when classify and decide are both right. Percentages show after 5 attempts.
            </p>
            <ul className="mt-3 flex flex-col gap-4">
              {s.byType.map((row) => (
                <TypeAccuracy key={row.fractureType} row={row} />
              ))}
            </ul>
          </section>

          </div>
          <div className="flex flex-col gap-section">
          <FieldAccuracy s={s} />

          <DangerZone s={s} />

          <section>
            <SectionTitle>Pack progress</SectionTitle>
            <ul className="mt-3 flex flex-col gap-4">
              {s.packs.map((p) => (
                <li key={p.id}>
                  <div className="flex justify-between">
                    <span>
                      {p.title} <span className="text-muted">· {p.system}</span>
                    </span>
                    <span className="tabular-nums text-ink">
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

          </div>
          </div>

          <p className="text-sm text-muted">
            Progress is stored on this device only. Your answers and scores are never sent anywhere.
          </p>
        </RiseIn>
      )}
      <Link
        href="/settings"
        className="press flex min-h-14 items-center justify-between rounded-card border border-line px-4 text-ink active:bg-raised"
      >
        <span>
          Settings <span className="block text-sm text-muted">Export or import your progress</span>
        </span>
        <Icon name="chevron-right" className="h-5 w-5 text-muted" />
      </Link>
    </main>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line p-4">
      <p className="text-sm text-muted">{label}</p>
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
        <span className="font-semibold text-ink">{w.label}</span> is your weakest type ({score}
        {w.accuracy === null ? " so far" : ""}).{" "}
        {leading
          ? "New cases in your next set lead with it."
          : s.today.fresh === 0
            ? "No new cases left in the next set, so it is made of reviews and the cases you saw longest ago."
            : `What you missed in ${w.label.toLowerCase()} comes back as reviews, on a different film when there is one.`}
      </>
    );
  }
  return (
    <section className="rounded-card border border-line bg-surface p-4">
      <SectionTitle>Weakness targeting</SectionTitle>
      <p className="mt-2 text-ink">{body}</p>
    </section>
  );
}

/** The kinds of mistake behind wrong answers, weakest first (specs/error-taxonomy.md). */
function ErrorPatterns({ s }: { s: Summary }) {
  return (
    <section>
      <SectionTitle>Error patterns</SectionTitle>
      <p className="mt-1 text-sm text-muted">
        The kinds of mistake behind your wrong answers in Learn and Rounds, ranked by how often you pick one when it is offered. Some cases are
        not sorted this way yet and do not count.
      </p>
      {s.errors.length === 0 ? (
        <EmptyNote>No mistakes to rank yet.</EmptyNote>
      ) : (
        <ol className="mt-3 divide-y divide-line rounded-card border border-line">
          {s.errors.map((e, i) => (
            <li key={e.category} className="flex gap-3 px-4 py-3">
              <span className="tabular-nums text-muted">{i + 1}.</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{ERROR_LABEL[e.category].label}</span>
                <span className="block text-sm text-muted">{ERROR_LABEL[e.category].hint}</span>
              </span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block font-medium">{e.rate === null ? "Too few" : pct(e.rate)}</span>
                <span className="block text-sm text-muted">
                  {e.picked} of {e.seen}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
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
      <p className="mt-1 text-sm text-muted">
        Rural decide attempts (Rural or Mixed setting), counted separately. {f.variants} case{f.variants === 1 ? " has" : "s have"} a
        rural version so far.
      </p>
      {f.attempts === 0 ? (
        <EmptyNote>No rural attempts yet. Choose Rural or Mixed in Settings.</EmptyNote>
      ) : (
        <>
          <p className="mt-3 text-ink">
            {f.accuracy === null ? `${f.correct} of ${f.attempts} correct` : pct(f.accuracy)} overall
            {w && (
              <>
                {" "}
                · weakest: <span className="font-semibold text-ink">{w.label}</span>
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
      <p className="mt-1 text-sm text-muted">
        Cases you classified wrong while fairly sure or certain. The idea comes back soonest, on a different film when there is one. Tap a case to review it now.
      </p>
      {s.dangerZone.length === 0 ? (
        <EmptyNote good>None right now.</EmptyNote>
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-2">
            {s.dangerZone.map((d) => (
              <li key={d.caseId}>
                <Link
                  href={reviewHref([d.caseId])}
                  className="press flex min-h-16 items-center justify-between gap-3 rounded-card border border-danger/50 bg-danger/15 px-4 py-3 active:bg-danger/25"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{d.packTitle}</span>
                    <span className="block text-sm text-ink">{d.teaser}</span>
                    <span className="mt-0.5 block text-xs text-danger">{dueLabel(d.dueDate, s.day)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-danger">Review</span>
                </Link>
              </li>
            ))}
          </ul>
          {s.dangerZone.length > 1 && (
            <Link
              href={reviewHref(s.dangerZone.map((d) => d.caseId))}
              className="press mt-3 flex min-h-14 items-center justify-center rounded-card border border-line text-lg font-medium active:bg-raised"
            >
              Review all {s.dangerZone.length}
            </Link>
          )}
        </>
      )}
    </section>
  );
}
