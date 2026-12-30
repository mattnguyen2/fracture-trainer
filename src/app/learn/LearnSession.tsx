"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnswerOptions } from "@/components/AnswerOptions";
import { CaseReveal } from "@/components/CaseReveal";
import { CaseSplit } from "@/components/CaseSplit";
import { FilmViewer } from "@/components/FilmViewer";
import { Celebration, CountUp, FeedbackSheet, RevealStage, SharedTarget, StepEnter, useKeepPickClear } from "@/components/Motion";
import { Bar } from "@/components/ProgressParts";
import { RuralSetting, SettingLine } from "@/components/SettingLine";
import { PageSkeleton } from "@/components/Skeleton";
import { ViewCase } from "@/components/ViewCase";
import { easternDay } from "@/lib/dates";
import { parseReviewIds } from "@/lib/dashboard";
import {
  answerKey,
  askedQuestions,
  caseMode,
  decideModeOf,
  isFieldQuestion,
  orderIndex,
  schedulerCorrect,
  stepLabel,
  type DecideMode,
} from "@/lib/field";
import { recordErrors } from "@/lib/errors";
import { usePreloadFilm } from "@/lib/filmPreload";
import { filmsFor, primaryFilmIndex, type Film } from "@/lib/films";
import { CLASSIFY, confidenceNote, flowProgress, flowReducer, initFlow, isSettled, saveReveal, type FlowAction, type FlowState } from "@/lib/learnFlow";
import { buildDailySet, currentStreak, isDoneToday } from "@/lib/scheduler";
import { Bro } from "@/components/Bro";
import {
  BRO_DONE_TODAY,
  BRO_REST_DAY,
  BRO_SET_COMPLETE,
  answerTime,
  revealReaction,
  type BroReaction,
} from "@/lib/mascot";
import { motionOK } from "@/lib/motion";
import { MAX_CASE_POINTS, scoreCase } from "@/lib/scoring";
import { permutation } from "@/lib/shuffle";
import { parseRevealRequest, type RevealRequest } from "@/lib/rounds";
import { readProgress, writeProgress } from "@/lib/storage";
import { NO_FRACTURE } from "@/lib/mixedPack";
import { chooseOnFilm, tapMode, type FilmAnswer, type FilmChoice, type LockedTap, type TapMode } from "@/lib/tapGrade";
import type { Case, Confidence, Progress, Question } from "@/lib/types";

interface Props {
  cases: Case[];
  credits: Record<string, string>;
}

interface Session {
  today: string;
  progress: Progress;
  flow: FlowState;
  /** caseId -> per-question display order (indexes into authored options); [3] is the field variant's. */
  order: Record<string, number[][]>;
  /** Today's set was already completed earlier today; `extra` is an optional practice set. */
  doneToday: boolean;
  extra: string[];
  /** One-tap review from the dashboard (?review=ids): not the daily set, so no streak credit. */
  review: boolean;
}

function shuffles(ids: string[], byId: Map<string, Case>): Session["order"] {
  const order: Session["order"] = {};
  for (const id of ids) {
    const c = byId.get(id)!;
    order[id] = c.questions.map((q) => permutation(q.options.length, Math.random));
    if (c.fieldVariant) order[id].push(permutation(c.fieldVariant.options.length, Math.random));
  }
  return order;
}

const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: "guessed", label: "Guessed" },
  { value: "fairly-sure", label: "Fairly sure" },
  { value: "certain", label: "Certain" },
];

