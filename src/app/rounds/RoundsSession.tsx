"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnswerOptions } from "@/components/AnswerOptions";
import { CaseSplit } from "@/components/CaseSplit";
import { FilmViewer } from "@/components/FilmViewer";
import { Icon } from "@/components/Icon";
import { Celebration, CountUp, RiseIn, SharedTarget, StepEnter } from "@/components/Motion";
import { RuralSetting, SettingLine } from "@/components/SettingLine";
import { PageSkeleton } from "@/components/Skeleton";
import { teaserOf } from "@/lib/dashboard";
import { recordErrors } from "@/lib/errors";
import { caseMode, decideModeOf, isFieldQuestion, stepLabel, type DecideMode } from "@/lib/field";
import { filmsFor, primaryFilmIndex } from "@/lib/films";
import {
  buildRound,
  initRound,
  LAST_ROUND_KEY,
  parseStoredRound,
  revealHref,
  roundQuestions,
  roundReducer,
  shareText,
  SOFT_LIMIT_SECONDS,
  summarizeRound,
  type RoundRecord,
  type RoundState,
  type Tally,
} from "@/lib/rounds";
import { permutation } from "@/lib/shuffle";
import { readProgress, writeProgress } from "@/lib/storage";
import { usePreloadFilm } from "@/lib/filmPreload";
import type { Case } from "@/lib/types";

interface Props {
  cases: Case[];
}

type View =
  | { kind: "loading" }
  | { kind: "intro"; mode: DecideMode }
  /** order: caseId -> option shuffle per asked question. */
  | { kind: "case"; round: RoundState; order: Record<string, number[][]> }
  /** fresh: just finished, not reopened from a case review, so it may celebrate. */
  | { kind: "summary"; records: RoundRecord[]; fresh: boolean };

/** Brief highlight of the tapped option before moving on, so the tap registers. */
const ADVANCE_MS = 140;

/**
 * Rounds mode (specs/case-flow.md §5). Separate from the Learn scheduler: a round never
 * changes spaced repetition, streak or the daily set (see DECISIONS.md).
 */
export function RoundsSession({ cases }: Props) {
  const byId = new Map(cases.map((c) => [c.id, c]));
  const [view, setView] = useState<View>({ kind: "loading" });

  // ?done=1 comes back from a case review: show the last finished round from this tab. Before the first paint,
  // so a navigation never shows the skeleton or an old round.
  useLayoutEffect(() => {
    const stored = new URLSearchParams(window.location.search).has("done")
      ? parseStoredRound(sessionStorage.getItem(LAST_ROUND_KEY), new Set(byId.keys()))
      : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage and the query string are browser-only
    setView(stored ? { kind: "summary", records: stored, fresh: false } : intro());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per visit
  }, []);

  // The setting is read when a round starts and holds for the whole round.
  const start = () => {
    const mode = decideModeOf(readProgress());
    const ids = buildRound(cases, Math.random);
    const modes = ids.map((id) => caseMode(byId.get(id)!, mode));
    const order: Record<string, number[][]> = {};
    ids.forEach((id, i) => {
      order[id] = roundQuestions(byId.get(id)!, modes[i]).map((q) => permutation(q.options.length, Math.random));
    });
    window.history.replaceState(null, "", "/rounds");
    setView({ kind: "case", round: initRound(ids, modes), order });
  };

  const finish = (records: RoundRecord[]) => {
    // Kinds of mistake only: a round leaves the schedule, streak and accuracy alone.
    writeProgress(records.reduce((p, r) => recordErrors(p, roundQuestions(byId.get(r.caseId)!, r.mode), r.answers), readProgress()));
    try {
      sessionStorage.setItem(LAST_ROUND_KEY, JSON.stringify(records));
    } catch {
      /* private mode: review links just will not come back to this summary */
    }
    window.history.replaceState(null, "", "/rounds?done=1");
    setView({ kind: "summary", records, fresh: true });
    window.scrollTo({ top: 0 });
  };

  const nextId = view.kind === "case" ? view.round.caseIds[view.round.caseIndex + 1] : undefined;
  usePreloadFilm(byId.get(nextId ?? "")?.image.src ?? null);

  if (view.kind === "loading") return <PageSkeleton label="Loading Rounds" blocks={["h-11 w-16", "h-[84px]", "h-[101px]", "h-48", "h-10", "h-14"]} />;
  if (view.kind === "intro") {
    const ids = buildRound(cases, () => 0);
    return <Intro count={ids.length} mode={view.mode} someStandardOnly={cases.some((c) => !c.fieldVariant)} onStart={start} />;
  }
  if (view.kind === "summary") return <Summary records={view.records} fresh={view.fresh} byId={byId} onNewRound={start} />;
  return (
    <CaseScreen
      key={view.round.caseIds[view.round.caseIndex]}
      round={view.round}
      order={view.order}
      byId={byId}
      onQuit={() => setView(intro())}
      onAnswer={(authoredIndex, elapsedSeconds) => {
        const keyFor = (id: string, mode: DecideMode) => roundQuestions(byId.get(id)!, mode).map((q) => q.correctIndex);
        const next = roundReducer(view.round, { authoredIndex, elapsedSeconds }, keyFor);
        if (next.done) finish(next.records);
        else setView({ ...view, round: next });
      }}
    />
  );
}

