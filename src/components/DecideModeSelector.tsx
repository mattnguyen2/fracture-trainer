"use client";

import { SETTING_LABEL, SETTING_ORDER, type DecideMode } from "@/lib/field";

const HELP: Record<DecideMode, string> = {
  standard: "Decide as in a fully equipped hospital.",
  field: "Decide with the resources a rural tier actually has: no CT, often no X-ray, transfer hours away.",
  paired: "Decide twice: standard clinical, then rural. Same injury, compare the answers.",
};

/**
 * Setting choice (specs/walkthrough.md): Standard clinical / Rural / Mixed, chosen in Settings
 * before a case. Maps onto the Paired Decide modes (standard / field / paired). Mixed is the default.
 */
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
      <div role="radiogroup" aria-label="Setting" className="grid grid-cols-3 gap-1 rounded-2xl border border-zinc-800 p-1">
        {SETTING_ORDER.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => onChange(m)}
            className={`flex min-h-14 items-center justify-center rounded-xl px-1 text-center text-base font-medium leading-tight ${
              mode === m ? "bg-amber-500 text-zinc-950" : "text-zinc-300 active:bg-zinc-900"
            }`}
          >
            {SETTING_LABEL[m]}
          </button>
        ))}
      </div>
      <p className="text-zinc-200 leading-snug" aria-live="polite">
        {HELP[mode]}
      </p>
      {note && <p className="text-sm leading-snug text-zinc-500">{note}</p>}
    </div>
  );
}
