import Link from "next/link";
import { SETTING_LABEL, type DecideMode } from "@/lib/field";

/**
 * The learner's setting (Standard clinical / Rural / Mixed), shown in one place on every screen that
 * starts a case or a round: at the top, under the header, before the case. Changed only in Settings.
 */
export function SettingLine({ mode, note }: { mode: DecideMode; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line px-4 py-1 text-sm">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="text-muted">
          Setting <span className="font-medium text-ink">{SETTING_LABEL[mode]}</span>
        </span>
        <Link href="/settings" className="shrink-0 py-3 text-ink underline underline-offset-2">
          Change in Settings
        </Link>
      </div>
      {note && <p className="pb-1 leading-snug text-muted">{note}</p>}
    </div>
  );
}

/** The rural scenario, shown above a rural decide question. */
export function RuralSetting({ setting }: { setting: string }) {
  return (
    <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-snug text-ink">
      <span className="block text-xs font-semibold uppercase tracking-wider text-muted">Rural setting</span>
      {setting}
    </p>
  );
}