const intro = (): View => ({ kind: "intro", mode: decideModeOf(readProgress()) });

const CALLS: Record<DecideMode, string> = {
  standard: "Two calls per film: classify, then decide.",
  field: "Two calls per film: classify, then decide in a rural setting.",
  paired: "Three calls per film: classify, decide in a standard clinical setting, then decide in a rural one.",
};

function Intro({ count, mode, someStandardOnly, onStart }: { count: number; mode: DecideMode; someStandardOnly: boolean; onStart: () => void }) {
  return (
    <main className="px-gutter pt-4 lg:pt-8 pb-6">
      <RiseIn className="flex flex-col gap-5">
        <Link href="/" className="min-h-11 self-start py-3 text-sm text-muted underline underline-offset-2 lg:hidden">
          Home
        </Link>
        <div>
          <SharedTarget path="/rounds" className="w-fit text-sm font-semibold text-muted">Rounds</SharedTarget>
          <h1 className="mt-1 text-2xl font-semibold leading-tight">Quick fire, like questions on rounds.</h1>
        </div>
        <SettingLine
          mode={mode}
          note={mode !== "standard" && someStandardOnly ? "A few cases have no rural version yet. They ask the standard clinical question." : undefined}
        />
        <ul className="flex flex-col gap-2 text-ink">
          <li>{count} cases, mixed across fracture types.</li>
          <li>{CALLS[mode]}</li>
          <li>Aim for {SOFT_LIMIT_SECONDS} seconds a case. The clock never locks you out.</li>
          <li>No feedback until the end. Then review any case in full.</li>
        </ul>
        <p className="text-sm text-muted">Rounds is practice only. It does not change your daily set or streak.</p>
        <button
          type="button"
          data-go
          onClick={onStart}
          disabled={count === 0}
          className="press min-h-14 rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press disabled:opacity-40"
        >
          Start Rounds
        </button>
      </RiseIn>
    </main>
  );
}

