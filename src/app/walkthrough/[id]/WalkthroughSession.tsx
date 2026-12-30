"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { AnswerOptions } from "@/components/AnswerOptions";
import { ContrastCard, SCIENCE_ROWS } from "@/components/CaseReveal";
import { CaseSplit } from "@/components/CaseSplit";
import { Icon } from "@/components/Icon";
import { ResultRows } from "@/components/ResultRows";
import { FilmViewer } from "@/components/FilmViewer";
import { Celebration, FeedbackSheet, RevealStage, RiseIn, StepEnter } from "@/components/Motion";
import { Bar } from "@/components/ProgressParts";
import { SettingLine } from "@/components/SettingLine";
import { PageSkeleton } from "@/components/Skeleton";
import { TrustFooter } from "@/components/TrustFooter";
import { easternDay } from "@/lib/dates";
import { decideModeOf, type DecideMode } from "@/lib/field";
import { usePreloadFilm } from "@/lib/filmPreload";
import { filmsFor, primaryFilmIndex, teachingFilmFor } from "@/lib/films";
import { permutation } from "@/lib/shuffle";
import { readProgress, writeProgress } from "@/lib/storage";
import type { Case, FieldSource, Progress } from "@/lib/types";
import {
  caseQuestion,
  filmsVisibleAt,
  initWalk,
  isQuestionStep,
  keyOf,
  optionCount,
  recordWalkthrough,
  resumeWalk,
  stepTitle,
  TIER_LABEL,
  tracksOf,
  walkContrastLine,
  walkReducer,
  walkResult,
  walkthroughMode,
  type Claim,
  type Fact,
  type Step,
  type WAction,
  type WalkResult,
  type Walkthrough,
  type WFlowState,
} from "@/lib/walkthrough";

interface Props {
  w: Walkthrough;
  c: Case;
  credits: Record<string, string>;
}

const PRIMARY =
  "press flex min-h-14 w-full items-center justify-center rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press";
const LABEL = "text-sm font-semibold text-muted";

interface Session {
  flow: WFlowState;
  /** Per step: display order of options (authored indexes); empty for non-question steps. */
  order: number[][];
  setting: ReturnType<typeof decideModeOf>;
  result: WalkResult | null;
  /** Step this visit picked the case up at; null when it began at the start. */
  resumedAt: number | null;
}

