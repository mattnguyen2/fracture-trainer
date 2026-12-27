# Ankle pack with normal films: built, not released (2026-12-26)

The app reads only `content/cases`, so nothing in this folder ships. The live ankle pack is unchanged.
`tests/ankleMixedPack.test.ts` runs the full validator on it in fail mode. Only the reader rule is open.

| Case | Key | Next step | Film | Tier |
|---|---|---|---|---|
| 001 | Weber A | Boot | attr-0103 | short |
| 004 | No fracture visible | Cleared: brace, early walking | attr-0136, Häggström | short |
| 005 | No fracture visible | Not cleared: suspected Charcot, cast and MRI | attr-0137, Cureus | extraction |
| 002 | Weber B | Stress or weight-bearing films | attr-0104 | short |
| 006 | No fracture visible | Not cleared: suspected syndesmosis injury, MRI | attr-0138, BTXRD, **held** | short |
| 003 | Maisonneuve injury | Stabilize the syndesmosis | attr-0117 | extraction |
| 007, `spare.json` | No fracture visible | Cleared: sprain on apixaban | attr-0139, BTXRD, **held** | short |

007 is a spare because normals may be at most half the pack. It can replace 006 as is. A seventh case needs a
fourth fracture case first.

## Held films
The BTXRD crops are in `images/` on Mathew's Mac but ignored by git: this repo is public, so a push would publish
them. If they are lost, download the archive named in specs/content-batch-next.md section 5 and use the crops in
ATTRIBUTION.md. The lateral 006 crop starts at x421, not x256 as in the spec, to remove the R marker.

SHA-256 of the crops (first 16 characters): 006-ap `f005a13782506218`, 006-lateral `3ce02e3f9e170d44`,
007-mortise `bcb043a380a9733a`, 007-lateral `5a49a7732e6918ac`.

## Questions for the reader
- **002 (already live):** is the line across the tip of the medial malleolus normal, or a small avulsion?
- **004:** is the small overlapping outline beside the inner talus normal overlap?
- **005:** are the overlapping lines at the medial malleolus tip normal? The source says "normal alignment and soft
  tissues", not "no fracture".
- **006:** is the white line across the medial malleolus tip normal overlap? Is the mottled fibula tip normal bone?
- **007:** are the spurs, the piece behind the talus and the notch at the fibula tip acceptable in a normal case?

## Pins and tags
- Normals carry pins with `kind: "normal"` and a `cleared` or `not-cleared` tag (specs/normal-packs.md).
- 001, 002 and 003 have no target pin yet. Until a checker confirms all three, the whole pack shows "Begin questions".
- The healthy left ankle on 003 shows only on the reveal, because its tab marked the case.

## To release
1. Two readers for all films, one qualified, in ATTRIBUTION.md. This includes 001, 002 and 003.
2. The BTXRD authors confirm the license. Then delete `images/.gitignore` and the "HELD" notes in ATTRIBUTION.md.
   Without 006 and 007 the pack has two normals, which passes the validator but not the floor of three in the spec.
3. Move `ankle-weber.json` over `content/cases/ankle-weber.json` and its films to `public/images/`.
4. Remove "ankle-weber" from `STEP2_LEGACY_PACKS`, and delete `tests/ankleMixedPack.test.ts`.
5. Update tests that describe today's live pack: packRules, field, step2Rules and caseSchema use ankle cases as fixtures.

The app already shows `keyInfo`, `attendingTip` and `distractors` on the reveal (2026-12-26), so no screen work is left.