function CaseScreen({
  round,
  order,
  byId,
  onAnswer,
  onQuit,
}: {
  round: RoundState;
  order: Record<string, number[][]>;
  byId: Map<string, Case>;
  onAnswer: (authoredIndex: number, elapsedSeconds: number) => void;
  onQuit: () => void;
}) {
  const c = byId.get(round.caseIds[round.caseIndex])!;
  const films = filmsFor(c);
  const mode = round.modes[round.caseIndex];
  const step = round.pending.length;
  const q = roundQuestions(c, mode)[step];
  const [chosen, setChosen] = useState<number | null>(null);
  const startedAt = useRef(0);
  /** The short pause after a tap. */
  const beat = useRef<ReturnType<typeof setTimeout>>(undefined);
  const questionRef = useRef<HTMLElement>(null);

  // The case clock starts when the film appears (this component remounts per case).
  useLayoutEffect(() => {
    startedAt.current = performance.now();
    window.scrollTo({ top: 0 });
    // Quit during the pause: the answer must not bring the round back.
    return () => clearTimeout(beat.current);
  }, []);

  // Moving on to a decide question keeps the film; bring the new question into view.
  useLayoutEffect(() => {
    if (step > 0) questionRef.current?.scrollIntoView({ block: "nearest" });
  }, [step]);

  /** tappedAt: the click's event.timeStamp, on the same clock as performance.now(). */
  const tap = (authored: number, tappedAt: number) => {
    if (chosen !== null) return;
    setChosen(authored);
    const seconds = (tappedAt - startedAt.current) / 1000;
    beat.current = setTimeout(() => {
      setChosen(null);
      onAnswer(authored, seconds);
    }, ADVANCE_MS);
  };

  return (
    <main data-wide className="flex flex-col gap-3 px-gutter pt-4 lg:pt-8 pb-6">
      <div className="flex items-center justify-between text-sm text-muted">
        <button type="button" onClick={onQuit} className="min-h-11 py-3 underline underline-offset-2">
          Quit
        </button>
        <span>
          Case {round.caseIndex + 1} of {round.caseIds.length} · {stepLabel(mode, step + 1)}
        </span>
      </div>
      <SoftTimer />
      <StepEnter className="flex flex-col gap-3">
      <CaseSplit
        before={
          <section className="rounded-card bg-surface px-4 py-3">
            <p className="leading-snug">{c.history}</p>
          </section>
        }
        film={<FilmViewer films={films} initialIndex={primaryFilmIndex(c, films)} credits={{}} compact />}
      >
      <section ref={questionRef} className="flex scroll-mt-4 flex-col gap-2">
        {isFieldQuestion(mode, step + 1) && <RuralSetting setting={c.fieldVariant!.setting} />}
        <StepEnter key={step} still={step === 0} className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold leading-snug">{q.prompt}</h2>
          <AnswerOptions options={order[c.id][step].map((id) => ({ id, text: q.options[id] }))} selected={chosen} correct={null} onAnswer={tap} />
        </StepEnter>
      </section>
      </CaseSplit>
      </StepEnter>
    </main>
  );
}

/** Visual only (spec §5): drains over 45 s, then shows time over. Never blocks an answer. */
function SoftTimer() {
  // Its own state: a tick re-renders this line only, not the film and the answers.
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const from = performance.now();
    const t = setInterval(() => setElapsed((performance.now() - from) / 1000), 250);
    return () => clearInterval(t);
  }, []);
  const left = SOFT_LIMIT_SECONDS - elapsed;
  const over = left < 0;
  const frac = Math.max(0, left / SOFT_LIMIT_SECONDS);
  return (
    <div className="flex items-center gap-3" role="timer" aria-label="Soft timer, 45 seconds per case">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
        <div
          className={`h-2 rounded-full transition-transform duration-250 ease-linear motion-reduce:transition-none ${over ? "bg-danger" : left < 10 ? "bg-accent" : "bg-ink"}`}
          style={{ transform: over ? "none" : `translateX(${(frac - 1) * 100}%)` }}
        />
      </div>
      <span className={`w-20 text-right text-sm tabular-nums ${over ? "text-danger" : "text-muted"}`}>
        {over ? `+${Math.floor(-left)}s over` : `${Math.ceil(left)}s`}
      </span>
    </div>
  );
}

