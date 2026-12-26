# Paired Decide Questions Spec

Status: approved by Mathew Dec 20, 2026 evening. Build after Field Setting layer (8b8b531, pushed).

## Idea
Every case with a fieldVariant asks BOTH decide questions: standard Q3, then field Q3 under its setting line. Reveal compares: what changes, what does not. Field becomes core training without making the app completely underserved. Toggle becomes mode choice: Standard only / Paired / Field only. Default Paired for cases with variants, standard for others.

## Flow
- Q1 locate, Q2 classify unchanged.
- Q3a standard decide, Q3b field decide (setting line shown). Order fixed standard then field so contrast lands.
- Confidence once, on Q2 classify, before its feedback (2026-12-25; was once after Q3b).
- Reveal: standard explanation, Field notes card, explicit contrast line: same injury, different setting, different right answer because X. A pair marked with `sameAnswerReason` reads: same injury, different setting, same right answer because X (2026-12-25).
- Cases without fieldVariant: standard only, note field version coming.

## Scoring
- Standard and field accuracy tracked separately (already built).
- SRS schedule uses weaker of the two Q3 results, so a field miss resurfaces the case.
- Dashboard weakest-type per track.

## Content
- Existing 3 variants work as-is.
- Author field variants for remaining 27 cases in batches, evidence cited PMID/DOI, grade A-D, validator rules unchanged (sources required, no em dashes, key reasoning differs from standard, unless `sameAnswerReason` marks a same-answer pair, whose key is the standard key word for word).
- Batch order: wave 1 first (distal radius done, ankle done, femoral neck, proximal humerus, clavicle), then wave 2.

## Tests
- Mode standard/paired/field, Q3 order, reveal contrast, SRS weaker-of-two, offline, export/import, validator unchanged.
- No design changes beyond mode selector and contrast line.

## Builder paste
Build Paired Decide per specs/paired-decide.md. Mode selector Standard/Paired/Field replaces toggle, default Paired where fieldVariant exists. Q3a standard then Q3b field, reveal contrast line, SRS weaker of two, separate accuracy already built. Existing 3 variants unchanged. Tests for modes, order, SRS, offline. Commit, do not push until Mathew reviews. Then author next batch field variants wave 1 remaining, flag uncitable claims.
