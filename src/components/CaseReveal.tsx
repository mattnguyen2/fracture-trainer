"use client";

import Link from "next/link";
import { useState } from "react";
import { AnatomyButton } from "@/components/AnatomyButton";
import { CaseSplit } from "@/components/CaseSplit";
import { FilmViewer } from "@/components/FilmViewer";
import { Icon } from "@/components/Icon";
import { ResultRows } from "@/components/ResultRows";
import { Sources } from "@/components/Sources";
import { TrustFooter } from "@/components/TrustFooter";
import { askedQuestions, contrastLine, schedulerCorrect, stepLabel, type DecideMode } from "@/lib/field";
import { teachingFilmFor, type Film } from "@/lib/films";
import { MAX_CASE_POINTS, scoreCase } from "@/lib/scoring";
import { isNormalCase } from "@/lib/mixedPack";
import { tapResult, type LockedTap } from "@/lib/tapGrade";
import type { Case, Distractor, FieldVariant, ScienceCard } from "@/lib/types";

export const SCIENCE_ROWS: { key: keyof ScienceCard; label: string }[] = [
  { key: "mechanism", label: "Mechanism" },
  { key: "stability", label: "Stability" },
  { key: "bloodSupply", label: "Blood supply" },
  { key: "healing", label: "Healing" },
  { key: "missRisk", label: "Miss risk" },
];

const PRIMARY =
  "press flex min-h-14 items-center justify-center rounded-card bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press";

const LABEL = "text-sm font-semibold text-muted";

/**
 * The teaching reveal (specs/case-flow.md §2.3): annotated film with its credit (credits show
 * here and nowhere earlier), the optional teaching image from another patient (shown here and
 * nowhere earlier), then key info, attending tip, explanations and why each other option is wrong
 * for cases that carry them (specs/case-template.md §6), pearl, science card, sources. Shared by
 * Learn, the Rounds case review and Browse.
 *
 * answers: authored-order answer per question, null = not asked (locate in Rounds).
 * Omit answers for study mode (Browse): each question's key and explanation are listed instead.
 * mode: the decide mode the case was asked in (Learn, Rounds). Field and paired add the Field notes card;
 * paired also adds the contrast line. Omitted = standard (Browse).
 */
