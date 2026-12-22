"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ContrastCard, SCIENCE_ROWS } from "@/components/CaseReveal";
import { ResultRows } from "@/components/ResultRows";
import { FilmViewer } from "@/components/FilmViewer";
import { SettingLine } from "@/components/SettingLine";
import { localDay } from "@/lib/dates";
import { decideModeOf, type DecideMode } from "@/lib/field";
import { filmsFor, primaryFilmIndex, teachingFilmFor } from "@/lib/films";
import { useRiseIn } from "@/lib/motion";
import { permutation } from "@/lib/shuffle";
import { readProgress, writeProgress } from "@/lib/storage";
import type { Case, Confidence, FieldSource } from "@/lib/types";
import {
  caseQuestion,
  filmsVisibleAt,
  initWalk,
  isQuestionStep,
  keyOf,
  optionCount,
  recordWalkthrough,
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
  "flex min-h-14 w-full items-center justify-center rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400";
const LABEL = "text-xs font-semibold uppercase tracking-wider text-zinc-500";

const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: "guessed", label: "Guessed" },
  { value: "fairly-sure", label: "Fairly sure" },
  { value: "certain", label: "Certain" },
];

interface Session {
  flow: WFlowState;
  /** Per step: display order of options (authored indexes); empty for non-question steps. */
  order: number[][];
  setting: ReturnType<typeof decideModeOf>;
  result: WalkResult | null;
}

