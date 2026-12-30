# Check of distal radius cases 004 to 006

Checked 2026-12-27, on a draft that is not in the app yet. "Line" means a line in the draft `content/cases/distal-radius.json` unless another file is named.

**Short answer:** no wrong answer key, copied text, licence gap or broken house rule was found. Six small faults, none blocking. **No qualified reader has seen these films, and this check does not replace one.** Case 005 needs a reader most, because its source never says Colles.

## Faults

| # | Where | Severity | Problem | Evidence |
|---|---|---|---|---|
| 1 | `content/distal-radius-film-checks.md` line 19; key at line 923 | Fix soon | Case 005 is keyed Colles, but its source gives no eponym and no direction. The checker file does not say so | Commons text says only "distale Radiusfraktur". Cases 004 and 006 have better support: AO/OTA A2 with volar tilt -18.80 degrees, and "palmar Barton's fracture". Add this, and the CT note below, to the checker file |
| 2 | Lines 764, 1006 | Small | "Can slip after a good reduction: about 39 to 48%". The 48% is not shown to be only good reductions | Dissaneewate (39%) left out poor reductions. The Jordan abstract (48.4%) says 86.4% were "improved", not that all were good. "After a reduction" would be safe |
| 3 | Lines 720, 744 | Small | The age 65 statement is right, but a study the card cites for healing found the opposite, and the card does not say so | Zeng 2025 (line 821), age 65 and over: better function scores with surgery at 3, 6 and 12 months. It is retrospective, and AAOS rates its own statement strong, so the key stands |
| 4 | Line 1245 | Small | The blood supply row of case 006 does not describe the blood supply | It says nonunion is rare and the joint is the concern. Cases 004 and 005 have a sourced sentence that could be reused |
| 5 | Lines 858, 1096 | Known limit | The histories hint at the answers. "Closed reduction" gives away a break, and "articular step-off" in 006 points to a joint fracture before Classify | `specs/case-template.md` section 2 calls this a known leak and allows it in fracture-only packs. It must change before normal films join |
| 6 | `ATTRIBUTION.md` line 62 | Nit | The 8 px black gap added between the two views of film 004 is not listed as a change | The second view starts at x275; the first ends at x267 |

## What needs a qualified reader

I am not one. These are questions, not readings.

| Case | Ask | What I saw |
|---|---|---|
| 004 | Extra-articular? Is the outline beside the ulna tip a styloid fracture? | Film and key look consistent. The outline is real on the film and the reveal does not mention it |
| 005 | Colles, or did a volar part of the radius stay on the shaft (dorsal Barton)? Does a line reach the joint? | The rounded shape on the volar side could be the ulna or the radius. The same Commons image has CT slices after reduction, which look like a break above the joint. Show the reader the whole image, not only our crop |
| 006 | Volar Barton? Is the dorsal cortex broken too? Is one lateral enough? | Film and key look consistent |

Still owed: Mathew's check of 006 on a real phone (the film is 319 px wide).

## What was checked

