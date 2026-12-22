import Link from "next/link";
import { SETTING_LABEL, type DecideMode } from "@/lib/field";

/**
 * The learner's setting (Standard clinical / Rural / Mixed), shown in one place on every screen that
 * starts a case or a round: at the top, under the header, before the case. Changed only in Settings.
 */
export function SettingLine({ mode, note }: { mode: DecideMode; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-zinc-800 px-4 py-1 text-sm">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="text-zinc-400">
          Setting <span className="font-medium text-zinc-100">{SETTING_LABEL[mode]}</span>
        </span>
        <Link href="/settings" className="shrink-0 py-3 text-zinc-300 underline underline-offset-2">
          Change in Settings
        </Link>
      </div>
      {note && <p className="pb-1 leading-snug text-zinc-500">{note}</p>}
    </div>
  );
}

/** The rural scenario, shown above a rural decide question. */
export function RuralSetting({ setting }: { setting: string }) {
  return (
    <p className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-snug text-zinc-300">
      <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">Rural setting</span>
      {setting}
    </p>
  );
}
