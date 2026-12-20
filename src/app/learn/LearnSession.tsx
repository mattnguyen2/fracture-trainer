"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FilmViewer } from "@/components/FilmViewer";
import { localDay } from "@/lib/dates";
import { parseReviewIds } from "@/lib/dashboard";
import { filmsFor, primaryFilmIndex, type Film } from "@/lib/films";
import { flowReducer, initFlow, type FlowAction, type FlowState } from "@/lib/learnFlow";
import { buildDailySet, currentStreak, recordAttempt, updateStreak } from "@/lib/scheduler";
import { MAX_CASE_POINTS, scoreCase } from "@/lib/scoring";
import { permutation } from "@/lib/shuffle";
import { parseRevealRequest, type RevealRequest } from "@/lib/rounds";
import { readProgress, writeProgress } from "@/lib/storage";
import type { Case, Confidence, Progress, ScienceCard } from "@/lib/types";

interface Props {
  cases: Case[];
  credits: Record<string, string>;
}

interface Session {
  today: string;
  progress: Progress;
  flow: FlowState;
  /** caseId -> per-question display order (indexes into authored options). */
  order: Record<string, number[][]>;
  /** Today's set was already completed earlier today; `extra` is an optional practice set. */
  doneToday: boolean;
  extra: string[];
  /** One-tap review from the dashboard (?review=ids): not the daily set, so no streak credit. */
  review: boolean;
}

function shuffles(ids: string[], byId: Map<string, Case>): Session["order"] {
  const order: Session["order"] = {};
  for (const id of ids) order[id] = byId.get(id)!.questions.map((q) => permutation(q.options.length, Math.random));
  return order;
}

const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: "guessed", label: "Guessed" },
  { value: "fairly-sure", label: "Fairly sure" },
  { value: "certain", label: "Certain" },
];

const SCIENCE_ROWS: { key: keyof ScienceCard; label: string }[] = [
  { key: "mechanism", label: "Mechanism" },
  { key: "stability", label: "Stability" },
  { key: "bloodSupply", label: "Blood supply" },
  { key: "healing", label: "Healing" },
  { key: "missRisk", label: "Miss risk" },
];

const STEP_LABEL = ["Locate", "Classify", "Decide"];

