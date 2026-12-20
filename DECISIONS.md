# DECISIONS.md

Dated one-line decision log. Newest at the bottom.

- 2026-12-19: Stack is Next.js (App Router) + TypeScript + Tailwind, not React + Vite. Reason: already deployed on Vercel with auto-deploy from GitHub main, and better for Browse pages and sharing.
- 2026-12-19: Spaced repetition "fairly sure" intervals follow the written sequence 1 → 3 → 7 → 14 days (specs/case-flow.md §3), not strict doubling.
- 2026-12-19: Case score weights locate 1, classify 2, decide 2 (max 5). Spec §2 says Q2+Q3 "weighted most" without numbers.
- 2026-12-19: Scheduler: a case is "correct" when Q2 and Q3 are right (Q1 is warm-up). "Confident and wrong" = any wrong answer, Q1 included, with fairly sure or certain; it also schedules 1 day. Spec §3 leaves Q1-only misses undefined.
- 2026-12-19: Scheduler: "fairly sure" (and 1st/2nd consecutive "certain") moves to the next ladder rung above max(current, 2), so a new case goes to 3 days, never sooner than "guessed" (2). Holds at 14; a retired 30-day case answered "fairly sure" drops to 14.
- 2026-12-19: image.attributionId may be "placeholder-do-not-ship" while images are pending license check. Viewer shows a pending panel; `npm run check:launch` fails and lists every such case. image.views may be empty.
- 2026-12-19: Pack order comes from content/packs.json (data, not code), used for "new cases in pack order".
- 2026-12-19: Once today's set is completed, revisiting Learn shows "Today's set is done" with an optional "Practice 5 more", rather than silently starting another set.
- 2026-12-19: @types/node raised to ^24 (Vitest 5 peer requirement; machine runs Node 26). Ajv added (dev) for the case schema test.
- 2026-12-19: New cases in the daily set are mixed across fracture types (round-robin, weakest type first, then pack order) instead of filled in pack order, so day one covers all five types. Supersedes spec §3 "new cases in pack order"; spec updated to v0.2.
- 2026-12-19: image.views is a list of films {label, src, alt, attributionId} in switcher order (was a list of names), so the view switcher works when real films arrive. Empty = the single image.src. image.src must be one of the views when views is non-empty; each view has its own attribution; annotations may name a "view" (default: the primary film). Spec §1 updated to v0.2.
- 2026-12-19: Offline PWA uses a hand-written service worker served from a static route (/sw.js, src/app/sw.js/route.ts), not Serwist/next-pwa. Reason: no new dependency, and the precache list is generated from content/ at build (shell pages, icons, every film that exists in public/; placeholder films are skipped). Cache name = commit SHA on Vercel, so each deploy installs a new worker and deletes the old cache.
- 2026-12-19: Service worker strategies: pages network-first (saved copy if offline or after 4s with a saved copy), /_next/static and /images cache-first, RSC navigation data never cached (offline, Next falls back to a full page load, which the saved page answers). Registered in production builds only. Whole starter pack is precached on first visit; per-pack downloads wait until packs are large.
- 2026-12-19: Dashboard lives at /dashboard ("Progress"); home shows a compact version (today's set, streak, mini accuracy bars, danger-zone count, packs). All numbers come from one pure summarize() in src/lib/dashboard.ts built on the scheduler, so "5 cases ready, 3 reviews, 2 new" is exactly what Learn serves.
- 2026-12-19: One-tap review is /learn?review=<ids>. It records the attempt and reschedules normally but gives no streak credit and is not the daily set. Spec §4 says "one-tap review" without defining its effect on streak/set.
- 2026-12-19: Weakness targeting summary names the type the scheduler actually targets (lowest accuracy among types with any attempts). Under 5 attempts it shows "x of y correct so far", not a percentage, keeping spec §4's 5-attempt rule for %.
- 2026-12-19: Home mode entries for Rounds/Browse/Compare show as "Coming soon" (not links) until those modes are built.
- 2026-12-19: Cases in the danger zone are named by pack + first sentence of the history, never the classification, so the list does not give the answer away.