/** Walkthrough mode (specs/walkthrough.md): one patient's care, step by step, under the learner's setting. */
export function WalkthroughSession({ w, c, credits }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  /** Examine items the learner has opened (sparse presentation), in the order they opened them. */
  const [examined, setExamined] = useState<number[]>([]);
  const pres = w.steps[0].type === "presentation" ? w.steps[0] : null;
  const topRef = useRef<HTMLDivElement>(null);
  usePreloadFilm(c.image.src ?? null);

  /** `over`: from the first step, even when the case was left part way. */
  const start = (over: boolean) => {
    const progress = readProgress();
    const run = !over && progress.walkthroughRun?.id === w.id ? progress.walkthroughRun : null;
    const resumed = run && resumeWalk(w, c, run);
    // The setting is read from Settings before the case starts, never changed mid-case.
    const setting = resumed ? run.setting : decideModeOf(progress);
    const flow = resumed ?? initWalk(w, setting);
    if (over && progress.walkthroughRun?.id === w.id) {
      const rest: Progress = { ...progress };
      delete rest.walkthroughRun;
      writeProgress(rest);
    }
    setSession({
      flow,
      order: flow.steps.map((s) => (isQuestionStep(s) ? permutation(optionCount(c, s), Math.random) : [])),
      setting,
      result: null,
      resumedAt: resumed ? flow.pos : null,
    });
    setExamined(resumed && pres?.examine ? run.examined.filter((i) => i < pres.examine!.length) : []);
  };

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage and Math.random exist only in the browser
    start(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per visit
  }, []);

  const key = session ? `${session.flow.phase}-${session.flow.pos}` : "";
  useLayoutEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [key]);

  if (!session) return <PageSkeleton label="Loading the patient" blocks={["h-11", "h-1", "h-[101px]", "h-48", "h-80", "h-80"]} />;

  const { flow } = session;
  // One step's content, remounted per step so each new question slides in. The summary turns over like the Learn reveal.
  const Stage = flow.phase === "summary" ? RevealStage : StepEnter;
  const step = flow.phase === "step" ? flow.steps[flow.pos] : null;
  /** Imaging and the summary place their own film. */
  const ownsFilm = !step || step.type === "imaging";
  const films = filmsFor(c);
  const first = primaryFilmIndex(c, films);
  const mode = walkthroughMode(w, session.setting);

  /** Every step on is saved, so the case can be left at any point. Looking at the first screen is not a start. */
  const advance = (a: WAction) => {
    const next = walkReducer(flow, a);
    if (next === flow || next.phase === "summary") return next;
    writeProgress({ ...readProgress(), walkthroughRun: { id: w.id, setting: session.setting, pos: next.pos, answers: next.answers, examined } });
    setSession({ ...session, flow: next });
    return next;
  };

  const goOn = () => {
    const next = advance({ type: "continue" });
    if (next.phase !== "summary") return;
    const result = walkResult(next, c);
    // Walkthroughs are stored in their own map: Learn stats and the daily set never see them.
    writeProgress(recordWalkthrough(readProgress(), w.id, result, easternDay(new Date())));
    setSession({ ...session, flow: next, result });
  };

  const stage = (
      <Stage key={key}>
        {flow.phase === "step" && (
          <StepView
            w={w}
            c={c}
            step={flow.steps[flow.pos]}
            selected={flow.answers[flow.pos]}
            order={session.order[flow.pos]}
            examined={examined}
            onExamine={(i) => setExamined((e) => (e.includes(i) ? e : [...e, i]))}
            patient={flow.pos > 0 && pres ? [{ label: "Preceptor presentation", text: pres.headline }, ...pres.facts, ...examined.map((i) => pres.examine![i])] : null}
            setting={session.setting}
            films={films}
            first={first}
            credits={credits}
            result={flow.steps[flow.pos].type === "outcome" ? walkResult(flow, c) : null}
            onAnswer={(i) => advance({ type: "answer", authoredIndex: i })}
            onContinue={goOn}
          />
        )}

        {flow.phase === "summary" && session.result && (
          <Summary w={w} c={c} flow={flow} result={session.result} mode={mode} films={films} first={first} credits={credits} onRestart={() => start(true)} />
        )}
      </Stage>
  );

  return (
    <main ref={topRef} data-wide className="relative flex scroll-mt-0 flex-col gap-4 px-gutter pt-4 lg:pt-8 pb-6">
      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        <Link href="/walkthrough" className="min-h-11 py-3 underline underline-offset-2">
          Walkthroughs
        </Link>
        <span className="text-right">
          {flow.phase === "step"
            ? `Step ${flow.pos + 1} of ${flow.steps.length} · ${stepTitle(flow.steps[flow.pos])}`
            : "Summary"}
        </span>
      </div>

      <Bar slim value={flow.phase === "step" ? flow.pos / flow.steps.length : 1} label="Progress through this walkthrough" />

      {session.resumedAt !== null && step && flow.pos === session.resumedAt && (
        <p className="text-sm text-muted">
          Picked up at step {flow.pos + 1}.{" "}
          <button type="button" onClick={() => start(true)} className="min-h-11 text-ink underline underline-offset-2">
            Start over
          </button>
        </p>
      )}

      {/* Outside the stage: one film stays put, with its zoom, while the questions about it change. */}
      {ownsFilm ? (
        stage
      ) : (
        <CaseSplit
          film={
            step.type !== "outcome" && filmsVisibleAt(flow.steps, flow.pos) ? <FilmViewer key={`${c.id}-q`} films={films} initialIndex={first} credits={credits} compact /> : undefined
          }
        >
          {stage}
        </CaseSplit>
      )}
      {flow.phase === "summary" && session.result && !session.result.failed && <Celebration />}
    </main>
  );
}

