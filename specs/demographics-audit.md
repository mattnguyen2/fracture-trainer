# Demographics audit: does the patient in the history match the patient on the film?

2026-12-26, open items worked on 2026-12-27. Covers the 30 cases live on 2026-12-26 in `content/cases/`, plus the unreleased ankle pack.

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
| clavicle-allman-002 | attr-0140 Gerdesmeyer | 24 M L | 34 M L | 24 M L | **Fixed**, film swapped, **needs a reader** |
| clavicle-allman-003 | attr-0115 Pokle | 28 M L | 29 M L | same | Match, 1 year off |
| clavicle-allman-004 | attr-0151 Pillai | 12 M R | Added 2026-12-29 | 12 M R | Match. The real boy had an extra rib and venous congestion, said on the reveal, **needs a reader** |
| distal-radius-001 | attr-0116 Monfils | **Unknown** age and sex, L | 68 F L | same | Unknown source |
| distal-radius-002 | attr-0102 Hellerhoff | 57 F L | 34 M L | 57 F L | **Fixed** |
| distal-radius-003 | attr-0118 French | 72 F R | 45 F R | same | **Mismatch, replacement accepted, waiting for a reader** |
| femoral-neck-garden-001 | attr-0106 De Maria Prieto | **Unknown** age and sex, R by layout | 74 F R | same | Unknown source |
| femoral-neck-garden-002 | attr-0107 Hellerhoff | 44 F L | 72 F L | same | Age differs on purpose, decided 2026-12-26 |
| femoral-neck-garden-003 | attr-0108 Häggström | 51, sex not stated (likely F), R | 79 F R | same | **Mismatch, kept until the mixed pack** |
| hip-intertrochanteric-001 | attr-0124 Mavrogenis | 75 M R | 75 M R | same | Match |
| hip-intertrochanteric-002 | attr-0125 Mavrogenis | 65 F R | 65 F R | same | Match |
| hip-intertrochanteric-003 | attr-0126 Mavrogenis | 81 F L | 81 F L | same | Match |
| hip-intertrochanteric-004 | attr-0149 Häggström | 78 M, R by layout | Added 2026-12-29 | 78 M R | Match. The real man had a replacement in the other hip, said on the reveal, **side needs a reader** |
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
| tibial-plateau-schatzker-004 | attr-0150 PlaTiF 059 | 74 F L | Added 2026-12-29 | 74 F L | Match, **needs a reader** |

Unreleased ankle pack: 002 and 003 use the live films and got the same fix. 004 (24 M), 005 (60 F, R), 006 (26 F, R) and 007 (50 M, L) match the ages, sexes and sides recorded in ATTRIBUTION.md and `content-batch-next.md`. Those sources were not opened again.

## What changed with the patient

Films, grades, options and keys did not change. Besides age, sex and pronouns:

- ankle-weber-002: basketball became stepping off a curb.
- ankle-weber-003: stepping off a curb became skateboarding, as in the source. In the unreleased version, the cesarean became an appendix operation.
- distal-radius-002: skateboarding became slipping on a wet step, and the helmet line was cut.
- The overhead electrician in proximal-humerus-neer-002 keeps the job, because the key depends on it.

## Open mismatches

### distal-radius-003: no matching film found (2026-12-27)

