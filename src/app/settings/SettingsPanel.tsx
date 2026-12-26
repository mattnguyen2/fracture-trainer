"use client";

import Link from "next/link";
import { TopBar } from "@/components/Menu";
import { useEffect, useRef, useState } from "react";
import { AnatomyOffline } from "@/components/AnatomyOffline";
import { DecideModeSelector } from "@/components/DecideModeSelector";
import { localDay } from "@/lib/dates";
import { decideModeOf, DEFAULT_DECIDE_MODE, withDecideMode } from "@/lib/field";
import { exportFileName, exportProgress, parseImport, readProgress, writeProgress } from "@/lib/storage";
import type { Progress } from "@/lib/types";

type Pending = { progress: Progress; cases: number; dropped: number; fileName: string };

const attempted = (p: Progress) => Object.values(p.cases).filter((c) => c.attempts > 0).length;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Settings (specs/case-flow.md §7): export / import progress. Progress never leaves the device unless exported. */
export function SettingsPanel({ caseIds, models }: { caseIds: string[]; models: { src: string; bytes: number }[] }) {
  const [current, setCurrent] = useState<Progress | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is browser-only
    setCurrent(readProgress());
  }, []);

  const doExport = () => {
    const progress = readProgress();
    const text = exportProgress(progress, new Date().toISOString());
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName(localDay(new Date()));
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setError(null);
    setStatus(`Exported ${plural(attempted(progress), "case")} and your streak.`);
  };

  const onFile = async (file: File | undefined) => {
    setStatus(null);
    setPending(null);
    if (!file) return;
    const result = parseImport(await file.text(), new Set(caseIds));
    if (fileRef.current) fileRef.current.value = ""; // picking the same file again re-triggers
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setPending({ progress: result.progress, cases: result.cases, dropped: result.dropped, fileName: file.name });
  };

  const confirmImport = () => {
    if (!pending) return;
    if (!writeProgress(pending.progress)) {
      setError("The import could not be saved in this browser. Nothing was replaced.");
      setPending(null);
      return;
    }
    setCurrent(pending.progress);
    setStatus(
      `Imported ${plural(pending.cases, "case")}.` +
        (pending.dropped ? ` ${plural(pending.dropped, "entry")} skipped (not in this version of the app).` : ""),
    );
    setPending(null);
  };

  return (
    <main className="flex flex-col gap-6 px-4 pt-4 pb-6">
      <TopBar>
        <Link href="/" className="min-h-11 py-3 text-sm text-muted underline underline-offset-2">
          Home
        </Link>
      </TopBar>
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section aria-labelledby="setting-title" className="flex flex-col gap-3 rounded-2xl border border-line p-4">
        <div>
          <h2 id="setting-title" className="text-sm font-medium uppercase tracking-wider text-muted">
            Setting
          </h2>
          <p className="mt-1 text-sm leading-snug text-muted">Choose before a case.</p>
        </div>
        <DecideModeSelector
          mode={current ? decideModeOf(current) : DEFAULT_DECIDE_MODE}
          onChange={(mode) => {
            const progress = withDecideMode(readProgress(), mode);
            writeProgress(progress);
            setCurrent(progress);
          }}
          note="Applies to Learn, daily sets and Walkthrough management questions, for cases with a rural version; the others use standard clinical questions. Locate and classify never change."
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Your progress</h2>
        <p className="text-ink">
          Progress lives only in this browser. No account, and your answers are never sent anywhere. Export a copy to
          back it up or move it to another device.
        </p>
        <p className="rounded-2xl border border-line px-4 py-3 text-ink" aria-live="polite">
          {current
            ? `${plural(attempted(current), "case")} attempted · streak ${plural(current.streak.count, "day")}`
            : "\u00a0"}
        </p>
        <button
          type="button"
          onClick={doExport}
          className="press min-h-14 rounded-2xl bg-primary px-6 text-lg font-semibold text-on-primary active:bg-primary-press"
        >
          Export progress
        </button>

        <label className="press flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border border-line text-lg font-medium active:bg-raised has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
          Import progress
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>

        {error && (
          <p role="alert" className="rounded-2xl border border-danger/50 bg-danger/15 px-4 py-3 text-danger">
            {error}
          </p>
        )}

        {pending && current && (
          <div role="alertdialog" aria-labelledby="import-title" className="flex flex-col gap-3 rounded-2xl border border-accent/60 bg-accent/10 p-4">
            <p id="import-title" className="font-semibold">
              Replace progress in this browser?
            </p>
            <p className="text-sm text-ink [overflow-wrap:anywhere]">
              {pending.fileName}: {plural(attempted(pending.progress), "case")} attempted, streak{" "}
              {plural(pending.progress.streak.count, "day")}.
              {pending.dropped > 0 && ` ${plural(pending.dropped, "entry")} will be skipped (not in this version).`}
            </p>
            <p className="text-sm text-ink">
              This replaces what is here now ({plural(attempted(current), "case")}, streak{" "}
              {plural(current.streak.count, "day")}). Export first if you want to keep it.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="press min-h-12 rounded-xl border border-line font-medium active:bg-raised"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="press min-h-12 rounded-xl bg-primary font-semibold text-on-primary active:bg-primary-press"
              >
                Replace
              </button>
            </div>
          </div>
        )}

        <p aria-live="polite" className="min-h-5 text-sm text-primary">
          {status}
        </p>
      </section>

      <AnatomyOffline models={models} />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Privacy</h2>
        <p className="text-ink">
          We use Vercel Web Analytics to count which pages are opened. It sets no cookies. It sees the page address,
          the site that linked here, your device and browser type, and your rough location, down to the city. It tells
          visits apart with a temporary code that Vercel discards after 24 hours. It never sees your answers, scores or
          streak.
        </p>
      </section>
    </main>
  );
}
