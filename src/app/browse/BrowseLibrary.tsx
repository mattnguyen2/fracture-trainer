"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { SharedTarget } from "@/components/Motion";
import { browseHref, browseItems, parsePackFilter, studyHref, type BrowseItem, type CaseStatus, type PackRef } from "@/lib/browse";
import { referenceHref } from "@/lib/reference";
import { emptyProgress, readProgress } from "@/lib/storage";
import type { Case, Progress } from "@/lib/types";

interface Props {
  cases: Case[];
  packs: PackRef[];
  references: { slug: string; title: string; system: string; pack: string }[];
}

const STATUS: Record<CaseStatus, { label: string; className: string }> = {
  new: { label: "New", className: "border-zinc-700 text-zinc-400" },
  right: { label: "Last: right", className: "border-emerald-800 text-emerald-300" },
  wrong: { label: "Last: wrong", className: "border-rose-900 text-rose-300" },
  danger: { label: "Confident and wrong", className: "border-red-800 bg-red-950/50 text-red-300" },
};

/** Browse case library: filter by pack, tap a case to study it. Static list; progress fills in after mount. */
export function BrowseLibrary({ cases, packs, references }: Props) {
  const [pack, setPack] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string and localStorage are browser-only
    setPack(parsePackFilter(window.location.search, packs.map((p) => p.id)));
    setProgress(readProgress());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per visit (and again when the route is shown again)
  }, []);

  const choose = (next: string | null) => {
    setPack(next);
    window.history.replaceState(null, "", browseHref(next));
  };

  const items = browseItems(cases, progress ?? emptyProgress(), pack);
  const shown = packs.filter((p) => !pack || p.id === pack);
  const count = (id: string | null) => cases.filter((c) => !id || c.pack === id).length;

  return (
    <main className="flex flex-col gap-5 px-4 pt-6 pb-6">
      <Link href="/" className="min-h-11 self-start py-3 text-sm text-zinc-400 underline underline-offset-2">
        Home
      </Link>
      <div>
        <SharedTarget path="/browse" className="w-fit text-sm font-medium uppercase tracking-widest text-amber-500">
          Browse
        </SharedTarget>
        <h1 className="mt-1 text-2xl font-semibold leading-tight">References and every case.</h1>
      </div>

      <section aria-labelledby="references">
        <h2 id="references" className="text-sm font-medium uppercase tracking-wider text-zinc-500">
          Classification references
        </h2>
        <ul className="mt-2 grid gap-2">
          {references.map((r) => (
            <li key={r.slug}>
              <Link
                href={referenceHref(r.slug)}
                className="press flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-zinc-700 px-4 py-2 active:bg-zinc-900"
              >
                <span>
                  <span className="font-medium">{r.system}</span>
                  <span className="block text-sm text-zinc-400">Criteria, pearls, pitfalls, sources</span>
                </span>
                <span aria-hidden className="text-xl text-amber-500">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div>
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Cases</h2>
        <p className="mt-1 text-zinc-400">
          Tap a case to study the film, then reveal the answers, science card and pearl. Studying here does not
          count as an attempt.
        </p>
      </div>

      <div role="group" aria-label="Filter by pack" className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1">
        {[null, ...packs.map((p) => p.id)].map((id) => {
          const p = packs.find((x) => x.id === id);
          const on = pack === id;
          return (
            <button
              key={id ?? "all"}
              type="button"
              aria-pressed={on}
              onClick={() => choose(id)}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${
                on ? "border-amber-500 bg-amber-500 font-semibold text-zinc-950" : "border-zinc-700 bg-zinc-900 text-zinc-200"
              }`}
            >
              {p ? p.title : "All"} <span className={on ? "text-zinc-800" : "text-zinc-500"}>{count(id)}</span>
            </button>
          );
        })}
      </div>

      {shown.map((p) => {
        const list = items.filter((i) => i.pack === p.id);
        if (list.length === 0) return null;
        return (
          <section key={p.id} aria-labelledby={`pack-${p.id}`}>
            <h2 id={`pack-${p.id}`} className="text-sm font-medium uppercase tracking-wider text-zinc-500">
              {p.title} <span className="normal-case tracking-normal text-zinc-600">· {p.system}</span>
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {list.map((item) => (
                <CaseRow key={item.id} item={item} showStatus={progress !== null} />
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

function CaseRow({ item, showStatus }: { item: BrowseItem; showStatus: boolean }) {
  const s = STATUS[item.status];
  return (
    <li>
      <Link
        href={studyHref(item.id)}
        className="press flex min-h-16 flex-col gap-2 rounded-2xl border border-zinc-800 px-4 py-3 active:bg-zinc-900"
      >
        <span className="leading-snug text-zinc-100">{item.teaser}</span>
        <span className="flex flex-wrap items-center gap-2 text-xs">
          <Difficulty level={item.difficulty} />
          {showStatus && <span className={`rounded-full border px-2 py-0.5 ${s.className}`}>{s.label}</span>}
          {item.pendingImage && (
            <span className="rounded-full border border-dashed border-zinc-700 px-2 py-0.5 text-zinc-500">Image pending</span>
          )}
        </span>
      </Link>
    </li>
  );
}

const DIFFICULTY = ["", "Obvious", "Standard", "Subtle"];

function Difficulty({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="flex items-center gap-1 text-zinc-400" aria-label={`Difficulty: ${DIFFICULTY[level]}`}>
      {[1, 2, 3].map((n) => (
        <span key={n} aria-hidden className={`h-1.5 w-3 rounded-full ${n <= level ? "bg-amber-500" : "bg-zinc-700"}`} />
      ))}
      <span aria-hidden className="ml-1">{DIFFICULTY[level]}</span>
    </span>
  );
}