- **Mismatch.** The film (French 2021, [PMC7849924](https://pmc.ncbi.nlm.nih.gov/articles/PMC7849924/)) is from a 72-year-old woman, right wrist. The history says 45.
- **Why the age stays 45.** The key (fixation) and the pearl rest on being under 65. The patient is not aged to 72, because the key would likely flip toward nonoperative care.
- **What a replacement needs.** Untreated PA and lateral of a woman aged 40 to 50, right wrist. A break into the joint with dorsal displacement. CC0, CC BY or CC BY-SA. No marks on the finding. Short side at least 350 px.
- **Exact blocker.** No film found meets all of these.
- **What was searched.** Europe PMC, open-access CC BY and CC0 articles on distal radius fractures: 494 articles, of which 47 could not be opened. An age filter (35 to 59) and figure captions gave a shortlist, and the closest figures were opened. Wikimedia Commons was only partly searched, because its search kept refusing requests. OrthoFrac was not used, because its ages are unreliable.

Closest films, all CC BY. Seen by Claude, which is a screen by eye and not a reading:

| Film | Patient | Why it does not fit |
|---|---|---|
| [PMC7720610](https://pmc.ncbi.nlm.nih.gov/articles/PMC7720610/) Fig. 1a, b | 42 M, L | **Best lead.** Clean, each panel about 743x965. Wrong sex and side. The source reports a dorsally displaced free fragment, not dorsal displacement of the whole distal end, so the Colles key is not proven |
| [PMC10874134](https://pmc.ncbi.nlm.nih.gov/articles/PMC10874134/) Fig. 1A, B | 51 M, L by layout, bicycle fall | Wrong sex and side. The joint is subluxed dorsally, so the Barton option could also be right |
| [PMC13645343](https://pmc.ncbi.nlm.nih.gov/articles/PMC13645343/) Fig. 2a, b | 51 F, L | Wrong side. House fire with a burn over the wrist. The source does not give the direction |
| [PMC6712714](https://pmc.ncbi.nlm.nih.gov/articles/PMC6712714/) Fig. 1a, b | 52 F, L | Wrong side. About 300 px high, under the size floor |
| [PMC8917704](https://pmc.ncbi.nlm.nih.gov/articles/PMC8917704/) Fig. 2A, B | 56 F | Yellow circle drawn on the fracture |
| [PMC7500731](https://pmc.ncbi.nlm.nih.gov/articles/PMC7500731/) Fig. 1 | 44 M, L | AP only, no lateral |

**Decided by Mathew, 2026-12-27:** PMC7720610 is accepted as the replacement, on one condition: a qualified reader first confirms the fracture is displaced dorsally. Until then the film, history and key all stay as they are, and nothing is imported.

- **If confirmed:** import panels a and b with an ATTRIBUTION.md row. The history becomes a 42-year-old man with a left-sided injury, with hand dominance and alt text rewritten to match. The fixation key stays, because he is under 65.
- **If not confirmed:** drop this film and keep looking.

### femoral-neck-garden-003: key kept until the mixed pack

- **Film.** [Commons, Häggström, CC0](https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_hip.jpg). The healthy right hip of a 51-year-old nurse who has avascular necrosis (bone death from lost blood supply) in the left femoral head. The page gives no sex. It says the pelvis film from the same set shows an IUD, so the patient is likely a woman. That is an inference.
- **History.** A 79-year-old woman with osteoporosis who fell and cannot bear weight on the right leg.
- **Mismatch.** The age is 28 years off. The film's patient had no reported fall, and nothing says a fracture was ever hidden on this side. The side matches. The 39% figure in the explanation is for older patients, so the history cannot simply become 51.
- **Key.** Unchanged: "Unclassifiable until advanced imaging", then MRI. The approved change to "No fracture visible" waits for the mixed pack (specs/normal-packs.md).
- **Replacement needed.** An openly licensed AP right hip of a woman about 74 to 84 with a negative first film after a fall. Best if MRI or CT later showed the fracture. Closest on file: [PMC13374083](https://pmc.ncbi.nlm.nih.gov/articles/PMC13374083/) Fig. 1A, a 64-year-old woman, left hip (specs/film-candidates-2.md). Age and side do not match.
- **If this film stays.** Mathew accepts the age gap on purpose, as for femoral-neck-garden-002, and a qualified reader passes the film (Reader queue below).

## Reader queue

These need a radiologist, orthopaedic surgeon or senior resident. **No qualified reader has checked any of them.** Claude's view of a film does not count.

| Case | Status | Ask the reader |
|---|---|---|
| clavicle-allman-002 | **Film swapped 2026-12-26, unconfirmed.** Gerdesmeyer 2024, [PMC10988895](https://pmc.ncbi.nlm.nih.gov/articles/PMC10988895/) Fig. 1a, 24 M, L marker on the film. The authors call it lateral, Neer type IIa. That label is theirs, not our reader's | Distal third or midshaft? Neer type IIa, or another type? Does the break stay out of the acromioclavicular joint? |
| open-fracture-gustilo-002 | **Side unproven, so the history names none.** Gao 2024, [PMC11416071](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416071/) Fig. 1a. The text says right. The film has no side marker and looks like a left leg by layout. The caption gives no side | Left or right, or can it not be told? The text says distal, near the ankle joint (AO 43C3), but the film shows a shaft fracture. Is this the patient in the text? |
| femoral-neck-garden-003 | Key kept. See above | Truly no fracture line? Any early avascular necrosis or spurs, since the other hip has it? Is the line across the head only the growth plate scar? |
| distal-radius-003 | **Replacement accepted by Mathew, waiting on this read.** PMC7720610 Fig. 1a, b, not imported | Is the distal end displaced dorsally? Is Colles with joint extension the right name? |
| hip-intertrochanteric-004 | Added 2026-12-29. Häggström, Commons, CC0 (attr-0149). The source says pertrochanteric, confirmed by CT, with no subtype | Is it intertrochanteric, with no spread below the lesser trochanter? Is the side right on both films? The full second file has a small "L" on the front view, cropped off, but its side view is marked "Dx" (right). Is the line visible at phone size on film 1 alone? A1 or A2, for the record only? |
| tibial-plateau-schatzker-004 | Added 2026-12-29. PlaTiF 059 (attr-0150), dataset label type 1. No CT in the file, so the label cannot be checked again | Is the split visible at phone size? Type I, or type II with a small depression? **If type II, drop the case.** Any second fracture on the full film, including the fibula, which the crop partly hides? |
| clavicle-allman-004 | Added 2026-12-29. Pillai, PMC12890044 Fig. 2 (attr-0151). The source calls it a depressed midshaft fracture, greenstick on CT | Middle third, and truly displaced? Is the extra rib or the inner fragment likely to confuse a learner? Does the film pass on a phone at 350 px tall? |