export function LearnSession({ cases, credits }: Props) {
  const byId = new Map(cases.map((c) => [c.id, c]));
  const [session, setSession] = useState<Session | null>(null);
  /** Ms on each question screen of the current case until its answer tap (fast-correct mascot). */
  const [answerMs, setAnswerMs] = useState<number[]>([]);
  /** ?reveal=<id>&a=..: review one case's reveal (from the Rounds summary). Records nothing. */
  const [revealOnly, setRevealOnly] = useState<RevealRequest | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Today, stored progress and option shuffles are browser-only values: read them after mount, before the
  // screen is painted, so a navigation never shows the skeleton or the case this screen was left on.
  useLayoutEffect(() => {
    const today = easternDay(new Date());
    const progress = readProgress();
    const revealReq = parseRevealRequest(window.location.search, new Set(byId.keys()));
    // Always set (null included): with cacheComponents a hidden route keeps its state and
    // re-runs this effect when shown again, possibly under a different query string.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage, the query string, the date and Math.random exist only in the browser; reading them after hydration avoids a server/client mismatch
    setRevealOnly(revealReq);
    if (revealReq) return;
    const reviewIds = parseReviewIds(window.location.search, new Set(byId.keys()));
    const review = reviewIds.length > 0;
    const ids = review ? reviewIds : buildDailySet(cases, progress, today);
    // A daily set is one set: once it is completed today, offer more practice instead of starting another.
    const doneToday = !review && isDoneToday(progress.streak, today);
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
  useLayoutEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [phaseKey]);

  const nextCase = session && byId.get(session.flow.caseIds[session.flow.caseIndex + 1]);
  usePreloadFilm(nextCase?.image.src ?? null);

  if (revealOnly) {
    const rc = byId.get(revealOnly.caseId)!;
    const rFilms = filmsFor(rc);
    return (
      <main data-wide className="flex flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6">
        <div className="flex items-center justify-between text-sm text-muted">
          <Link href="/rounds?done=1" className="min-h-11 py-3 underline underline-offset-2">
            Back to Rounds summary
          </Link>
          <span>Case review</span>
        </div>
        <RevealStage>
          <CaseReveal
            c={rc}
            answers={revealOnly.answers}
            mode={revealOnly.mode}
            films={rFilms}
            first={primaryFilmIndex(rc, rFilms)}
            credits={credits}
            continueHref="/rounds?done=1"
            continueLabel="Back to Rounds summary"
          />
        </RevealStage>
      </main>
    );
  }

  if (!session) {
    return <PageSkeleton label="Loading today’s cases" blocks={["h-11", "my-1 h-1", "h-[54px]", "h-80", "h-[34rem]"]} wide />;
  }

  const { flow } = session;
  const keyFor = (id: string, mode: DecideMode) => answerKey(byId.get(id)!, mode);
  // The setting is chosen in Settings before a case (specs/walkthrough.md), never mid-case.
  const decideMode = decideModeOf(session.progress);

  const dispatch = (action: FlowAction) =>
    setSession((s) => (s ? { ...s, flow: flowReducer(s.flow, action, keyFor) } : s));

  /** Leaving a question. When that opens the reveal, persist the case now: the app may be closed on the reveal. */
  const continueQuestion = () => {
    const nextFlow = flowReducer(flow, { type: "continue" }, keyFor);
    if (nextFlow.phase !== "reveal") return setSession({ ...session, flow: nextFlow });
    const saved = saveReveal(cases, session.progress, nextFlow, session.today, !session.review);
    const rec = nextFlow.records[nextFlow.records.length - 1];
    const progress = recordErrors(saved, askedQuestions(byId.get(rec.caseId)!, rec.mode), rec.answers);
    writeProgress(progress);
    setSession({ ...session, progress, flow: nextFlow });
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
  const asked = askedQuestions(c, flow.mode);
  const begin = (tap?: LockedTap) => {
    setAnswerMs([]);
    dispatch({ type: "begin", mode: caseMode(c, decideMode), tap });
  };

  return (
    <main ref={topRef} data-wide className="flex flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6 scroll-mt-0">
      <div className="flex items-center justify-between text-sm text-muted">
        <Link href="/" className="min-h-11 py-3 underline underline-offset-2">
          Home
        </Link>
        <span>
          Case {flow.caseIndex + 1} of {total}
          {flow.phase === "question" && ` · ${stepLabel(flow.mode, flow.qIndex)}`}
        </span>
      </div>
      {/* As tall as with View case, so the bar does not move when it comes and goes. */}
      <div className="flex min-h-3 items-center gap-4">
        <div className="flex-1">
          <Bar slim value={flowProgress(flow)} label="Progress through this set" />
        </div>
        {flow.phase === "question" && <ViewCase history={c.history} films={films} />}
      </div>

      {flow.phase === "film" && (
        <StepEnter key={c.id}>
          <FilmStep
            films={films}
            first={first}
            credits={credits}
            mode={tapMode(cases.filter((x) => x.pack === c.pack))}
            onDone={begin}
            before={
              <>
                <SettingLine
                  mode={decideMode}
                  note={decideMode !== "standard" && !c.fieldVariant ? "Rural version of this case coming. Standard clinical questions for now." : undefined}
                />
                <SharedTarget path="/learn" className="rounded-card bg-surface p-4">
                  <p className="text-sm font-semibold text-muted">History</p>
                  <p className="mt-1 text-lg leading-snug">{c.history}</p>
                </SharedTarget>
              </>
            }
          />
        </StepEnter>
      )}

      {flow.phase === "question" && (
        // One film for all of the case's questions, so it never reloads or loses its zoom between them.
        <CaseSplit key={c.id} film={<FilmViewer films={films} initialIndex={first} credits={credits} compact />}>
        <QuestionStep
          key={`${c.id}-${flow.qIndex}`}
          q={asked[flow.qIndex]}
          setting={isFieldQuestion(flow.mode, flow.qIndex) ? c.fieldVariant?.setting : undefined}
          last={flow.qIndex === asked.length - 1}
          selected={flow.answers[flow.qIndex]}
          settled={isSettled(flow)}
          confidence={flow.qIndex === CLASSIFY ? flow.confidence : null}
          order={session.order[c.id][orderIndex(flow.mode, flow.qIndex)]}
          onAnswer={(i, ms) => {
            const qi = flow.qIndex;
            setAnswerMs((prev) => Object.assign([...prev], { [qi]: ms }));
            dispatch({ type: "answer", authoredIndex: i });
          }}
          onConfidence={(confidence) => dispatch({ type: "confidence", confidence })}
          onContinue={continueQuestion}
        />
        </CaseSplit>
      )}

      {flow.phase === "reveal" && (
        <RevealWithBro
          reaction={revealReaction(
            schedulerCorrect(flow.mode, asked.map((q, i) => flow.answers[i] === q.correctIndex)),
            answerTime(answerMs, asked.length),
            asked.length,
          )}
        >
          <CaseReveal c={c} answers={flow.answers as number[]} mode={flow.mode} films={films} first={first} tap={flow.tap} credits={credits} onContinue={() => dispatch({ type: "continue" })} />
        </RevealWithBro>
      )}
    </main>
  );
}

/** Mascot above the reveal, whose cards turn over and rise in one after another; a fast correct case gives the whole reveal one small shake. */
function RevealWithBro({ reaction, children }: { reaction: BroReaction; children: React.ReactNode }) {
  return (
    <RevealStage shake={reaction.screenShake}>
      <Bro reaction={reaction} size={72} className="mt-3" />
      {children}
    </RevealStage>
  );
}

function PrimaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      data-go
      onClick={onClick}
      className="press min-h-14 rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press"
    >
      {children}
    </button>
  );
}