function Summary({
  records,
  fresh,
  byId,
  onNewRound,
}: {
  records: RoundRecord[];
  fresh: boolean;
  byId: Map<string, Case>;
  onNewRound: () => void;
}) {
  const s = summarizeRound(records);
  const [origin, setOrigin] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- location is browser-only
    setOrigin(window.location.origin);
  }, []);
  const text = shareText(records, origin ? `${origin}/rounds` : undefined);

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setStatus("Could not share. Select the text above to copy it.");
    }
  };

  return (
    <main className="relative px-gutter pt-4 lg:pt-8 pb-6">
      {fresh && s.casesCorrect * 2 >= s.cases && <Celebration />}
      <RiseIn className="flex flex-col gap-5">
        <div>
          <p className="text-sm font-semibold text-muted">Rounds complete</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            <CountUp value={s.casesCorrect} />
            <span className="text-xl text-muted">/{s.cases} cases right</span>
          </p>
          <p className="mt-1 text-sm text-muted">A case is right when every answer on it is right.</p>
        </div>

        <div className={`grid gap-2 text-center ${s.standard.asked && s.rural.asked ? "grid-cols-2" : "grid-cols-3"}`}>
          <Stat label="Classify" value={score(s.classify)} />
          {s.standard.asked > 0 && <Stat label={s.rural.asked ? "Standard decide" : "Decide"} value={score(s.standard)} />}
          {s.rural.asked > 0 && <Stat label="Rural decide" value={score(s.rural)} />}
          <Stat label="Avg time" value={`${s.avgSeconds}s`} sub={s.overLimit ? `${s.overLimit} over ${SOFT_LIMIT_SECONDS}s` : undefined} />
        </div>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted">Score card</h2>
          <pre className="whitespace-pre-wrap rounded-card border border-line bg-surface p-4 font-sans text-sm leading-relaxed text-ink [overflow-wrap:anywhere]">
            {text}
          </pre>
          <button
            type="button"
            onClick={share}
            className="press min-h-14 rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press"
          >
            Share score
          </button>
          <p aria-live="polite" className="min-h-5 text-center text-sm text-muted">
            {status}
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-muted">Review</h2>
          <ol className="flex flex-col gap-3">
            {records.map((r, i) => (
              <CaseResultCard key={r.caseId} index={i} r={r} c={byId.get(r.caseId)!} />
            ))}
          </ol>
        </section>

        <button
          type="button"
          onClick={onNewRound}
          className="press min-h-14 rounded-card border border-line px-6 text-lg font-medium active:bg-raised"
        >
          New round
        </button>
        <Link
          href="/"
          className="press flex min-h-14 items-center justify-center rounded-card border border-line text-ink active:bg-raised"
        >
          Home
        </Link>
      </RiseIn>
    </main>
  );
}

const score = (t: Tally) => `${t.right}/${t.asked}`;

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-card border border-line px-2 py-3">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-danger">{sub}</p>}
    </div>
  );
}

/** On-screen twin of caseGlyph, whose colored squares are kept for the shared text: all right, some right, none right. */
function CaseMark({ correct }: { correct: boolean[] }) {
  const cls = "inline-block h-5 w-5 align-text-bottom stroke-3";
  if (correct.every(Boolean)) return <Icon name="check" className={`${cls} text-correct`} />;
  if (correct.some(Boolean)) return <Icon name="minus" className={`${cls} text-accent`} />;
  return <Icon name="x" className={`${cls} text-danger`} />;
}

function CaseResultCard({ index, r, c }: { index: number; r: RoundRecord; c: Case }) {
  const questions = roundQuestions(c, r.mode);
  return (
    <li className="rounded-card border border-line p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">
          {index + 1}. {c.classificationSystem} <CaseMark correct={r.correct} />
        </span>
        <span className={`shrink-0 text-sm tabular-nums ${r.seconds > SOFT_LIMIT_SECONDS ? "text-danger" : "text-muted"}`}>
          {r.seconds}s
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">{teaserOf(c.history)}</p>
      <dl className="mt-3 flex flex-col gap-2 text-sm">
        {questions.map((q, k) => {
          const right = r.correct[k];
          return (
            <div key={k}>
              <dt className="text-sm text-muted">{stepLabel(r.mode, k + 1)}</dt>
              <dd className="mt-0.5 flex gap-2">
                <Icon name={right ? "check" : "x"} className={`mt-0.5 h-4 w-4 stroke-3 ${right ? "text-correct" : "text-danger"}`} />
                <span>
                  <span className={right ? "" : "text-muted line-through"}>{q.options[r.answers[k]]}</span>
                  <span className="sr-only">{right ? " (correct)" : " (your answer, incorrect)"}</span>
                  {!right && <span className="block text-ink">{q.options[q.correctIndex]}</span>}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <details className="mt-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted">Why</summary>
        <div className="mt-2 flex flex-col gap-2 text-sm text-ink">
          {questions.map((q, k) => (
            <p key={k}>
              <span className="block text-sm text-muted">{stepLabel(r.mode, k + 1)}</span>
              {q.explanation}
            </p>
          ))}
        </div>
      </details>
      <Link
        href={revealHref(r)}
        className="press mt-3 flex min-h-11 items-center justify-center rounded-control border border-line text-sm font-medium active:bg-raised"
      >
        Review case: film, science card, pearl
      </Link>
    </li>
  );
}
