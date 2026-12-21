"use client";

/** Field setting on/off switch (specs/underserved-field-setting.md Phase 1). Off by default. */
export function FieldToggle({ on, onChange, note }: { on: boolean; onChange: (on: boolean) => void; note?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-zinc-800 px-4 py-3 text-left active:bg-zinc-900"
      >
        <span className="min-w-0">
          <span className="block font-medium">Field setting</span>
          <span className="block text-sm text-zinc-400">
            Decide with limited resources: no CT, no orthopedist nearby, transfer hours away.
          </span>
        </span>
        <span
          aria-hidden
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-amber-500" : "bg-zinc-700"}`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-zinc-950 transition-all ${on ? "left-6" : "left-1"}`}
          />
        </span>
      </button>
      {note && <p className="px-1 text-sm text-zinc-500">{note}</p>}
    </div>
  );
}