/** Sticks to the bottom of the screen, in thumb reach, however long the content above is. */
const BOTTOM_BAR =
  "sticky bottom-0 z-10 -mx-gutter flex flex-col gap-2 rounded-t-sheet border-t border-line bg-surface px-gutter pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:bottom-4 lg:mx-0 lg:rounded-sheet lg:border lg:px-5";

function ConfidenceBar({ hint, onConfidence }: { hint: string; onConfidence: (confidence: Confidence) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useKeepPickClear(ref);
  return (
    <div ref={ref} className={BOTTOM_BAR}>
      <ConfidenceButtons hint={hint} onConfidence={onConfidence} />
    </div>
  );
}

function ConfidenceButtons({ hint, onConfidence }: { hint: string; onConfidence: (confidence: Confidence) => void }) {
  return (
    <>
      <p id="confidence-label" className="font-semibold">
        How sure are you? <span className="font-normal text-muted">{hint}</span>
      </p>
      <div role="group" aria-labelledby="confidence-label" className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2">
        {CONFIDENCE.map((o) => (
          <button
            key={o.value}
            type="button"
            data-confidence
            onClick={() => onConfidence(o.value)}
            className="press min-h-14 rounded-control bg-raised px-1 font-medium active:bg-line"
          >
            {o.label}
          </button>
        ))}
      </div>
    </>
  );
}

/**
 * The history and the film before any question. In a pack with the tap step (tapMode): mark the fracture, or in a pack with
 * normal films say there is none, then say how sure. Nothing locks before that, and there is no feedback until the reveal,
 * because Locate asks about the same film next. The bar is there from the start, so it never lands on the spot just tapped.
 */
function FilmStep({ before, films, first, credits, mode, onDone }: { before: React.ReactNode; films: Film[]; first: number; credits: Record<string, string>; mode: TapMode; onDone: (tap?: LockedTap) => void }) {
  const [choice, setChoice] = useState<FilmChoice>({ now: null, before: null });
  if (mode === "off") {
    return (
      <CaseSplit before={before} film={<FilmViewer films={films} initialIndex={first} credits={credits} />}>
        <PrimaryButton onClick={() => onDone()}>Begin questions</PrimaryButton>
      </CaseSplit>
    );
  }
  const answer = choice.now;
  const none = answer === "no-fracture";
  const choose = (next: FilmAnswer | null) => setChoice((c) => chooseOnFilm(c, next));
  return (
    <>
      <CaseSplit before={before} film={<FilmViewer films={films} initialIndex={first} credits={credits} tap={none ? null : answer} onTap={choose} />}>{null}</CaseSplit>
      <div className={BOTTOM_BAR}>
        {!answer && <p className="font-semibold">{mode === "tap" ? "Tap the fracture." : `Tap the fracture, or choose ${NO_FRACTURE}.`}</p>}
        {mode === "tap-or-none" && (
          <button
            key="none"
            type="button"
            aria-pressed={none}
            onClick={() => choose("no-fracture")}
            className={`press min-h-14 rounded-control border px-2 font-medium ${none ? "border-ink bg-raised font-semibold" : "border-line bg-surface active:bg-raised"}`}
          >
            {NO_FRACTURE}
          </button>
        )}
        {answer ? (
          <ConfidenceButtons hint={none ? "Tap the film to change your answer." : "Tap again to move it."} onConfidence={(confidence) => onDone({ answer, confidence })} />
        ) : (
          <button
            type="button"
            onClick={() => onDone()}
            className={mode === "tap" ? "press min-h-14 rounded-control border border-line bg-surface px-2 font-medium active:bg-raised" : "press min-h-11 rounded-control px-2 text-muted underline underline-offset-2"}
          >
            Skip to questions
          </button>
        )}
        {mode === "tap-or-none" && (
          <p role="status" className="sr-only">
            {none && `${NO_FRACTURE}, selected. Choose how sure you are.`}
          </p>
        )}
      </div>
    </>
  );
}

function QuestionStep(props: {
  /** The question as asked (Q3 may be the field variant). */
  q: Question;
  /** Rural setting line, shown above a field (rural) decide question. */
  setting?: string;
  /** Last question of the case: its button opens the reveal. */
  last: boolean;
  selected: number | null;
  /** The answer is final: show its feedback. */
  settled: boolean;
  /** Classify's confidence once tapped; null on every other question. */
  confidence: Confidence | null;
  order: number[];
  /** ms: time from this question appearing to the tap. */
  onAnswer: (authoredIndex: number, ms: number) => void;
  onConfidence: (confidence: Confidence) => void;
  onContinue: () => void;
}) {
  const { q, setting, last, selected, settled, confidence, order, onAnswer, onConfidence, onContinue } = props;
  /** Picked but not settled: only Classify, waiting for the confidence tap. */
  const asking = selected !== null && !settled;
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);
  const optionsRef = useRef<HTMLDivElement>(null);
  // The confidence bar may land on top of the option just picked: bring that option back above it.
  useEffect(() => {
    if (asking) optionsRef.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest", behavior: motionOK() ? "smooth" : "auto" });
  }, [asking, selected]);
  const right = selected === q.correctIndex;
  const note = confidence && confidenceNote(right, confidence, q.options[q.correctIndex]);

  return (
      <StepEnter className="flex flex-col gap-3">
        {setting && <RuralSetting setting={setting} />}
        <h2 className="pt-1 text-xl font-semibold leading-snug">{q.prompt}</h2>
        <div ref={optionsRef}>
        <AnswerOptions
          options={order.map((id) => ({ id, text: q.options[id] }))}
          selected={selected}
          correct={asking ? null : q.correctIndex}
          changeable={asking}
          onAnswer={(id, tappedAt) => onAnswer(id, tappedAt - shownAt.current)}
        />
        </div>
        {asking && (
          <ConfidenceBar hint="You can still switch." onConfidence={onConfidence} />
        )}
        {settled && (
          <FeedbackSheet
            right={right}
            // The confident-and-wrong note names the key itself.
            answer={note ? undefined : q.options[q.correctIndex]}
            action={<PrimaryButton onClick={onContinue}>{last ? "See the reveal" : "Continue"}</PrimaryButton>}
          >
            <p>{q.explanation}</p>
            {note && <p>{note}</p>}
          </FeedbackSheet>
        )}
      </StepEnter>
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
      <main className="flex flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6">
        <Bro reaction={doneToday ? BRO_DONE_TODAY : BRO_REST_DAY} size={96} className="mt-4" />
        <h1 className="text-2xl font-semibold">{doneToday ? "Today\u2019s set is done" : "Nothing due today"}</h1>
        <p className="text-muted">New set at midnight Eastern.</p>
        {streak > 0 && <p className="text-lg">Streak: {streak} day{streak === 1 ? "" : "s"}</p>}
        {extra.length > 0 && (
          <PrimaryButton onClick={onPracticeMore}>
            Practice {extra.length} more
          </PrimaryButton>
        )}
        <Link href="/" className="text-muted underline underline-offset-2">
          Home
        </Link>
      </main>
    );
  }

  const points = flow.records.reduce((s, r) => s + scoreCase(schedulerCorrect(r.mode, r.correct)).points, 0);
  const max = flow.records.length * MAX_CASE_POINTS;
  const byType = new Map<string, { n: number; right: number }>();
  for (const r of flow.records) {
    const t = byId.get(r.caseId)!.fractureType;
    const row = byType.get(t) ?? { n: 0, right: 0 };
    row.n += 1;
    const sc = schedulerCorrect(r.mode, r.correct);
    row.right += sc[1] && sc[2] ? 1 : 0;
    byType.set(t, row);
  }

  return (
    <main className="relative flex flex-col gap-5 px-gutter pt-4 lg:pt-8 pb-6">
      {points * 2 >= max && <Celebration />}
      <Bro reaction={BRO_SET_COMPLETE} size={96} className="mt-4" />
      <h1 className="text-2xl font-semibold">{session.review ? "Review complete" : "Set complete"}</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-card border border-line p-4">
          <p className="text-sm text-muted">Score</p>
          <p className="mt-1 text-3xl font-semibold">
            <CountUp value={points} />
            <span className="text-lg text-muted">/{max}</span>
          </p>
        </div>
        <div className="rounded-card border border-line p-4">
          <p className="text-sm text-muted">Streak</p>
          <p className="mt-1 text-3xl font-semibold">
            <CountUp value={streak} />
            <span className="text-lg text-muted"> day{streak === 1 ? "" : "s"}</span>
          </p>
        </div>
      </div>
      <section>
        <h2 className="text-sm font-semibold text-muted">Accuracy by type</h2>
        <p className="mt-1 text-xs text-muted">A case counts as correct when classify and decide are both right.</p>
        <ul className="mt-3 flex flex-col gap-3">
          {[...byType.entries()].map(([type, row]) => (
            <li key={type}>
              <div className="flex justify-between text-sm">
                <span className="capitalize">{type.replace(/-/g, " ")}</span>
                <span className="text-muted">
                  {row.right}/{row.n}
                </span>
              </div>
              <div className="mt-1">
                <Bar value={row.right / row.n} label={`${type.replace(/-/g, " ")} correct`} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Link
        href="/"
        className="press flex min-h-14 items-center justify-center rounded-card border border-line text-lg font-medium active:bg-raised"
      >
        Done
      </Link>
    </main>
  );
}
