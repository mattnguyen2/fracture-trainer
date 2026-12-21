"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DecideModeSelector } from "@/components/DecideModeSelector";
import { localDay } from "@/lib/dates";
import { decideModeOf, DEFAULT_DECIDE_MODE, withDecideMode } from "@/lib/field";
import { exportFileName, exportProgress, parseImport, readProgress, writeProgress } from "@/lib/storage";
import type { Progress } from "@/lib/types";

type Pending = { progress: Progress; cases: number; dropped: number; fileName: string };

const attempted = (p: Progress) => Object.values(p.cases).filter((c) => c.attempts > 0).length;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Settings (specs/case-flow.md §7): export / import progress. Progress never leaves the device unless exported. */
export function SettingsPanel({ caseIds }: { caseIds: string[] }) {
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
    writeProgress(pending.progress);
    setCurrent(pending.progress);
    setStatus(
      `Imported ${plural(pending.cases, "case")}.` +
        (pending.dropped ? ` ${plural(pending.dropped, "entry")} skipped (not in this version of the app).` : ""),
    );
    setPending(null);
  };

  return (
    <main className="flex flex-col gap-6 px-4 pt-6 pb-6">
      <Link href="/" className="min-h-11 self-start py-3 text-sm text-zinc-400 underline underline-offset-2">
        Home
      </Link>
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section aria-labelledby="setting-title" className="flex flex-col gap-3 rounded-2xl border border-zinc-800 p-4">
        <div>
          <h2 id="setting-title" className="text-sm font-medium uppercase tracking-wider text-zinc-500">
            Setting
          </h2>
          <p className="mt-1 text-sm leading-snug text-zinc-400">Choose before a case.</p>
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
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Your progress</h2>
        <p className="text-zinc-300">
          Progress lives only in this browser. No account, and your answers are never sent anywhere. Export a copy to
          back it up or move it to another device.
        </p>
        <p className="rounded-2xl border border-zinc-800 px-4 py-3 text-zinc-200" aria-live="polite">
          {current
            ? `${plural(attempted(current), "case")} attempted · streak ${plural(current.streak.count, "day")}`
            : "\u00a0"}
        </p>
        <button
          type="button"
          onClick={doExport}
          className="min-h-14 rounded-2xl bg-amber-500 px-6 text-lg font-semibold text-zinc-950 active:bg-amber-400"
        >
          Export progress
        </button>

        <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border border-zinc-700 text-lg font-medium active:bg-zinc-900 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber-500">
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
          <p role="alert" className="rounded-2xl border border-rose-900 bg-rose-950/40 px-4 py-3 text-rose-200">
            {error}
          </p>
        )}

        {pending && current && (
          <div role="alertdialog" aria-labelledby="import-title" className="flex flex-col gap-3 rounded-2xl border border-amber-500/60 bg-amber-500/10 p-4">
            <p id="import-title" className="font-semibold">
              Replace progress in this browser?
            </p>
            <p className="text-sm text-zinc-300 [overflow-wrap:anywhere]">
              {pending.fileName}: {plural(attempted(pending.progress), "case")} attempted, streak{" "}
              {plural(pending.progress.streak.count, "day")}.
              {pending.dropped > 0 && ` ${plural(pending.dropped, "entry")} will be skipped (not in this version).`}
            </p>
            <p className="text-sm text-zinc-300">
              This replaces what is here now ({plural(attempted(current), "case")}, streak{" "}
              {plural(current.streak.count, "day")}). Export first if you want to keep it.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="min-h-12 rounded-xl border border-zinc-700 font-medium active:bg-zinc-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="min-h-12 rounded-xl bg-amber-500 font-semibold text-zinc-950 active:bg-amber-400"
              >
                Replace
              </button>
            </div>
          </div>
        )}

        <p aria-live="polite" className="min-h-5 text-sm text-emerald-300">
          {status}
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Privacy</h2>
        <p className="text-zinc-300">
          We use Vercel Web Analytics to count which pages are opened. It sets no cookies. It sees the page address,
          the site that linked here, your device and browser type, and your rough location, down to the city. It tells
          visits apart with a temporary code that Vercel discards after 24 hours. It never sees your answers, scores or
          streak.
        </p>
      </section>
    </main>
  );
}
