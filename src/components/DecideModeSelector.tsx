"use client";

import { DECIDE_MODES, type DecideMode } from "@/lib/field";

const LABEL: Record<DecideMode, string> = { standard: "Standard", paired: "Paired", field: "Field" };
const HELP: Record<DecideMode, string> = {
  standard: "Decide as in a fully equipped hospital.",
  paired: "Decide twice: standard, then with limited resources. Same injury, compare the answers.",
  field: "Decide with limited resources only: no CT, no orthopedist nearby, transfer hours away.",
};

/** Decide mode choice (specs/paired-decide.md): Standard / Paired / Field. Paired is the default. */
export function DecideModeSelector({
  mode,
  onChange,
  note,
}: {
  mode: DecideMode;
  onChange: (mode: DecideMode) => void;
  note?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Decide mode" className="grid grid-cols-3 gap-1 rounded-2xl border border-zinc-800 p-1">
        {DECIDE_MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => onChange(m)}
            className={`min-h-12 rounded-xl text-base font-medium ${
              mode === m ? "bg-amber-500 text-zinc-950" : "text-zinc-300 active:bg-zinc-900"
            }`}
          >
            {LABEL[m]}
          </button>
        ))}
      </div>
      <p className="px-1 text-sm text-zinc-400">{HELP[mode]}</p>
      {note && <p className="px-1 text-sm text-zinc-500">{note}</p>}
    </div>
  );
}