| Check | Result | Evidence |
|---|---|---|
| Film 004 | Correct | PMC8235814 is CC BY 4.0. Fig. 1 caption: 65, male, left, slipped and fell. The file matches the source figure |
| Film 005 | Correct | Commons: Hellerhoff, own work, CC BY-SA 4.0. The crop matches x0-424, y100-800. Share-alike is stated |
| Film 006 | Correct | Commons: Mikael Häggström, own work, CC0, right wrist, 33-year-old man, 319x612. The file matches |
| Pins | Sit on what they name | All six positions compared with the films |
| Film privacy | Clean | No names or dates seen, no metadata in the files |
| Fixation limits (962, 1200) | Supported | AAOS/ASSH guideline p. 5 and 22: over 3 mm, 10 degrees, 2 mm, under 65, moderate |
| Age 65 and demand (720, 744) | Supported | Same guideline p. 5 and 23, strong. It also says a high-demand older patient may benefit |
| Reduce and splint first (004) | Supported | Kirchberg 2026. AAOS limits are for films after reduction |
| Fixation, not another reduction (005) | Supported, limited | AAOS limits. Kirchberg says repeat reductions in the ED generally add little. No study of day 10 was found |
| Plate for 006, and 6 of 16 (1206) | Supported | Wong 2015, Kirchberg 2026. Tang 2008 abstract gives 6 of 16, and advises surgery for a step over 2 mm |
| Dorsal break, 75% of 40; tilt loss (1247) | Supported | Daly 2021 and Harness 2004 abstracts |
| Healing (766, 1008, 1246) | Supported | Zeng 12.4 weeks, defined on X-ray or CT. Kristiansen 98 days in the placebo group. Aggarwal 7 to 10 weeks, 16 patients |
| Slip warning signs (764, 1006) | Supported | Walenkamp 2016 abstract: dorsal comminution and age over 60 |
| Blood supply, nonunion, nerve, EPL | Supported | Zaidenberg, Pagnotta, Prommersberger, Henry, Dyer, Sayed-Noor and Park abstracts |
| Fracture definitions | Supported | Wong 2015, Kirchberg 2026. Wong calls the volar type "reverse Barton" |
| Invented numbers | Declared in the repo | Jobs, exams and follow-up numbers are made up for teaching. The checker file says so; the app screen does not |
| Patient data | None beyond published age, sex and side | Source pages |
| Format | Pass | Five options in alphabetical order, every wrong option explained, histories 88 to 106 words, tips under 40 words, no em dashes |
| Disclaimer | Present on all three pages | Merged copy, served locally |
| Tests on a merged copy | Pass | Main plus the draft, no conflicts: vitest 883 passed, 94 skipped; launch check 94 passed; lint and build pass. Main has changed since, and tests were not rerun |
| 390 px | Opened, films readable | Question page of each case in a headless browser, not a phone. I did not play them through |

## Originality searches

**A clean search does not prove originality.** No match was found for any of these:

- "Film it again", "good reduction can slip", "Colles goes dorsal"
- "If the carpus moved with a piece of the rim"
- "where the lunate sits", "cup of the radius"
- "The surface that held it is what broke", "It moved because the bone under it moved"
- "Waits for a slip that has already happened", "a slow slip looks like the same wrist", "a cast alone is a poor bet"
- The three stories: carpenter in a workshop, pastry chef on a step stool, mechanic in a low-speed motorcycle crash

The full texts of Wong, Kirchberg, Zhao and Dissaneewate, and the abstracts below, were read beside the cases. No copied sentence was seen. Paid question banks and textbooks could not be searched.

## Sources read

Full text: [AAOS/ASSH guideline](https://aaos.org/globalassets/quality-and-practice-resources/distal-radius/drfcpg.Pdf) (the parts cited above).

From PubMed and PMC, full text: [Wong 2015](https://doi.org/10.1186/s12245-015-0075-2), [Kirchberg 2026](https://doi.org/10.5811/westjem.52930), [Zhao 2021](https://doi.org/10.1186/s13018-021-02556-6), [Dissaneewate 2025](https://doi.org/10.1186/s13018-025-05558-w).

From PubMed, abstract only: [Lawson 2021](https://doi.org/10.1001/jamasurg.2020.5672), [Jordan 2016](https://pubmed.ncbi.nlm.nih.gov/27682281/), [Walenkamp 2016](https://doi.org/10.1177/1753193415604795), [Zaidenberg 2018](https://doi.org/10.1016/j.jhsa.2018.03.005), [Pagnotta 2012](https://doi.org/10.1016/j.jhsa.2012.09.004), [Prommersberger 2004](https://doi.org/10.1097/00003086-200402000-00009), [Henry 2017](https://doi.org/10.1142/S0218810417500046), [Kristiansen 1997](https://doi.org/10.2106/00004623-199707000-00002), [Dyer 2008](https://doi.org/10.1016/j.jhsa.2008.04.012), [Sayed-Noor 2027](https://doi.org/10.1016/j.jhsg.2026.101179), [Park 2026](https://doi.org/10.1016/j.jham.2026.100491), [Aggarwal 2004](https://doi.org/10.1177/230949900401200218), [Tang 2008](https://pubmed.ncbi.nlm.nih.gov/19108474/), [Daly 2021](https://doi.org/10.1177/1558944719862644), [Harness 2004](https://doi.org/10.1016/j.jhsa.2003.12.009). [Zeng 2025](https://doi.org/10.1097/MD.0000000000045200): abstract and the healing sections.

## Verdict

**PASS** for text, sources, licences and house rules. The films are **not** passed as medical readings: that needs a qualified reader, case 005 first. Mathew has already decided the cases may go live with that flag open.
