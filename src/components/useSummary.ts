"use client";

import { useLayoutEffect, useState } from "react";
import { summarize, type CaseSummary, type PackSummary, type Summary } from "@/lib/dashboard";
import { easternDay } from "@/lib/dates";
import { readProgress } from "@/lib/storage";

/**
 * Progress summary for the home screen and dashboard. Null until mounted: progress lives in
 * localStorage and "today" is read from the clock, neither of which exists at build time.
 * Read before the first paint after a navigation, so only a first load ever shows the skeleton.
 * Re-reads when the tab becomes visible again (e.g. after finishing a set in another tab).
 */
export function useSummary(cases: CaseSummary[], packs: PackSummary[]): Summary | null {
  const [summary, setSummary] = useState<Summary | null>(null);
  useLayoutEffect(() => {
    const refresh = () => setSummary(summarize(cases, packs, readProgress(), easternDay(new Date())));
    refresh();
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", refresh);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", refresh);
    };
  }, [cases, packs]);
  return summary;
}
