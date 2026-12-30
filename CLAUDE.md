# Fracture Classification Trainer — CLAUDE.md

Read this file at the start of every session. It is the project's memory.
If this file conflicts with a spec in `specs/`, the spec wins for that feature;
flag the conflict in your summary instead of silently choosing.

## What this is
A free, educational web app (PWA) that teaches fracture classification to
medical students. User sees a public-domain / openly licensed X-ray plus a
one-line history, answers Locate → Classify → Decide (stability/treatment),
then gets an annotated reveal with a science card (mechanism, stability,
blood supply, healing, miss risk) and a one-line pearl. Daily set of 5,
spaced repetition, weakness targeting, streaks.

Owner/builder: Mathew Nguyen (solo build, medical student).
Content/research partner: Muse (chat). You (Claude Code)
are the builder: code, tests, commits. Mathew makes product decisions.

## Non-negotiable rules
1. EDUCATIONAL ONLY. Every screen/footer carries: "Educational tool built
   by a medical student. Not for clinical use. Cases from public sources,
   cited." Never add diagnosis/treatment features for real patients.
   Exception for reels: it goes in the post caption only, not in the video.
2. NO patient data, ever. No PHI, no accounts in v1, no tracking beyond
   aggregate, privacy-respecting analytics.
3. FREE and non-commercial. No ads, no paywall, no in-app purchases.
   (Some image licenses require non-commercial use.)
   Exception, the own-model goal (specs/own-3d-model.md): bone and soft tissue meshes we build
   ourselves must stay usable commercially, so no NC, ND or share-alike source or tool may touch
   them. This does not make the app commercial. App code stays MIT, teaching content CC BY 4.0.
4. IMAGES AND 3D MODELS: only public-domain / openly licensed ones, each with a line in
   ATTRIBUTION.md (file, source URL, license, author, attribution text).
   No image or model ships without that line. 3D models carry no textures
   (some source textures are non-commercial). Never use rotation/hospital images.
   Exception: meshes we make ourselves from NLM Visible Human data may be all rights reserved.
   They still need an ATTRIBUTION.md line, a provenance manifest, and the credit "Courtesy of the
   U.S. National Library of Medicine". Never trace, fit or measure them against Open3DModel or
   Z-Anatomy; compare pictures only after they are frozen.
5. CONTENT IS DATA. Cases live in JSON under `content/` (schema in
   specs/case-flow.md). Never hardcode case text in components.
   Content edits must not require code edits.
6. SOURCES ON EVERY CASE. Each case JSON carries `sources[]`. Science-card
   claims must be traceable; ranges instead of fake precision.
7. MOBILE-FIRST. Design for a phone in one hand on rounds; desktop is the
   bonus. Test at 390px width before calling anything done.

## Stack (settled — do not re-litigate; log changes in DECISIONS.md)
- Next.js (App Router) + TypeScript + Tailwind CSS
- 3D anatomy: plain three.js, loaded only when the viewer opens
- PWA: installable, offline caching of downloaded packs
- Hosting: Vercel free tier, auto-deploy from GitHub main
- Data: JSON files in repo; images compressed WebP/JPG in repo (or free CDN)
- Progress: browser localStorage in v1 (no backend, no accounts)
- Analytics: aggregate only (Vercel Analytics or Plausible/Umami)
- Tests: Vitest for logic (scheduler, scoring, case validation)

## Repo layout
```
CLAUDE.md            <- this file
DECISIONS.md         <- dated one-line decision log
ATTRIBUTION.md       <- every image and 3D model: source, license, author
specs/               <- one spec file per feature; build from specs, not chat
content/cases/*.json <- case data (one file per pack)
content/browse/*.json<- reference pages
content/anatomy/*.json <- 3D anatomy regions (specs/anatomy-3d.md)
public/images/       <- licensed X-rays + original schematics
public/models/       <- 3D region packs, built by tools/anatomy
tools/               <- build tools that never ship
src/                 <- app code
```

## Session rules (anti-context-degradation)
- One feature per session. Read CLAUDE.md + the relevant spec, build only
  that, stop. Do not scope-creep into the next feature.
- Fresh session per task. Long sessions drift; files are the memory.
- Commit after every working feature with a plain-English message
  (e.g. "Add case screen with placeholder cases"). Never commit broken code
  to main; if stuck, say so and leave the tree clean or clearly marked.
- Update DECISIONS.md when a settled choice changes, with date + reason.
- End every session with a short summary: what was built, what was tested,
  what is next, any spec conflicts found.

## Content standards
- Starter pack: distal radius (Colles/Smith), ankle (Weber), femoral neck
  (Garden), proximal humerus (Neer), clavicle (Allman). 15-25 cases each
  at launch; v0 has 3 worked samples per type.
- Every case: history, Q1 locate, Q2 classify (with plausible distractors),
  Q3 stability/treatment, science card (mechanism / stability / blood
  supply / healing / miss risk), pearl, difficulty, sources.
- Accuracy: 2/3-pass system (draft → independent-source verification →
  adversarial exception check). Thresholds need two agreeing sources.
- Tone: teach like a good resident on rounds — direct, mechanism-first,
  no fluff, no em dashes in user-facing copy.

## Design principles
- Five minutes a day beats an hour once. Daily set = 5 cases.
- Confidence tap after every case (guessed / fairly sure / certain);
  confident-and-wrong cases repeat soonest.
- Reveal teaches, not just grades: annotated film + science card + pearl.
- Accessibility: large tap targets, high contrast, works offline, low
  bandwidth friendly (future Vietnamese/global-surgery version).
