# Unslop audit, 2026-12-24

Audit only; no code changed. Made with unslop by Damir Sokolovsky (@heydamir), CC BY 4.0,
https://github.com/heydamir/unslop (plugin version 7b01aa91a3f0). Line numbers are as of commit 1bf96fc.

## Rules for this work
- Polish mode only. Keep the Deep Teal Slate palette and the layout.
- No medical content or copy changes. No generated imagery.
- The font pass is last.
- If anything ships, add to ATTRIBUTION.md: "Design polish guided by unslop by Damir Sokolovsky (@heydamir),
  CC BY 4.0, https://github.com/heydamir/unslop".

## Status
Items 2 to 10 done on branch design-unslop-polish, cut from preview-own-ankle on 2026-12-24 at Mathew's request instead of from main.
Item 1 done on preview-desktop-ui, 2026-12-26, with the locked type scale; 11 and 12 are skipped.

## Verdict
Light slop. No gradient text, glows, glass, blobs, hype copy or stock visuals; the palette is applied consistently.

Viewed at 390px from a fresh build: Home, Browse, Compare list, Rounds start, Walkthrough list, 3D Identifier,
Progress, Settings, Learn questions and reveal. Read in code only: Walkthrough session, Rounds results,
a Compare pair, the 3D viewer.

## Findings, ranked by impact
Paths are under src/.

| # | Tell | Where | Fix | Decision (Mathew, 2026-12-24) |
|---|---|---|---|---|
| 1 | Tracked uppercase labels on nearly every screen (60 uses; about 15 on one reveal) | components/ProgressParts.tsx:70, CaseReveal.tsx, ResultRows.tsx:27 and others | Sentence case, normal tracking | Wait for the font pass |
| 2 | Thick colored left edge on rounded cards | app/HomeScreen.tsx:54, app/anatomy/page.tsx:34, app/learn/LearnSession.tsx:366, app/walkthrough/[id]/WalkthroughSession.tsx:360 | Mode cards: plain hairline, color on the chevron. Feedback cards: full 1px mint or red border | Do it. Remove every thick edge, gold included; gold stays on the chevron and in the menu |
| 3 | Coral "Weakness targeting" panel reads as a warning when nothing is wrong | app/dashboard/Dashboard.tsx:154 | border-line bg-surface | Safe to apply |
| 4 | Text characters and emoji used as icons: chevrons, check, cross, colored squares | components/AnswerOptions.tsx:55, ResultRows.tsx:24, app/rounds/RoundsSession.tsx:377 and 391, WalkthroughSession.tsx:375; chevrons in 8 files | One small inline SVG set, no new dependency. Keep emoji in the shared score text | Safe to apply |
| 5 | Top spacing drifts: the Home link shifts about 16px between screens and switches between ink and muted | pt-2, pt-4 or pt-6 on each main element | One top padding, one link color | Safe to apply |
| 6 | Mascot overlaps the progress bar when he jumps | app/learn/LearnSession.tsx:314 | About 12px more space above him on the reveal | Safe to apply |
| 7 | Sources boxes too tall, with the browser's default triangle | components/CaseReveal.tsx:98 and 223, app/compare/[id]/ComparePairView.tsx:132, WalkthroughSession.tsx:542 | Drop the outer vertical padding, use the shared chevron, keep the 44px tap area | Safe to apply |
| 8 | Browse previews cut words in half | teaserOf | Cut at a word boundary, with a test; case JSON untouched | Safe to apply |
| 9 | One-off card radius on the Today card | app/HomeScreen.tsx:99 | rounded-3xl to rounded-2xl | Safe to apply |
| 10 | Bouncy motion on answers | lib/motion.ts:26 and 346 | Replace the elastic ease on the answer key (line 346) with the shared ease-out | Drop the elastic wobble, keep the badge pop |
| 11 | Repeated pack label on Compare rows; headings ending in periods | app/compare/page.tsx:45; Rounds, Browse and Compare headings | Drop the label and the periods | Skipped |
| 12 | Repetitive Progress page: four equal stat boxes, then two 10-row bar lists | app/dashboard/Dashboard.tsx:43-103 | Merge the two lists | Skipped |

## Leave alone
- Teal surfaces: unslop prefers neutral grey, but the palette is settled.
- Bro and the confetti: they carry the app's character and stop under reduced motion.
- Skeleton pulse: it signals real loading.

## Order on the design branch
1. Small style fixes: 2, 3, 5, 6, 7, 9.
2. Motion: 10.
3. Icons: 4. Items 2 and 7 use its chevron, so build that first if doing them together.
4. Preview text: 8.
5. Font pass, last: 1, with sizes and weights.

Log 2 and 10 in DECISIONS.md when they ship: they amend the 3D Identifier accent and motion entries of 2026-12-21.