function StepView(props: {
  w: Walkthrough;
  c: Case;
  step: Step;
  selected: number | null;
  order: number[];
  examined: number[];
  onExamine: (i: number) => void;
  /** What is known about the patient so far (after the presentation). */
  patient: Fact[] | null;
  setting: DecideMode;
  films: ReturnType<typeof filmsFor>;
  first: number;
  credits: Record<string, string>;
  result: WalkResult | null;
  onAnswer: (authoredIndex: number) => void;
  onContinue: () => void;
}) {
  const { w, c, step, films, first, credits, patient } = props;
  const patientCard = patient && patient.length > 0 && (
    <details className="rounded-card border border-line px-4 py-2">
      <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted">Patient so far</summary>
      <FactList facts={patient} />
    </details>
  );

  switch (step.type) {
    case "presentation":
      return (
        <>
          <SettingLine
            mode={props.setting}
            note={
              tracksOf(w).length === 1
                ? `This patient has ${tracksOf(w)[0] === "field" ? "rural" : "standard clinical"} management only, whatever the setting.`
                : undefined
            }
          />
          <TierBanner tier={TIER_LABEL[step.tier]} line={step.tierLine} />
          <section className="rounded-card border border-line bg-surface p-4">
            <p className={LABEL}>Preceptor presentation</p>
            <p className="mt-1 text-lg leading-snug">{step.headline}</p>
            <FactList facts={step.facts} />
          </section>
          {step.examine && (
            <section className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold">What do you ask or examine?</h2>
              <p className="text-sm text-muted">Tap in the order you would do it. What you skip stays unknown.</p>
              {step.examine.map((f, i) => {
                const open = props.examined.includes(i);
                return (
                  <button
                    key={f.label}
                    type="button"
                    aria-expanded={open}
                    onClick={() => props.onExamine(i)}
                    className={`press min-h-14 rounded-control border px-4 py-3 text-left leading-snug ${
                      open ? "border-line bg-surface" : "border-line active:bg-raised"
                    }`}
                  >
                    <span className="font-medium">
                      {open && <span className="mr-2 text-muted">{props.examined.indexOf(i) + 1}.</span>}
                      {f.label}
                    </span>
                    {open && <span className="mt-1 block text-ink">{f.text}</span>}
                  </button>
                );
              })}
            </section>
          )}
          <button type="button" data-go onClick={props.onContinue} className={PRIMARY}>
            Continue
          </button>
        </>
      );

    case "imaging":
      return (
        <CaseSplit
          before={
            <>
          {patientCard}
          <section className="rounded-card bg-surface p-4">
            <p className={LABEL}>{step.mode === "delayed-film" ? "Imaging, after transfer" : "Imaging"}</p>
            <p className="mt-1 leading-snug text-ink">{step.text}</p>
          </section>
            </>
          }
          film={<FilmViewer key={`${c.id}-img`} films={films} initialIndex={first} credits={credits} />}
        >
          <button type="button" data-go onClick={props.onContinue} className={PRIMARY}>
            Continue
          </button>
        </CaseSplit>
      );

    case "info":
      return (
        <>
          <section className="rounded-card border border-line bg-surface p-4">
            <p className={LABEL}>{step.title}</p>
            <p className="mt-1 leading-snug text-ink">{step.text}</p>
          </section>
          <button type="button" data-go onClick={props.onContinue} className={PRIMARY}>
            Continue
          </button>
        </>
      );

    case "outcome": {
      const r = props.result!;
      return (
        <>
          <h2 className="text-2xl font-semibold">Outcome</h2>
          {(["standard", "field"] as const).map((t) => {
            const o = step[t];
            if (!o || r.manage[t] === undefined) return null;
            const ok = r.manage[t];
            return (
              <section key={t} className={`rounded-card border p-4 ${ok ? "border-correct/50" : "border-danger/50"}`}>
                <p className={LABEL}>{t === "standard" ? "Standard clinical path" : "Rural path"}</p>
                <p className={`mt-1 text-sm font-semibold ${ok ? "text-correct" : "text-danger"}`}>
                  {ok ? "The path you chose" : "The path you chose was not the key"}
                </p>
                <p className="mt-1 leading-snug text-ink">{ok ? o.right : o.wrong}</p>
                {!ok && <p className="mt-2 text-sm leading-snug text-muted">The key path: {o.right}</p>}
              </section>
            );
          })}
          <section className="rounded-card border border-line p-4">
            <p className={LABEL}>Follow-up</p>
            <p className="mt-1 leading-snug text-ink">{step.followUp}</p>
          </section>
          <Claims claims={step.claims} sources={w.sources} />
          <button type="button" data-go onClick={props.onContinue} className={PRIMARY}>
            Continue
          </button>
        </>
      );
    }

    default: {
      // Question steps: gate, manage, hard stop (authored), locate and classify (from the case).
      const cq = caseQuestion(c, step);
      const authored = step.type === "gate" || step.type === "manage" || step.type === "hardStop" ? step.question : null;
      const prompt = cq?.prompt ?? authored!.prompt;
      const texts = cq ? cq.options : authored!.options.map((o) => o.text);
      const key = keyOf(c, step);
      const answered = props.selected !== null;
      const right = props.selected === key;
      const tierLine = step.type === "manage" ? step.tierLine : undefined;
      return (
        <>
          {step.type !== "locate" && step.type !== "classify" && patientCard}
          {step.type === "manage" && tierLine && <TierBanner tier={TIER_LABEL[step.tier]} line={tierLine} />}
          {step.type === "hardStop" && (
            <p className="rounded-control border border-danger/50 bg-danger/15 px-4 py-2 text-sm font-semibold text-danger">
              Something changes.
            </p>
          )}
          {authored?.stem && <p className="pt-1 text-lg leading-snug">{authored.stem}</p>}
          <h2 className="pt-1 text-xl font-semibold leading-snug">{prompt}</h2>
          <AnswerOptions options={props.order.map((id) => ({ id, text: texts[id] }))} selected={props.selected} correct={key} onAnswer={props.onAnswer} />

          {answered && authored && (
            <RiseIn>
              <ul aria-label="Why each option" className="flex flex-col gap-2">
                {props.order.map((i) => {
                  const o = authored.options[i];
                  const isKey = i === key;
                  return (
                    <li key={i} className={`rounded-control border px-3 py-2.5 text-sm leading-snug ${isKey ? "border-correct/50 bg-correct/15" : "border-line"}`}>
                      <p className={`flex gap-2 ${isKey ? "font-semibold text-correct" : i === props.selected ? "font-semibold text-danger" : "text-muted"}`}>
                        <Icon name={isKey ? "check" : "x"} className="mt-0.5 h-4 w-4 stroke-3" />
                        <span>
                          <span className="sr-only">{isKey ? "Right: " : "Wrong: "}</span>
                          {o.text}
                        </span>
                      </p>
                      <p className="mt-1 text-ink">{o.error && `${o.error}. `}{o.why}</p>
                    </li>
                  );
                })}
              </ul>
              <Claims claims={authored.claims} sources={w.sources} />
            </RiseIn>
          )}
          {answered && (
            <FeedbackSheet
              right={right}
              answer={texts[key]}
              action={
                <button type="button" data-go onClick={props.onContinue} className={PRIMARY}>
                  {step.type === "hardStop" && !right ? "Case stopped: see summary" : "Continue"}
                </button>
              }
            >
              {step.type === "hardStop" && !right && (
                <p>
                  <span className="font-semibold text-danger">{step.fail.title}</span> {step.fail.detail}
                </p>
              )}
              <p>{cq ? cq.explanation : authored!.explanation}</p>
              {authored && <p className="text-sm text-muted">Scroll the page for why each option is right or wrong, and the evidence.</p>}
            </FeedbackSheet>
          )}
        </>
      );
    }
  }
}

