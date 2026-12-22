"use client";

// Small presentational pieces shared by the home screen, dashboard and sessions.

import { useRef } from "react";
import type { TypeRow } from "@/lib/dashboard";
import { MIN_ATTEMPTS_FOR_PERCENT } from "@/lib/dashboard";
import { useBarGrow } from "@/lib/motion";

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

/** Grows from its last value. `slim`: the session progress line under a header. */
export function Bar({ value, label, slim = false }: { value: number; label: string; slim?: boolean }) {
  const fill = useRef<HTMLDivElement>(null);
  const shown = Math.min(1, value);
  useBarGrow(fill, shown);
  return (
    <div
      className={`overflow-hidden rounded-full bg-zinc-800 ${slim ? "h-1" : "h-2"}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <div ref={fill} className="h-full rounded-full bg-amber-500" style={{ width: `${shown * 100}%` }} />
    </div>
  );
}

/** Accuracy bar for one fracture type. Below the attempt minimum, shows progress toward a score instead. */
export function TypeAccuracy({ row, compact = false }: { row: TypeRow; compact?: boolean }) {
  const scored = row.accuracy !== null;
  const right = scored
    ? pct(row.accuracy!)
    : row.attempts === 0
      ? "Not started"
      : `${row.attempts}/${MIN_ATTEMPTS_FOR_PERCENT} to score`;
  return (
    <li>
      <div className={`flex justify-between ${compact ? "text-sm" : "text-base"}`}>
        <span>{row.label}</span>
        <span className={scored ? "font-medium text-zinc-100" : "text-zinc-500"}>{right}</span>
      </div>
      <div className="mt-1.5">
        {scored ? (
          <Bar value={row.accuracy!} label={`${row.label} accuracy`} />
        ) : (
          <div className="h-2 rounded-full border border-dashed border-zinc-700" aria-hidden />
        )}
      </div>
    </li>
  );
}

export function Flame({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-6 w-6 ${lit ? "text-amber-500" : "text-zinc-600"}`} aria-hidden>
      <path
        fill="currentColor"
        d="M12 2c.6 3.2-1.2 5-2.7 6.7C7.8 10.3 6.5 12 6.5 14.5A5.5 5.5 0 0 0 12 20a5.5 5.5 0 0 0 5.5-5.5c0-2.2-1-3.9-2.2-5.2.1 1.5-.4 2.7-1.5 3.3.3-3.4-.6-7.3-1.8-10.6Z"
      />
    </svg>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-400">{children}</h2>;
}
