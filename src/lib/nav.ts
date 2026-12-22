// Menu drawer entries and the home streak pill's wording. Pure, so Vitest covers both directly.

/** Drawer links, in order. */
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Progress" },
  { href: "/settings", label: "Settings" },
  { href: "/attribution", label: "Credits" },
] as const;

/** What the streak pill says. `streak` is the scheduler's count for today; `doneToday`: today's set is finished. */
export function streakPill(streak: number, doneToday: boolean): { label: string; cue: string | null } {
  if (streak <= 0) return { label: "Start your streak", cue: null };
  return { label: `${streak}-day streak`, cue: doneToday ? null : "keep it going" };
}