function TierBanner({ tier, line }: { tier: string; line: string }) {
  return (
    <p className="rounded-control border border-line bg-surface px-4 py-3 text-sm leading-snug text-ink">
      <span className="block text-sm font-semibold text-accent">{tier}</span>
      {capitalize(line.replace(/^[^:]*:\s*/, ""))}
    </p>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="mt-2 flex flex-col gap-2">
      {facts.map((f) => (
        <div key={f.label}>
          <dt className={LABEL}>{f.label}</dt>
          <dd className="leading-snug text-ink">{f.text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Cited claims with their evidence grade (spec: citation and grade for field and basic-medicine claims). */
function Claims({ claims, sources }: { claims: Claim[]; sources: FieldSource[] }) {
  if (claims.length === 0) return null;
  return (
    <section aria-label="Evidence" className="rounded-card border border-line px-4 py-3">
      <p className={LABEL}>Evidence</p>
      <ul className="mt-2 flex flex-col gap-3 text-sm leading-snug">
        {claims.map((cl) => {
          const s = sources[cl.source];
          return (
            <li key={cl.text}>
              <span className="mr-2 inline-block rounded-tag border border-line px-1.5 text-xs font-semibold text-ink">
                Grade {cl.grade}
              </span>
              <span className="text-ink">{cl.text}</span>{" "}
              {s && (
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky underline">
                  {s.label}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Summary(props: {
  w: Walkthrough;
  c: Case;
  flow: WFlowState;
  result: WalkResult;
  mode: ReturnType<typeof walkthroughMode>;
  films: ReturnType<typeof filmsFor>;
  first: number;
  credits: Record<string, string>;
  onRestart: () => void;
}) {
  const { w, c, flow, result, mode, films, first, credits } = props;
  const teaching = teachingFilmFor(c);
  const contrast = mode === "paired" ? walkContrastLine(w) : null;
  const fieldAsked = result.manage.field !== undefined;
  const hardStop = flow.steps.find((s) => s.type === "hardStop");
  const rows = flow.steps
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => isQuestionStep(s));
  // Walkthrough sources first, then the case's, each URL once.
  const sources = [...w.sources, ...c.sources].filter((s, i, all) => all.findIndex((x) => x.url === s.url) === i);

  return (
    <CaseSplit
      before={
        <>
      <h1 className="text-2xl font-semibold">{result.failed ? "Case stopped" : "Walkthrough complete"}</h1>
      {result.failed && hardStop?.type === "hardStop" && (
        <section className="rounded-card border border-danger/50 bg-danger/15 p-4">
          <p className="font-semibold text-danger">{hardStop.fail.title}</p>
          <p className="mt-1 leading-snug text-ink">{hardStop.fail.detail}</p>
        </section>
      )}

      <ResultRows
        rows={rows.map(({ s, i }) => {
          const a = flow.answers[i];
          const cq = caseQuestion(c, s);
          const answer = cq
            ? cq.options[cq.correctIndex]
            : s.type === "gate" || s.type === "manage" || s.type === "hardStop"
              ? s.question.options[s.question.correctIndex].text
              : "";
          return { label: stepTitle(s), answer, right: a === null ? null : a === keyOf(c, s) };
        })}
      />

        </>
      }
      film={<FilmViewer key={`${c.id}-summary`} films={films} initialIndex={first} credits={credits} withPins withCredits />}
    >
      {teaching && c.reveal.teachingImage && (
        <section aria-label={c.reveal.teachingImage.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-muted">{c.reveal.teachingImage.label}</h3>
          <p className="leading-snug text-ink">{c.reveal.teachingImage.caption}</p>
          <FilmViewer key={`${c.id}-teaching`} films={[teaching]} credits={credits} withCredits />
        </section>
      )}

      <section data-flip className="rounded-card border border-accent/60 bg-accent/10 p-4">
        <p className="text-sm font-semibold text-accent">Pearl</p>
        <p className="mt-1 text-lg font-medium leading-snug">{w.summary.pearl}</p>
      </section>

      {contrast && <ContrastCard line={contrast} />}

      <section>
        <h3 className="text-sm font-semibold text-muted">Science card</h3>
        <dl className="mt-2 divide-y divide-line rounded-card border border-line">
          {SCIENCE_ROWS.map((r) => (
            <div key={r.key} className="px-4 py-3">
              <dt className={LABEL}>{r.label}</dt>
              <dd className="mt-1 leading-snug text-ink">{c.reveal.scienceCard[r.key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      {fieldAsked && w.summary.fieldNotes && (
        <section aria-label="Field notes">
          <h3 className="text-sm font-semibold text-muted">Field notes</h3>
          <dl className="mt-2 divide-y divide-line rounded-card border border-line">
            <div className="px-4 py-3">
              <dt className={LABEL}>What changes</dt>
              <dd className="mt-1 leading-snug text-ink">{w.summary.fieldNotes.changes}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className={LABEL}>What does not</dt>
              <dd className="mt-1 leading-snug text-ink">{w.summary.fieldNotes.unchanged}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-sm font-semibold text-danger">Transfer trigger</dt>
              <dd className="mt-1 leading-snug text-ink">{w.summary.fieldNotes.transferTrigger}</dd>
            </div>
          </dl>
        </section>
      )}

      <TrustFooter caseId={`${w.id} (case ${c.id})`} sources={sources} hasFilm />

      <Link href="/walkthrough" data-go className={PRIMARY}>
        Next patient
      </Link>
      <button type="button" onClick={props.onRestart} className="press min-h-14 rounded-card border border-line text-lg font-medium active:bg-raised">
        Walk through again
      </button>
    </CaseSplit>
  );
}
