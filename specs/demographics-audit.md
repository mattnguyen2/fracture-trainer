# Demographics audit: does the patient in the history match the patient on the film?

2026-12-26. Covers all 30 live cases in `content/cases/`, plus the unreleased ankle pack.

**How it was checked.** Age and sex come from the film's own source: the Commons file name or page, the article caption or case report, or the PlaTiF metadata file. Side comes from the source or the marker on the film, else from how the bones lie. Side by bone layout assumes the film is shown the usual way round. No qualified reader has confirmed it.

**What counts as a clear mismatch.** The source states it, and the history has the wrong sex, the wrong side, or an age more than 5 years off. It was fixed only if every keyed answer stays right for the real patient. If the key would change, the case is listed for Mathew instead.

**Unknown** means the source does not say. The history is then a teaching patient and cannot be matched.

## Table

M man or boy, F woman or girl, R right, L left. "Before" is the history at the start of the audit.

| Case | Film | Film: age, sex, side | Before | Now | Result |
|---|---|---|---|---|---|
| ankle-weber-001 | attr-0103 Hellerhoff | **Unknown** age and sex, L by layout | 26 F L | same | Unknown source |
| ankle-weber-002 | attr-0104 Hellerhoff | 61 F, R marker | 31 M R | 61 F R | **Fixed** |
| ankle-weber-003 | attr-0117 Yoon | 39 M R | 40 F R | 39 M R | **Fixed** |
| clavicle-allman-001 | attr-0112 Hellerhoff | 39 F, R by layout | 24 M R | 39 F R | **Fixed** just before this audit, committed with it |
| clavicle-allman-002 | attr-0140 Gerdesmeyer | 24 M L | 34 M L | 24 M L | **Fixed** |
| clavicle-allman-003 | attr-0115 Pokle | 28 M L | 29 M L | same | Match, 1 year off |
| distal-radius-001 | attr-0116 Monfils | **Unknown** age and sex, L | 68 F L | same | Unknown source |
| distal-radius-002 | attr-0102 Hellerhoff | 57 F L | 34 M L | 57 F L | **Fixed** |
| distal-radius-003 | attr-0118 French | 72 F R | 45 F R | same | **Mismatch, needs Mathew** |
| femoral-neck-garden-001 | attr-0106 De Maria Prieto | **Unknown** age and sex, R by layout | 74 F R | same | Unknown source |
| femoral-neck-garden-002 | attr-0107 Hellerhoff | 44 F L | 72 F L | same | Age differs on purpose, decided 2026-12-26 |
| femoral-neck-garden-003 | attr-0108 Häggström | 51, sex **unknown**, R by layout | 79 F R | same | **Mismatch, needs Mathew** |
| hip-intertrochanteric-001 | attr-0124 Mavrogenis | 75 M R | 75 M R | same | Match |
| hip-intertrochanteric-002 | attr-0125 Mavrogenis | 65 F R | 65 F R | same | Match |
| hip-intertrochanteric-003 | attr-0126 Mavrogenis | 81 F L | 81 F L | same | Match |
| open-fracture-gustilo-001 | attr-0123 Ventura | 16 M, R (from the follow-up text) | 16 M, no side | same | Match |
| open-fracture-gustilo-002 | attr-0127 Gao | 19 M R, but the film **looks L** | 19 M R | 19 M, no side | Match, **side needs a reader** |
| open-fracture-gustilo-003 | attr-0128, 0129 Ali | 34 M L | 34 M L | same | Match |
| proximal-humerus-neer-001 | attr-0109 Hellerhoff | 48 M, R by layout | 48 M R | same | Match |
| proximal-humerus-neer-002 | attr-0110 Ozturk | 59 F R | 38 M R | 59 F R | **Fixed** |
| proximal-humerus-neer-003 | attr-0111 Lim | 88 F L | 81 F L | 88 F L | **Fixed** |
| salter-harris-001 | attr-0132 Hellerhoff | 9 M, side not stated | 9 M, no side | same | Match |
| salter-harris-002 | attr-0122 Tiefenboeck | 14, sex **unknown**, R markers | 14 F R | same | Age and side match, sex inferred |
| salter-harris-003 | No film shown | Does not apply | 9 M, no side | same | No film. The reveal MRI (attr-0134, 14 F) is labelled as another patient |
| scaphoid-001 | attr-0130 Jarraya | 26 M, side not stated, R by layout | 26 M R | same | Match |
| scaphoid-002 | attr-0131 Heilman | **Unknown** age and sex, L by layout | 24 F L | same | Unknown source |
| scaphoid-003 | attr-0121 Dietrich | **Unknown** age, sex and side | 28 M, no side | same | Unknown source |
| tibial-plateau-schatzker-001 | attr-0133 PlaTiF 120 | 62 M R | 62 M R | same | Match |
| tibial-plateau-schatzker-002 | attr-0119 PlaTiF 046 | 35 M L | 35 M L | same | Match |
| tibial-plateau-schatzker-003 | attr-0120 PlaTiF 040 | 62 M R | 62 M R | same | Match |

Unreleased ankle pack: 002 and 003 use the live films and got the same fix. 004 (24 M), 005 (60 F, R), 006 (26 F, R) and 007 (50 M, L) match the ages, sexes and sides recorded in ATTRIBUTION.md and `content-batch-next.md`. Those sources were not opened again.

## What changed with the patient

Films, grades, options and keys did not change. Besides age, sex and pronouns:

- ankle-weber-002: basketball became stepping off a curb.
- ankle-weber-003: stepping off a curb became skateboarding, as in the source. In the unreleased version, the cesarean became an appendix operation.
- distal-radius-002: skateboarding became slipping on a wet step, and the helmet line was cut.
- The overhead electrician in proximal-humerus-neer-002 keeps the job, because the key depends on it.

## Needs Mathew

1. **distal-radius-003.** The film is from a 72-year-old, the history says 45. The key (fixation) and the pearl rest on being under 65. At 72 the key would likely flip toward nonoperative care. Keep 45 on purpose, like femoral-neck-garden-002, or find another film.
2. **femoral-neck-garden-003.** The film is the healthy other hip of a 51-year-old nurse, and the source gives no sex. The history is a 79-year-old woman with osteoporosis. MRI would still be the next step at 51, but the 39% figure in the explanation is for older patients. This belongs with the open decision on moving the case to "No fracture visible".

## Needs a qualified reader

- **open-fracture-gustilo-002.** The article says right leg. On the film the fibula is on the viewer's right, which is a left leg unless the picture is flipped. The article also calls the fracture distal, near the ankle joint (AO 43C3), but the film shows a shaft fracture. The figure may not be the patient in the text. Since the Step 2 rewrite (2026-12-26) the history names no side.
