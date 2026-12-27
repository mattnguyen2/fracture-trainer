# FractureWise

A free, educational web app that teaches fracture classification to medical students.
See a public-domain or openly licensed X-ray with a short history, answer Locate, Classify
and Decide, then get an annotated reveal with a science card and a one-line pearl.

> Educational tool built by a medical student. Not for clinical use. Cases from public sources, cited.

## Modes
- **Learn**: a daily set of 5 cases, spaced repetition of the concepts you missed, and a confidence tap after each case.
- **Rounds**: 10 quick-fire cases, a 45-second soft timer, scored at the end.
- **Browse**: every case by pack; study any case with the full reveal.
- **Progress** and **Settings**: accuracy by type, the danger zone (confident and wrong), and progress export/import.

No accounts, no ads, no tracking of individuals. Page views are counted with Vercel Web Analytics
(no cookies, no custom events, query strings removed). Progress stays in your browser. Works offline
after the first visit (installable PWA).

## Private stats
`/stats` shows 30 days of page views, visitors and referrers behind a password. It needs the server
variables in `.env.example`; without them it stays shut.
Five wrong passwords lock that address out for an hour.

## Images and sources
Every image is public domain or openly licensed and has a row in [ATTRIBUTION.md](ATTRIBUTION.md).
Every case carries its sources in `content/cases/*.json`.

## Development
```bash
npm install
npm run dev            # http://localhost:3000
npm test               # Vitest: scheduler, scoring, content validation
npm run check:launch   # fails if any case still lacks a licensed image
npm run build
```
GitHub Actions runs the tests, launch check, type check, lint and build on every push and pull request
to `main` ([ci.yml](.github/workflows/ci.yml)).

Next.js (App Router), TypeScript, Tailwind CSS. Cases are data under `content/`; specs under `specs/`.