export function LearnSession({ cases, credits }: Props) {
  const byId = new Map(cases.map((c) => [c.id, c]));
  const [session, setSession] = useState<Session | null>(null);
  const [pendingConfidence, setPendingConfidence] = useState<Confidence | null>(null);
  /** ?reveal=<id>&a=..: review one case's reveal (from the Rounds summary). Records nothing. */
  const [revealOnly, setRevealOnly] = useState<RevealRequest | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Today, stored progress and option shuffles are browser-only values: read them after mount.
  useEffect(() => {
    const today = localDay(new Date());
    const progress = readProgress();
    const revealReq = parseRevealRequest(window.location.search, new Set(byId.keys()));
    // Always set (null included): with cacheComponents a hidden route keeps its state and
    // re-runs this effect when shown again, possibly under a different query string.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage, the query string, the local date and Math.random exist only in the browser; reading them after hydration avoids a server/client mismatch
    setRevealOnly(revealReq);
    if (revealReq) return;
    const reviewIds = parseReviewIds(window.location.search, new Set(byId.keys()));
    const review = reviewIds.length > 0;
    const ids = review ? reviewIds : buildDailySet(cases, progress, today);
    // A daily set is one set: once it is completed today, offer more practice instead of starting another.
    const doneToday = !review && progress.streak.lastDay === today;
    setSession({
      today,
      progress,
      flow: initFlow(doneToday ? [] : ids),
      order: shuffles(ids, byId),
      doneToday,
      extra: doneToday ? ids : [],
      review,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build the set once per visit
  }, []);

  const phaseKey = session ? `${session.flow.caseIndex}-${session.flow.phase}-${session.flow.qIndex}` : "";
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [phaseKey]);

  if (revealOnly) {
    const rc = byId.get(revealOnly.caseId)!;
    const rFilms = filmsFor(rc);
    return (
      <main className="flex flex-col gap-4 px-4 pt-4 pb-6">
        <div className="flex items-center justify-between text-sm text-zinc-400">
          <Link href="/rounds?done=1" className="min-h-11 py-3 underline underline-offset-2">
            Back to Rounds summary
          </Link>
          <span>Case review</span>
        </div>
        <Reveal
          c={rc}
          answers={revealOnly.answers}
          films={rFilms}
          first={primaryFilmIndex(rc, rFilms)}
          credits={credits}
          continueHref="/rounds?done=1"
          continueLabel="Back to Rounds summary"
        />
      </main>
    );
  }

  if (!session) {
    return <p className="px-4 pt-10 text-zinc-400">Loading today&apos;s cases…</p>;
  }

  const { flow } = session;
  const keyFor = (id: string) => byId.get(id)!.questions.map((q) => q.correctIndex) as [number, number, number];

  const dispatch = (action: FlowAction) =>
    setSession((s) => (s ? { ...s, flow: flowReducer(s.flow, action, keyFor) } : s));

  const chooseConfidence = (confidence: Confidence) => {
    if (pendingConfidence) return;
    setPendingConfidence(confidence);
    // Persist now, then auto-advance after a beat so the tap registers visually.
    const nextFlow = flowReducer(flow, { type: "confidence", confidence }, keyFor);
    const rec = nextFlow.records[nextFlow.records.length - 1];
    let progress = recordAttempt(session.progress, rec.caseId, { correct: rec.correct, confidence }, session.today);
    if (nextFlow.phase === "summary" && !session.review) progress = { ...progress, streak: updateStreak(progress.streak, session.today) };
    writeProgress(progress);
    setSession({ ...session, progress });
    setTimeout(() => {
      setSession((s) => (s ? { ...s, flow: nextFlow } : s));
      setPendingConfidence(null);
    }, 350);
  };

  if (flow.phase === "summary") {
    return (
      <div ref={topRef} className="scroll-mt-4">
        <Summary
          session={session}
          byId={byId}
          onPracticeMore={() => setSession({ ...session, flow: initFlow(session.extra), doneToday: false, extra: [] })}
        />
      </div>
    );
  }

  const c = byId.get(flow.caseIds[flow.caseIndex])!;
  const total = flow.caseIds.length;
  const films = filmsFor(c);
  const first = primaryFilmIndex(c, films);

  return (
    <main ref={topRef} className="flex flex-col gap-4 px-4 pt-4 pb-6 scroll-mt-0">
      <div className="flex items-center justify-between text-sm text-zinc-400">
        <Link href="/" className="min-h-11 py-3 underline underline-offset-2">
          Home
        </Link>
        <span>
          Case {flow.caseIndex + 1} of {total}
          {flow.phase === "question" && ` · ${STEP_LABEL[flow.qIndex]}`}
        </span>
      </div>

      {flow.phase === "film" && (
        <>
          <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <p className="text-xs uppercase tracking-wider text-zinc-500">History</p>
            <p className="mt-1 text-lg leading-snug">{c.history}</p>
          </section>
          <FilmViewer key={c.id} films={films} initialIndex={first} credits={credits} />
          <PrimaryButton onClick={() => dispatch({ type: "begin" })}>Begin questions</PrimaryButton>
        </>
      )}

      {flow.phase === "question" && (
        <QuestionStep
          key={`${c.id}-${flow.qIndex}`}
          c={c}
          qIndex={flow.qIndex}
          selected={flow.answers[flow.qIndex]}
          order={session.order[c.id][flow.qIndex]}
          films={films}
          first={first}
          credits={credits}
          onAnswer={(i) => dispatch({ type: "answer", authoredIndex: i })}
          onContinue={() => dispatch({ type: "continue" })}
        />
      )}

      {flow.phase === "reveal" && (
        <Reveal c={c} answers={flow.answers as number[]} films={films} first={first} credits={credits} onContinue={() => dispatch({ type: "continue" })} />
      )}

      {flow.phase === "confidence" && (
        <section className="flex flex-col gap-3 pt-6">
          <h2 className="text-2xl font-semibold">How sure were you overall?</h2>
          <p className="text-zinc-400">Be honest. Confident and wrong comes back tomorrow.</p>
          <div className="mt-2 flex flex-col gap-3">
            {CONFIDENCE.map((o) => (
              <button
                key={o.value}
                type="button"
                disabled={pendingConfidence !== null}
                onClick={() => chooseConfidence(o.value)}
                className={`min-h-16 rounded-2xl border px-4 text-lg font-medium transition-colors ${
                  pendingConfidence === o.value
                    ? "border-amber-500 bg-amber-500 text-zinc-950"
                    : "border-zinc-700 bg-zinc-900 active:bg-zinc-800"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function PrimaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-14 rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400"
    >
      {children}
    </button>
  );
}

function QuestionStep(props: {
  c: Case;
  qIndex: number;
  selected: number | null;
  order: number[];
  films: Film[];
  first: number;
  credits: Record<string, string>;
  onAnswer: (authoredIndex: number) => void;
  onContinue: () => void;
}) {
  const { c, qIndex, selected, order, films, first, credits, onAnswer, onContinue } = props;
  const q = c.questions[qIndex];
  const answered = selected !== null;
  const right = selected === q.correctIndex;

  return (
    <>
      <FilmViewer key={c.id} films={films} initialIndex={first} credits={credits} compact />
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold leading-snug">{q.prompt}</h2>
        <div className="flex flex-col gap-2" role="group" aria-label="Answer options">
          {order.map((authored) => {
            const isCorrect = authored === q.correctIndex;
            const isChosen = authored === selected;
            let style = "border-zinc-700 bg-zinc-900 active:bg-zinc-800";
            if (answered && isCorrect) style = "border-emerald-500 bg-emerald-950 text-emerald-100";
            else if (answered && isChosen) style = "border-rose-500 bg-rose-950 text-rose-100";
            else if (answered) style = "border-zinc-800 bg-zinc-900 text-zinc-500";
            return (
              <button
                key={authored}
                type="button"
                disabled={answered}
                aria-pressed={isChosen}
                onClick={() => onAnswer(authored)}
                className={`min-h-14 rounded-xl border px-4 py-3 text-left text-base leading-snug ${style}`}
              >
                {q.options[authored]}
                {answered && isCorrect && <span className="sr-only"> (correct answer)</span>}
                {answered && isChosen && !isCorrect && <span className="sr-only"> (your answer, incorrect)</span>}
              </button>
            );
          })}
        </div>
        {answered && (
          <div aria-live="polite" className="flex flex-col gap-3">
            <p className={`font-semibold ${right ? "text-emerald-400" : "text-rose-400"}`}>
              {right ? "Correct." : "Not quite."}
            </p>
            <p className="text-zinc-300">{q.explanation}</p>
            <PrimaryButton onClick={onContinue}>{qIndex < 2 ? "Continue" : "See the reveal"}</PrimaryButton>
          </div>
        )}
      </section>
    </>
  );
}

function Reveal({
  c,
  answers,
  films,
  first,
  credits,
  onContinue,
  continueHref,
  continueLabel = "Continue",
}: {
  c: Case;
  /** Authored-order answer per question; null = not asked (locate in Rounds). */
  answers: (number | null)[];
  films: Film[];
  first: number;
  credits: Record<string, string>;
  onContinue?: () => void;
  /** Render Continue as a link instead (case review from Rounds). */
  continueHref?: string;
  continueLabel?: string;
}) {
  const correct = c.questions.map((q, i) => answers[i] === q.correctIndex) as [boolean, boolean, boolean];
  const asked = answers.map((a) => a !== null);
  // Points only mean something for a full Learn attempt; a Rounds review skipped locate.
  const points = asked.every(Boolean) ? scoreCase(correct).points : null;
  return (
    <>
      <div className="flex items-baseline justify-between">
        <h2 className="text-2xl font-semibold">{c.classificationSystem}</h2>
        {points !== null && (
          <span className="text-zinc-400">
            {points}/{MAX_CASE_POINTS} pts
          </span>
        )}
      </div>
      <ul className="flex flex-col gap-1 text-sm">
        {c.questions.map((q, i) => (
          <li key={q.kind} className="flex gap-2">
            {asked[i] ? (
              <span className={correct[i] ? "text-emerald-400" : "text-rose-400"}>{correct[i] ? "✓" : "✗"}</span>
            ) : (
              <span className="text-zinc-500" aria-label="not asked">·</span>
            )}
            <span className="text-zinc-400">{STEP_LABEL[i]}:</span>
            <span>{q.options[q.correctIndex]}</span>
          </li>
        ))}
      </ul>

      <FilmViewer key={`${c.id}-reveal`} films={films} initialIndex={first} credits={credits} withPins withCredits />

      <section className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Pearl</p>
        <p className="mt-1 text-lg font-medium leading-snug">{c.reveal.pearl}</p>
      </section>

      <section>
        <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Science card</h3>
        <dl className="mt-2 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
          {SCIENCE_ROWS.map((r) => (
            <div key={r.key} className="px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{r.label}</dt>
              <dd className="mt-1 leading-snug text-zinc-200">{c.reveal.scienceCard[r.key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <details className="rounded-2xl border border-zinc-800 px-4 py-3">
        <summary className="min-h-8 cursor-pointer text-sm text-zinc-400">Sources ({c.sources.length})</summary>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {c.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </details>

      {continueHref ? (
        <Link
          href={continueHref}
          className="flex min-h-14 items-center justify-center rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400"
        >
          {continueLabel}
        </Link>
      ) : (
        <PrimaryButton onClick={onContinue!}>{continueLabel}</PrimaryButton>
      )}
    </>
  );
}

function Summary({
  session,
  byId,
  onPracticeMore,
}: {
  session: Session;
  byId: Map<string, Case>;
  onPracticeMore: () => void;
}) {
  const { flow, progress, today, doneToday, extra } = session;
  const streak = currentStreak(progress.streak, today);

  if (flow.records.length === 0) {
    return (
      <main className="flex flex-col gap-4 px-4 pt-10 pb-6">
        <h1 className="text-2xl font-semibold">{doneToday ? "Today\u2019s set is done" : "Nothing due today"}</h1>
        <p className="text-zinc-400">Come back tomorrow for your reviews.</p>
        {streak > 0 && <p className="text-lg">Streak: {streak} day{streak === 1 ? "" : "s"}</p>}
        {extra.length > 0 && (
          <PrimaryButton onClick={onPracticeMore}>
            Practice {extra.length} more
          </PrimaryButton>
        )}
        <Link href="/" className="text-zinc-300 underline underline-offset-2">
          Home
        </Link>
      </main>
    );
  }

  const points = flow.records.reduce((s, r) => s + scoreCase(r.correct).points, 0);
  const max = flow.records.length * MAX_CASE_POINTS;
  const byType = new Map<string, { n: number; right: number }>();
  for (const r of flow.records) {
    const t = byId.get(r.caseId)!.fractureType;
    const row = byType.get(t) ?? { n: 0, right: 0 };
    row.n += 1;
    row.right += r.correct[1] && r.correct[2] ? 1 : 0;
    byType.set(t, row);
  }

  return (
    <main className="flex flex-col gap-5 px-4 pt-8 pb-6">
      <h1 className="text-2xl font-semibold">{session.review ? "Review complete" : "Set complete"}</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-zinc-800 p-4">
          <p className="text-xs uppercase tracking-wider text-zinc-500">Score</p>
          <p className="mt-1 text-3xl font-semibold">
            {points}
            <span className="text-lg text-zinc-500">/{max}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 p-4">
          <p className="text-xs uppercase tracking-wider text-zinc-500">Streak</p>
          <p className="mt-1 text-3xl font-semibold">
            {streak}
            <span className="text-lg text-zinc-500"> day{streak === 1 ? "" : "s"}</span>
          </p>
        </div>
      </div>
      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Accuracy by type</h2>
        <p className="mt-1 text-xs text-zinc-500">A case counts as correct when classify and decide are both right.</p>
        <ul className="mt-3 flex flex-col gap-3">
          {[...byType.entries()].map(([type, row]) => (
            <li key={type}>
              <div className="flex justify-between text-sm">
                <span className="capitalize">{type.replace(/-/g, " ")}</span>
                <span className="text-zinc-400">
                  {row.right}/{row.n}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-zinc-800">
                <div className="h-2 rounded-full bg-amber-500" style={{ width: `${(row.right / row.n) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Link
        href="/"
        className="flex min-h-14 items-center justify-center rounded-2xl border border-zinc-700 text-lg font-medium active:bg-zinc-900"
      >
        Done
      </Link>
    </main>
  );
}