/** Walkthrough mode (specs/walkthrough.md): one patient's care, step by step, under the learner's setting. */
export function WalkthroughSession({ w, c, credits }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  /** Examine items the learner has opened (sparse presentation), in the order they opened them. */
  const [examined, setExamined] = useState<number[]>([]);
  const topRef = useRef<HTMLDivElement>(null);

  const start = () => {
    // The setting is read from Settings before the case starts, never changed mid-case.
    const setting = decideModeOf(readProgress());
    const flow = initWalk(w, setting);
    setSession({
      flow,
      order: flow.steps.map((s) => (isQuestionStep(s) ? permutation(optionCount(c, s), Math.random) : [])),
      setting,
      result: null,
    });
    setExamined([]);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage and Math.random exist only in the browser
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per visit
  }, []);

  const key = session ? `${session.flow.phase}-${session.flow.pos}` : "";
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [key]);

  if (!session) return <p className="px-4 pt-10 text-zinc-400">Loading the patient…</p>;

  const { flow } = session;
  const dispatch = (a: WAction) => setSession((s) => (s ? { ...s, flow: walkReducer(s.flow, a) } : s));
  const films = filmsFor(c);
  const first = primaryFilmIndex(c, films);
  const pres = w.steps[0].type === "presentation" ? w.steps[0] : null;
  const mode = walkthroughMode(w, session.setting);

  const chooseConfidence = (confidence: Confidence) => {
    const next = walkReducer(flow, { type: "confidence", confidence });
    const result = walkResult(next, c);
    const today = localDay(new Date());
    // Walkthroughs are stored in their own map: Learn stats and the daily set never see them.
    writeProgress(recordWalkthrough(readProgress(), w.id, result, confidence, today));
    setSession({ ...session, flow: next, result });
  };

  return (
    <main ref={topRef} className="flex scroll-mt-0 flex-col gap-4 px-4 pt-4 pb-6">
      <div className="flex items-center justify-between gap-3 text-sm text-zinc-400">
        <Link href="/walkthrough" className="min-h-11 py-3 underline underline-offset-2">
          Walkthroughs
        </Link>
        <span className="text-right">
          {flow.phase === "step"
            ? `Step ${flow.pos + 1} of ${flow.steps.length} · ${stepTitle(flow.steps[flow.pos])}`
            : flow.phase === "confidence"
              ? "Confidence"
              : "Summary"}
        </span>
      </div>

      <StepEnter key={key}>
        {flow.phase === "step" && (
          <StepView
            w={w}
            c={c}
            step={flow.steps[flow.pos]}
            showFilm={filmsVisibleAt(flow.steps, flow.pos)}
            selected={flow.answers[flow.pos]}
            order={session.order[flow.pos]}
            examined={examined}
            onExamine={(i) => setExamined((e) => (e.includes(i) ? e : [...e, i]))}
            patient={flow.pos > 0 && pres ? [...pres.facts, ...examined.map((i) => pres.examine![i])] : null}
            setting={session.setting}
            films={films}
            first={first}
            credits={credits}
            result={flow.steps[flow.pos].type === "outcome" ? walkResult(flow, c) : null}
            onAnswer={(i) => dispatch({ type: "answer", authoredIndex: i })}
            onContinue={() => dispatch({ type: "continue" })}
          />
        )}

        {flow.phase === "confidence" && (
          <section className="flex flex-col gap-3 pt-6">
            <h2 className="text-2xl font-semibold">How sure were you overall?</h2>
            <p className="text-zinc-400">Be honest. Confident and wrong comes back soonest.</p>
            <div className="mt-2 flex flex-col gap-3">
              {CONFIDENCE.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => chooseConfidence(o.value)}
                  className="min-h-16 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-lg font-medium active:bg-zinc-800"
                >
                  {o.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {flow.phase === "summary" && session.result && (
          <Summary w={w} c={c} flow={flow} result={session.result} mode={mode} films={films} first={first} credits={credits} onRestart={start} />
        )}
      </StepEnter>
    </main>
  );
}

/** One step's content, remounted per step so each new question rises in. Films stay still (data-steady). */
function StepEnter({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useRiseIn(ref, { y: 12, duration: 0.3, spread: 0.12 });
  return (
    <div ref={ref} className="flex flex-col gap-4">
      {children}
    </div>
  );
}

function StepView(props: {
  w: Walkthrough;
  c: Case;
  step: Step;
  showFilm: boolean;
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
  const { w, c, step, showFilm, films, first, credits, patient } = props;
  const compactFilm = showFilm && step.type !== "imaging" && (
    <FilmViewer key={`${c.id}-q`} films={films} initialIndex={first} credits={credits} compact />
  );
  const patientCard = patient && patient.length > 0 && (
    <details className="rounded-2xl border border-zinc-800 px-4 py-2">
      <summary className="min-h-10 cursor-pointer py-2 text-sm text-zinc-400">Patient so far</summary>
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
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <p className={LABEL}>Presentation</p>
            <p className="mt-1 text-lg leading-snug">{step.headline}</p>
            <FactList facts={step.facts} />
          </section>
          {step.examine && (
            <section className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold">What do you ask or examine?</h2>
              <p className="text-sm text-zinc-400">Tap in the order you would do it. What you skip stays unknown.</p>
              {step.examine.map((f, i) => {
                const open = props.examined.includes(i);
                return (
                  <button
                    key={f.label}
                    type="button"
                    aria-expanded={open}
                    onClick={() => props.onExamine(i)}
                    className={`min-h-14 rounded-xl border px-4 py-3 text-left leading-snug ${
                      open ? "border-zinc-700 bg-zinc-900" : "border-zinc-700 active:bg-zinc-900"
                    }`}
                  >
                    <span className="font-medium">
                      {open && <span className="mr-2 text-zinc-500">{props.examined.indexOf(i) + 1}.</span>}
                      {f.label}
                    </span>
                    {open && <span className="mt-1 block text-zinc-300">{f.text}</span>}
                  </button>
                );
              })}
            </section>
          )}
          <button type="button" onClick={props.onContinue} className={PRIMARY}>
            Continue
          </button>
        </>
      );

    case "imaging":
      return (
        <>
          {patientCard}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <p className={LABEL}>{step.mode === "delayed-film" ? "Imaging, after transfer" : "Imaging"}</p>
            <p className="mt-1 leading-snug text-zinc-200">{step.text}</p>
          </section>
          <FilmViewer key={`${c.id}-img`} films={films} initialIndex={first} credits={credits} />
          <button type="button" onClick={props.onContinue} className={PRIMARY}>
            Continue
          </button>
        </>
      );

    case "info":
      return (
        <>
          {compactFilm}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <p className={LABEL}>{step.title}</p>
            <p className="mt-1 leading-snug text-zinc-200">{step.text}</p>
          </section>
          <button type="button" onClick={props.onContinue} className={PRIMARY}>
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
              <section key={t} className={`rounded-2xl border p-4 ${ok ? "border-emerald-800" : "border-rose-900"}`}>
                <p className={LABEL}>{t === "standard" ? "Standard clinical path" : "Rural path"}</p>
                <p className={`mt-1 text-sm font-semibold ${ok ? "text-emerald-400" : "text-rose-400"}`}>
                  {ok ? "The path you chose" : "The path you chose was not the key"}
                </p>
                <p className="mt-1 leading-snug text-zinc-200">{ok ? o.right : o.wrong}</p>
                {!ok && <p className="mt-2 text-sm leading-snug text-zinc-400">The key path: {o.right}</p>}
              </section>
            );
          })}
          <section className="rounded-2xl border border-zinc-800 p-4">
            <p className={LABEL}>Follow-up</p>
            <p className="mt-1 leading-snug text-zinc-200">{step.followUp}</p>
          </section>
          <Claims claims={step.claims} sources={w.sources} />
          <button type="button" onClick={props.onContinue} className={PRIMARY}>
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
          {compactFilm}
          {step.type !== "locate" && step.type !== "classify" && patientCard}
          {step.type === "manage" && tierLine && <TierBanner tier={TIER_LABEL[step.tier]} line={tierLine} />}
          {step.type === "hardStop" && (
            <p className="rounded-xl border border-rose-900 bg-rose-950/40 px-4 py-2 text-sm font-semibold text-rose-200">
              Something changes.
            </p>
          )}
          <h2 className="pt-1 text-xl font-semibold leading-snug">{prompt}</h2>
          <div className="flex flex-col gap-2" role="group" aria-label="Answer options">
            {props.order.map((i) => {
              const isKey = i === key;
              const chosen = i === props.selected;
              let style = "border-zinc-700 bg-zinc-900 active:bg-zinc-800";
              if (answered && isKey) style = "border-emerald-500 bg-emerald-950 text-emerald-100";
              else if (answered && chosen) style = "border-rose-500 bg-rose-950 text-rose-100";
              else if (answered) style = "border-zinc-800 bg-zinc-900 text-zinc-500";
              return (
                <button
                  key={i}
                  type="button"
                  disabled={answered}
                  aria-pressed={chosen}
                  onClick={() => props.onAnswer(i)}
                  className={`min-h-14 rounded-xl border px-4 py-3 text-left text-base leading-snug ${style}`}
                >
                  {texts[i]}
                  {answered && isKey && <span className="sr-only"> (correct answer)</span>}
                  {answered && chosen && !isKey && <span className="sr-only"> (your answer, incorrect)</span>}
                </button>
              );
            })}
          </div>

          {answered && (
            <div aria-live="polite" className="mt-1 flex flex-col gap-4">
              {step.type === "hardStop" && !right && (
                <section className="rounded-2xl border border-rose-700 bg-rose-950/60 p-4">
                  <p className="font-semibold text-rose-200">{step.fail.title}</p>
                  <p className="mt-1 leading-snug text-rose-100">{step.fail.detail}</p>
                </section>
              )}
              <div className={`rounded-2xl border-l-4 bg-zinc-900 px-4 py-3 ${right ? "border-emerald-500" : "border-rose-500"}`}>
                <p className={`font-semibold ${right ? "text-emerald-400" : "text-rose-400"}`}>{right ? "Correct." : "Not quite."}</p>
                <p className="mt-1 leading-snug text-zinc-200">{cq ? cq.explanation : authored!.explanation}</p>
              </div>
              {authored && (
                <ul aria-label="Why each option" className="flex flex-col gap-2">
                  {props.order.map((i) => {
                    const o = authored.options[i];
                    const isKey = i === key;
                    return (
                      <li
                        key={i}
                        className={`rounded-xl border px-3 py-2.5 text-sm leading-snug ${isKey ? "border-emerald-800 bg-emerald-950/30" : "border-zinc-800"}`}
                      >
                        <p className={isKey ? "font-semibold text-emerald-300" : i === props.selected ? "font-semibold text-rose-300" : "text-zinc-400"}>
                          {isKey ? "✓ " : "✗ "}
                          {o.text}
                        </p>
                        <p className="mt-1 text-zinc-300">{o.why}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
              {authored && <Claims claims={authored.claims} sources={w.sources} />}
              <button type="button" onClick={props.onContinue} className={PRIMARY}>
                {step.type === "hardStop" && !right ? "Case stopped: see summary" : "Continue"}
              </button>
            </div>
          )}
        </>
      );
    }
  }
}

function TierBanner({ tier, line }: { tier: string; line: string }) {
  return (
    <p className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-snug text-zinc-300">
      <span className="block text-xs font-semibold uppercase tracking-wider text-amber-500">{tier}</span>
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
          <dd className="leading-snug text-zinc-200">{f.text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Cited claims with their evidence grade (spec: citation and grade for field and basic-medicine claims). */
function Claims({ claims, sources }: { claims: Claim[]; sources: FieldSource[] }) {
  if (claims.length === 0) return null;
  return (
    <section aria-label="Evidence" className="rounded-2xl border border-zinc-800 px-4 py-3">
      <p className={LABEL}>Evidence</p>
      <ul className="mt-2 flex flex-col gap-3 text-sm leading-snug">
        {claims.map((cl) => {
          const s = sources[cl.source];
          return (
            <li key={cl.text}>
              <span className="mr-2 inline-block rounded-md border border-zinc-600 px-1.5 text-xs font-semibold text-zinc-300">
                Grade {cl.grade}
              </span>
              <span className="text-zinc-200">{cl.text}</span>{" "}
              {s && (
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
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
    <>
      <h1 className="text-2xl font-semibold">{result.failed ? "Case stopped" : "Walkthrough complete"}</h1>
      {result.failed && hardStop?.type === "hardStop" && (
        <section className="rounded-2xl border border-rose-700 bg-rose-950/60 p-4">
          <p className="font-semibold text-rose-200">{hardStop.fail.title}</p>
          <p className="mt-1 leading-snug text-rose-100">{hardStop.fail.detail}</p>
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

      <FilmViewer key={`${c.id}-summary`} films={films} initialIndex={first} credits={credits} withPins withCredits />
      {teaching && c.reveal.teachingImage && (
        <section aria-label={c.reveal.teachingImage.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">{c.reveal.teachingImage.label}</h3>
          <p className="leading-snug text-zinc-300">{c.reveal.teachingImage.caption}</p>
          <FilmViewer key={`${c.id}-teaching`} films={[teaching]} credits={credits} withCredits />
        </section>
      )}

      <section className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Pearl</p>
        <p className="mt-1 text-lg font-medium leading-snug">{w.summary.pearl}</p>
      </section>

      {contrast && <ContrastCard line={contrast} />}

      <section>
        <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Science card</h3>
        <dl className="mt-2 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
          {SCIENCE_ROWS.map((r) => (
            <div key={r.key} className="px-4 py-3">
              <dt className={LABEL}>{r.label}</dt>
              <dd className="mt-1 leading-snug text-zinc-200">{c.reveal.scienceCard[r.key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      {fieldAsked && w.summary.fieldNotes && (
        <section aria-label="Field notes">
          <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Field notes</h3>
          <dl className="mt-2 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
            <div className="px-4 py-3">
              <dt className={LABEL}>What changes</dt>
              <dd className="mt-1 leading-snug text-zinc-200">{w.summary.fieldNotes.changes}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className={LABEL}>What does not</dt>
              <dd className="mt-1 leading-snug text-zinc-200">{w.summary.fieldNotes.unchanged}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-rose-400">Transfer trigger</dt>
              <dd className="mt-1 leading-snug text-zinc-200">{w.summary.fieldNotes.transferTrigger}</dd>
            </div>
          </dl>
        </section>
      )}

      <details className="rounded-2xl border border-zinc-800 px-4 py-3">
        <summary className="min-h-8 cursor-pointer text-sm text-zinc-400">Sources ({sources.length})</summary>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky-400 underline">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </details>

      <button type="button" onClick={props.onRestart} className={PRIMARY}>
        Walk through again
      </button>
      <Link
        href="/walkthrough"
        className="flex min-h-14 items-center justify-center rounded-2xl border border-zinc-700 text-lg font-medium active:bg-zinc-900"
      >
        All walkthroughs
      </Link>
    </>
  );
}
