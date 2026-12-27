"use client";

// Small presentational pieces shared by the home screen, dashboard and sessions.

import { Icon } from "@/components/Icon";
import { BarFill } from "@/components/Motion";
import type { TypeRow } from "@/lib/dashboard";
import { MIN_ATTEMPTS_FOR_PERCENT } from "@/lib/dashboard";

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

/** Grows from its last value. `slim`: the session progress line under a header. */
export function Bar({ value, label, slim = false }: { value: number; label: string; slim?: boolean }) {
  return (
    <div
      className={`overflow-hidden rounded-full bg-raised ${slim ? "h-1" : "h-3"}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <BarFill value={Math.min(1, value)} tone={slim ? "bg-ink" : "bg-correct"} />
    </div>
  );
}

/** Mastery bar for one fracture type. Below the attempt minimum it fills one step per attempt instead: progress toward a score, not a score. */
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
        <span className={scored ? "font-medium text-ink" : "text-muted"}>{right}</span>
      </div>
      <div className="mt-1.5">
        {scored ? (
          <Bar value={row.accuracy!} label={`${row.label} accuracy`} />
        ) : (
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: MIN_ATTEMPTS_FOR_PERCENT }, (_, i) => (
              <span key={i} className={`h-3 flex-1 rounded-full ${i < row.attempts ? "bg-muted" : "bg-raised"}`} />
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

export function Flame({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-6 w-6 ${lit ? "text-accent" : "text-muted"}`} aria-hidden>
      <path
        fill="currentColor"
        d="M12 2c.6 3.2-1.2 5-2.7 6.7C7.8 10.3 6.5 12 6.5 14.5A5.5 5.5 0 0 0 12 20a5.5 5.5 0 0 0 5.5-5.5c0-2.2-1-3.9-2.2-5.2.1 1.5-.4 2.7-1.5 3.3.3-3.4-.6-7.3-1.8-10.6Z"
      />
    </svg>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold text-muted">{children}</h2>;
}

/** A list with nothing in it. `good`: empty is the goal. */
export function EmptyNote({ children, good = false }: { children: React.ReactNode; good?: boolean }) {
  return (
    <p className="mt-3 flex items-center gap-2 rounded-card bg-surface p-4 text-muted">
      {good && <Icon name="check" className="h-5 w-5 stroke-3 text-correct" />}
      {children}
    </p>
  );
}
