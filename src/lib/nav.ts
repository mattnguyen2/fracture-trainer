// Menu drawer entries and the home streak pill's wording. Pure, so Vitest covers both directly.

/** Drawer links, in order. `gold` marks the 3D mode, like its card on home. */
export const NAV_LINKS: { href: string; label: string; gold?: boolean }[] = [
  { href: "/", label: "Home" },
  { href: "/anatomy", label: "3D Identifier", gold: true },
  { href: "/dashboard", label: "Progress" },
  { href: "/settings", label: "Settings" },
  { href: "/attribution", label: "Credits" },
];

/** What the streak pill says. `streak` is the scheduler's count for today; `doneToday`: today's set is finished. */
export function streakPill(streak: number, doneToday: boolean): { label: string; cue: string | null } {
  if (streak <= 0) return { label: "Start your streak", cue: null };
  return { label: `${streak}-day streak`, cue: doneToday ? null : "keep it going" };
}