export function CaseReveal({
  c,
  answers,
  mode = "standard",
  films,
  first,
  tap,
  credits,
  onContinue,
  continueHref,
  continueLabel = "Continue",
}: {
  c: Case;
  answers?: (number | null)[];
  mode?: DecideMode;
  films: Film[];
  first: number;
  /** Learn, packs with the tap step: the learner's answer to the film, graded here. */
  tap?: LockedTap | null;
  credits: Record<string, string>;
  onContinue?: () => void;
  /** Render Continue as a link instead of a button. */
  continueHref?: string;
  continueLabel?: string;
}) {
  const read = tap ? tapResult(films, tap, isNormalCase(c)) : null;
  const teaching = teachingFilmFor(c);
  const fieldVariant = mode !== "standard" ? c.fieldVariant : undefined;
  const contrast = mode === "paired" ? contrastLine(c) : null;
  const askedMode = fieldVariant ? mode : "standard";
  // Cases written before these fields keep the older reveal.
  const detailed = c.questions.some((q) => q.distractors?.length);
  return (
    <CaseSplit
      before={
        <>
      {answers ? (
        <AnswerRows c={c} answers={answers} mode={askedMode} />
      ) : (
        <h2 className="text-2xl font-semibold">{c.classificationSystem}</h2>
      )}
      {!answers && !detailed && <Explanations c={c} mode={askedMode} withPrompts />}

      {read && (
        <section className="rounded-card border border-line bg-surface p-4">
          <h3 className={LABEL}>{read.heading}</h3>
          <p className={`mt-1 flex items-center gap-2 text-lg font-semibold ${read.right ? "text-correct" : "text-danger"}`}>
            <Icon name={read.right ? "check" : "x"} className="h-4 w-4 stroke-3" />
            {read.title}
          </p>
          {read.lines.map((line) => (
            <p key={line} className="mt-1 leading-snug text-ink">
              {line}
            </p>
          ))}
          <p className="mt-1 leading-snug text-muted">{read.confidence}</p>
        </section>
      )}

        </>
      }
      film={
      <FilmViewer
        key={`${c.id}-reveal`}
        films={films}
        initialIndex={read?.filmIndex ?? first}
        credits={credits}
        withPins
        withCredits
        tap={tap && tap.answer !== "no-fracture" ? tap.answer : null}
        grade={read?.grade}
      />
      }
    >

      {teaching && c.reveal.teachingImage && (
        <section aria-label={c.reveal.teachingImage.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-muted">{c.reveal.teachingImage.label}</h3>
          <p className="leading-snug text-ink">{c.reveal.teachingImage.caption}</p>
          <FilmViewer key={`${c.id}-teaching`} films={[teaching]} credits={credits} withCredits />
        </section>
      )}

      {c.keyInfo?.length ? <KeyInfo history={c.history} pieces={c.keyInfo} /> : null}

      {c.reveal.attendingTip && (
        <section className="rounded-card border border-line bg-surface p-4">
          <h3 className={LABEL}>Attending tip</h3>
          <p className="mt-1 text-lg leading-snug">{c.reveal.attendingTip}</p>
        </section>
      )}

      {detailed && <Explanations c={c} mode={askedMode} withPrompts={!answers} />}

      <section data-flip className="rounded-card border border-accent/60 bg-accent/10 p-4">
        <p className="text-sm font-semibold text-accent">Pearl</p>
        <p className="mt-1 text-lg font-medium leading-snug">{c.reveal.pearl}</p>
      </section>

      {contrast && <ContrastCard line={contrast} />}

      <AnatomyButton pack={c.pack} credits={credits} />

      <section>
        <h3 className="text-sm font-semibold text-muted">Science card</h3>
        <dl className="mt-2 divide-y divide-line rounded-card border border-line">
          {SCIENCE_ROWS.map((r) => (
            <div key={r.key} className="px-4 py-3">
              <dt className="text-sm font-semibold text-muted">{r.label}</dt>
              <dd className="mt-1 leading-snug text-ink">{c.reveal.scienceCard[r.key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      {fieldVariant && <FieldNotes v={fieldVariant} />}

      <TrustFooter caseId={c.id} sources={c.sources} hasFilm={films.some((f) => !f.noFilm && !f.pending)} />

      {continueHref ? (
        <Link href={continueHref} data-go className={PRIMARY}>
          {continueLabel}
        </Link>
      ) : onContinue ? (
        <button type="button" data-go onClick={onContinue} className={PRIMARY}>
          {continueLabel}
        </button>
      ) : null}
    </CaseSplit>
  );
}

/** Mixed (paired) contrast line, labeled so it reads as its own lesson next to the pearl. */
export function ContrastCard({ line }: { line: string }) {
  return (
    <section aria-label="Setting contrast" className="rounded-card border border-line bg-surface px-4 py-3">
      <p className="text-sm font-semibold text-muted">Standard clinical vs rural</p>
      <p className="mt-1 leading-snug text-ink">{line}</p>
    </section>
  );
}

function AnswerRows({ c, answers, mode }: { c: Case; answers: (number | null)[]; mode: DecideMode }) {
  const questions = askedQuestions(c, mode);
  const right = questions.map((q, i) => answers[i] === q.correctIndex);
  const asked = answers.map((a) => a !== null);
  // Points only mean something for a full Learn attempt; a Rounds review skipped locate.
  // Paired: decide earns its points only when both decide answers are right.
  const points = asked.every(Boolean) ? scoreCase(schedulerCorrect(mode, right)).points : null;
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl font-semibold">{c.classificationSystem}</h2>
        {points !== null && (
          <span className="shrink-0 tabular-nums text-muted">
            {points}/{MAX_CASE_POINTS} pts
          </span>
        )}
      </div>
      <ResultRows
        rows={questions.map((q, i) => ({
          label: stepLabel(mode, i),
          answer: q.options[q.correctIndex],
          right: asked[i] ? right[i] : null,
        }))}
      />
    </>
  );
}

/** The history with its deciding words marked. */
export function KeyInfo({ history, pieces }: { history: string; pieces: string[] }) {
  // Longest first, so a piece that starts another one does not cut it short.
  const escaped = pieces.filter(Boolean).sort((a, b) => b.length - a.length).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Splitting on one capture group puts the matches at the odd indexes.
  const parts = history.split(new RegExp(`(${escaped.join("|")})`));
  return (
    <section className="rounded-card border border-line bg-surface p-4">
      <h3 className={LABEL}>Key info</h3>
      <p className="mt-1 leading-relaxed text-ink">
        {parts.map((t, i) =>
          i % 2 ? (
            <mark key={i} className="box-decoration-clone rounded-tag bg-accent/25 px-0.5 font-semibold text-ink">
              {t}
            </mark>
          ) : (
            t
          ),
        )}
      </p>
    </section>
  );
}

/** Each asked question's key and explanation, then why each other option is wrong when the case says. */
function Explanations({ c, mode, withPrompts }: { c: Case; mode: DecideMode; withPrompts: boolean }) {
  return (
    <ol className="flex flex-col gap-3">
      {askedQuestions(c, mode).map((q, i) => {
        return (
          <li key={i} className="rounded-card border border-line p-4">
            <p className={LABEL}>{stepLabel(mode, i)}</p>
            {withPrompts && <p className="mt-1 text-sm text-muted">{q.prompt}</p>}
            <p className="mt-2 font-semibold text-correct">{q.options[q.correctIndex]}</p>
            <p className="mt-2 leading-snug text-ink">{q.explanation}</p>
            {q.distractors?.length ? <Rationale key={`${c.id}:${i}`} id={`${c.id}:${i}`} items={q.distractors} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

/** Lists the learner opened, as "case id:question". Kept until the app reloads, so another case always starts closed. */
const openLists = new Set<string>();

/** Closed until tapped. The whole 44px row opens it. */
function Rationale({ id, items }: { id: string; items: Distractor[] }) {
  const [startOpen] = useState(() => openLists.has(id));
  return (
    <details
      open={startOpen}
      onToggle={(e) => {
        if (e.currentTarget.open) openLists.add(id);
        else openLists.delete(id);
      }}
      className="group mt-4 border-t border-line"
    >
      <summary className="-mb-2 flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <h4 className={LABEL}>Why not the others</h4>
        <Icon name="chevron-down" className="h-5 w-5 text-muted group-open:rotate-180" />
      </summary>
      <dl className="mt-3 flex flex-col gap-3">
        {items.map((d) => (
          <div key={d.option}>
            <dt className="font-medium leading-snug text-ink">{d.option}</dt>
            <dd className="mt-0.5 leading-snug text-muted">
              {d.error}. {d.why}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

const FIELD_ROWS: { key: "changes" | "unchanged" | "transferTrigger"; label: string }[] = [
  { key: "changes", label: "What changes" },
  { key: "unchanged", label: "What does not" },
  { key: "transferTrigger", label: "Transfer trigger" },
];

/** Field notes card (specs/underserved-field-setting.md): shown only after a field Q3. */
function FieldNotes({ v }: { v: FieldVariant }) {
  const n = v.fieldNotes;
  const cite = v.sources[n.evidenceSource];
  return (
    <section aria-label="Field notes">
      <h3 className="text-sm font-semibold text-muted">Field notes</h3>
      <dl className="mt-2 divide-y divide-line rounded-card border border-line">
        <div className="px-4 py-3">
          <dt className="text-sm font-semibold text-muted">Setting</dt>
          <dd className="mt-1 leading-snug text-ink">{v.setting}</dd>
        </div>
        {FIELD_ROWS.slice(0, 2).map((r) => (
          <div key={r.key} className="px-4 py-3">
            <dt className="text-sm font-semibold text-muted">{r.label}</dt>
            <dd className="mt-1 leading-snug text-ink">{n[r.key]}</dd>
          </div>
        ))}
        <div className="px-4 py-3">
          <dt className="text-sm font-semibold text-muted">
            Evidence <span className="normal-case text-muted">· grade {v.evidenceGrade}</span>
          </dt>
          <dd className="mt-1 leading-snug text-ink">
            {n.evidence}{" "}
            {cite && (
              <a href={cite.url} target="_blank" rel="noopener noreferrer" className="break-words text-sky underline">
                {cite.label}
              </a>
            )}
          </dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-sm font-semibold text-danger">{FIELD_ROWS[2].label}</dt>
          <dd className="mt-1 leading-snug text-ink">{n.transferTrigger}</dd>
        </div>
      </dl>
      {v.sources.length > 1 && (
        <Sources title="Field sources" sources={v.sources} className="mt-2" />
      )}
    </section>
  );
}
