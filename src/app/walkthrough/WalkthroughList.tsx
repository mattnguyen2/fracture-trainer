"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DEFAULT_DECIDE_MODE, decideModeOf, SETTING_LABEL, type DecideMode } from "@/lib/field";
import { readProgress } from "@/lib/storage";
import type { CaseProgress } from "@/lib/types";
import type { Track } from "@/lib/walkthrough";

export interface WalkthroughCard {
  id: string;
  href: string;
  title: string;
  /** Tier where the patient presents. */
  tier: string;
  density: "sparse" | "moderate" | "rich";
  tracks: Track[];
}

const DENSITY: Record<WalkthroughCard["density"], string> = {
  sparse: "Little information",
  moderate: "Some information",
  rich: "Full workup",
};

/** What management questions this walkthrough asks under the learner's setting. */
function trackNote(tracks: Track[], mode: DecideMode): string {
  if (tracks.length === 1) return tracks[0] === "field" ? "Rural management" : "Standard clinical management";
  if (mode === "standard") return "Standard clinical management";
  if (mode === "field") return "Rural management";
  return "Standard clinical, then rural management";
}

/** Walkthrough index (specs/walkthrough.md). The setting comes from Settings, chosen before a case. */
export function WalkthroughList({ cards }: { cards: WalkthroughCard[] }) {
  const [mode, setMode] = useState<DecideMode>(DEFAULT_DECIDE_MODE);
  const [done, setDone] = useState<Record<string, CaseProgress>>({});
  useEffect(() => {
    const p = readProgress();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is browser-only
    setMode(decideModeOf(p));
    setDone(p.walkthroughs ?? {});
  }, []);

  return (
    <main className="flex flex-col gap-5 px-4 pt-4 pb-6">
      <Link href="/" className="min-h-11 self-start py-3 text-sm text-zinc-400 underline underline-offset-2">
        Home
      </Link>
      <header>
        <h1 className="text-2xl font-semibold">Walkthrough</h1>
        <p className="mt-1 text-zinc-400">
          One patient from first look to outcome. Stabilize first, then the film, then the orthopaedic call, with only
          what the setting actually has.
        </p>
      </header>
      <p className="rounded-2xl border border-zinc-800 px-4 py-3 text-sm text-zinc-300">
        Setting: <span className="font-medium text-zinc-100">{SETTING_LABEL[mode]}</span> ·{" "}
        <Link href="/settings" className="underline underline-offset-2">
          Change in Settings
        </Link>
      </p>
      <ul className="flex flex-col gap-3">
        {cards.map((c) => {
          const p = done[c.id];
          return (
            <li key={c.id}>
              <Link href={c.href} className="flex min-h-20 flex-col gap-1 rounded-2xl border border-zinc-700 px-4 py-3 active:bg-zinc-900">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-medium leading-snug">{c.title}</span>
                  <span aria-hidden className="shrink-0 text-xl text-amber-500">›</span>
                </span>
                <span className="text-sm text-zinc-400">
                  {c.tier} · {DENSITY[c.density]} · {trackNote(c.tracks, mode)}
                </span>
                {p && (
                  <span className={`text-sm ${p.lastCorrect ? "text-emerald-400" : "text-rose-400"}`}>
                    Last time: {p.lastCorrect ? "all calls right" : "review due"} · {p.attempts} attempt{p.attempts === 1 ? "" : "s"}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-zinc-500">Pilot set of 3. Walkthrough results are kept apart from Learn stats.</p>
    </main>
  );
}
