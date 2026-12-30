// Menu entries, the modes, and the home streak pill's wording. Pure, so Vitest covers both directly.

/** Drawer links, in order. */
export const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/anatomy", label: "3D Identifier" },
  { href: "/dashboard", label: "Progress" },
  { href: "/settings", label: "Settings" },
  { href: "/attribution", label: "Credits" },
];

/** The modes, as cards on home and as links in the desktop sidebar. */
export const MODES: { name: string; blurb: string; href: string }[] = [
  { name: "Walkthrough", blurb: "One patient from first look to outcome, setting by setting", href: "/walkthrough" },
  { name: "Rounds", blurb: "10 cases, quick fire, scored at the end", href: "/rounds" },
  { name: "Browse", blurb: "Classification references and every case", href: "/browse" },
  { name: "Compare", blurb: "Two films, one question", href: "/compare" },
  { name: "3D Identifier", blurb: "The skeleton and its regions in 3D, bone by bone", href: "/anatomy" },
];

/** Desktop sidebar: home, every mode, then the drawer's other screens. */
export const SIDEBAR_LINKS: { href: string; label: string }[][] = [
  [NAV_LINKS[0], ...MODES.map((m) => ({ href: m.href, label: m.name }))],
  NAV_LINKS.slice(1).filter((l) => !MODES.some((m) => m.href === l.href)),
];

/** The sidebar entry a path belongs to: a case or a pair lights its mode, and Learn is Home's daily set. */
export function isUnder(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname === "/learn";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** What the streak pill says. `streak` is the scheduler's count for today; `doneToday`: today's set is finished. */
export function streakPill(streak: number, doneToday: boolean): { label: string; cue: string | null } {
  if (streak <= 0) return { label: "Start your streak", cue: null };
  return { label: `${streak}-day streak`, cue: doneToday ? null : "resets 12 am ET" };
}
