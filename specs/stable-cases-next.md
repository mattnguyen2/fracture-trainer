# Next easy cases: three picks from films already found

**Built 2026-12-29:** picks 1 to 3, as attr-0149 to attr-0151. `content/cases/` is now the source for them. The checker flags are in the Reader queue in `demographics-audit.md`, all Reader TBD. The rest of this file is the record from before the build.

"Stable" here means a dependable case: clear licence, matching patient, and an answer that holds even if the checker is strict. It does not mean every fracture is mechanically stable.

**Not covered:** ankle and distal radius are already being worked on. Normal films are out until a qualified reader exists.

## Ranking

| Rank | Proposed case | Patient | Licence | Why it is safe | Main risk |
|---|---|---|---|---|---|
| **1** | Intertrochanteric hip, `hip-intertrochanteric-004` | 78M, right | CC0 | Clear line, CT-confirmed by the source, two films of one man | Subtype (A1 or A2) not given, so do not ask it |
| **2** | Tibial plateau split, `tibial-plateau-schatzker-004` | 74F, left | CC BY 4.0 | Type I set by surgeons with CT. No live case is keyed to type I | Subtle. Needs the phone check |
| **3** | Midshaft clavicle in a child, `clavicle-allman-004` | 12M, right | CC BY 4.0 | Obvious break, and a different answer from the adult case | Unusual source patient: extra rib, mild venous congestion |

**Build 1 first.** Build 2 after the checker confirms the line is visible. Build 3 only if Mathew accepts the source patient's story.

## How this was checked

- **Licences,** rechecked 2026-12-29 at the source: Commons file data for pick 1, the Zenodo record and the paper's text for pick 2, the article's own licence text and PMC's licence field for pick 3 (not retracted).
- **Films:** opened from temporary copies outside the repo, with every crop below tested on the real file. This was a screen by eye by Claude, **not a medical reading**.
- **Duplicates:** none of these films is in ATTRIBUTION.md by name or ID. Pictures were not compared.
- **Not done:** no phone check, no qualified reader. Films stay "Reader TBD" (DECISIONS.md, 2026-12-27).

Answers below are drafts. The builder still writes the full history, distractor reasons, science card and pearl to `specs/case-template.md`. The key is in **bold**.

---

## 1. Intertrochanteric hip, 78M

**Films,** both Mikael Häggström, M.D., Wikimedia Commons, CC0. The file pages state written consent, including online publication.

| Use | File | Size | Crop (x, y) |
|---|---|---|---|
| Question | [Skin folds over a hip fracture](https://commons.wikimedia.org/wiki/File:Skin_folds_over_a_hip_fracture.jpg) | 1509x895 | x80-660, y100-895 (580x795). Removes the other hip |
| Second view or reveal | [Skin folds close to a hip fracture](https://commons.wikimedia.org/wiki/File:Skin_folds_close_to_a_hip_fracture.jpg), left panel | 1127x761 | x0-580, y0-761 (580x761). Removes a stray "L" and the side view |

- **Source says:** 78-year-old man, a fall, pertrochanteric fracture confirmed by CT. Skin folds cross the fracture on the first film.
- **Seen:** a dark line between the trochanters on both. A skin fold crosses the first film.
- **Side:** right by layout, and the side-view panel is marked "Dx" (right). The small "L" on the front view conflicts, so ask the checker.

**Answer key**

| Step | Options |
|---|---|
| Locate | Acetabulum / **Intertrochanteric femur** / Midshaft femur / Subcapital femoral neck / Superior pubic ramus |
| Classify | AO/OTA **31-A, trochanteric region** / 31-B, femoral neck / 31-C, femoral head / 32-A, simple femoral shaft / 61-B, pelvic ring |
| Decide | Hemiarthroplasty / Protected weight-bearing without surgery / Skeletal traction for 6 weeks / **Surgical fixation within 24 to 48 hours** / Three cannulated screws |

- **Why the key holds:** A1 and A2 both lead to fixation, so an unsettled subtype does not change it. Do not make the nail or the sliding hip screw the key, because that choice depends on subtype.
- **Sources:** AAOS 2021 hip guideline (already cited in this pack). Simunovic 2010, 16 observational studies: earlier surgery was linked to lower mortality, adjusted RR 0.81, 95% CI 0.68 to 0.96 ([PubMed 20837683](https://pubmed.ncbi.nlm.nih.gov/20837683/), [DOI](https://doi.org/10.1503/cmaj.092220)). Say "linked to", not "causes".
- **Teaching point:** follow a line past the bone edge. A skin fold carries on into soft tissue; a fracture does not.
- **Demographics:** use 78M and a fall. The pack has 75M, 65F and 81F, so this adds a patient but not a new group.

**Checker flags**
1. Is the fracture intertrochanteric, with no spread below the lesser trochanter?
2. Is the side right on both films?
3. Is the line visible at phone size on the first film alone?
4. A1 or A2? For the record only.

---

## 2. Tibial plateau split, 74F

**Film:** PlaTiF dataset, `Patient_ID_059`, first image (`im0`), left AP knee. 1522x2802. Crop x250-1100, y30-900 (850x870). No marks or letters in the crop.

- **Licence:** [Zenodo 18007397](https://zenodo.org/records/18007397), CC BY 4.0. The paper ([PMC12905147](https://pmc.ncbi.nlm.nih.gov/articles/PMC12905147/)) also "encourages" academic and non-commercial use. That is a request, not a licence term, and this app is free. Three PlaTiF films already ship on the same terms.
- **Source says:** woman, 74, left, Schatzker type 1. The paper says fracture types were validated with CT. This patient's file holds no CT, so the label cannot be checked again.
- **Seen:** a small break and step at the outer edge of the lateral plateau. No clear sunken area.
- The dataset gives no mechanism, so the history is a teaching story. Do not copy the hospital dates in its spreadsheet.

**Answer key**

| Step | Options |
|---|---|
| Locate | Lateral femoral condyle / **Lateral tibial plateau** / Medial femoral condyle / Medial tibial plateau / Patella |
| Classify | **Schatzker I** / II / III / IV / V |
| Decide | Arthroscopic ligament reconstruction / **CT of the knee** / Long-leg cast for 12 weeks / Spanning external fixator / Weight-bearing as tolerated in a brace |

- **History must state:** closed skin, normal pulses and sensation, soft calf, no other injury.
- **Why CT is the key:** the film cannot rule out a sunken surface, and brace or surgery depends on that. The key does not rest on a millimetre cutoff, which sources do not agree on.
- **Sources:** Gahr 2023 calls CT "the standard for evaluating bony injury including articular depression" ([PMC10076678](https://pmc.ncbi.nlm.nih.gov/articles/PMC10076678/)). Yacoubian 2002: adding CT to films changed the Schatzker type in 6% on average, and MRI changed it in 21% ([PubMed 12368643](https://pubmed.ncbi.nlm.nih.gov/12368643/), [DOI](https://doi.org/10.1097/00005131-200210000-00004)). The CT effect is small, so do not oversell it. MRI must not be an option, because it could be defended.
- **Demographics:** the pack is three men (62, 35, 62). This adds its first woman and its oldest patient.

**Checker flags**
1. Is the split visible at phone size?
2. Type I, or type II with a small depression? **If the checker says II, drop the case.**
3. Any second fracture on the full film, including the fibula, which the crop hides?

---

## 3. Midshaft clavicle, 12M

**Film:** [PMC12890044](https://pmc.ncbi.nlm.nih.gov/articles/PMC12890044/) Fig. 2, right AP clavicle. 740x358. Crop x3-737, y3-353 (734x350), which removes the white frame. The plain R stays. **Exactly at the 350 px floor.**

- **Licence:** Pillai AC, Shajan JT, Varma A, Ishaq AA, Farook MZ. Ann R Coll Surg Engl 2025, [10.1308/rcsann.2025.0024](https://doi.org/10.1308/rcsann.2025.0024). "Creative Commons Attribution 4.0 International License".
- **Source says:** healthy right-handed boy, pulled to the ground while play-fighting. Midshaft fracture, extra (cervical) rib on the same side, mild venous congestion. Treated in a sling and admitted overnight. He broke it again 4 weeks later and still did well.
- **Seen:** a clear, displaced midshaft break. Open growth plate at the shoulder, normal at 12. The source calls it "greenstick", which does not match how displaced it looks.

**Answer key**

| Step | Options |
|---|---|
| Locate | Acromion / Coracoid process / Distal third of the clavicle / Medial third of the clavicle / **Middle third of the clavicle** |
| Classify | **Allman group I** / group II, Neer type I / group II, Neer type II / group II, Neer type III / group III |
| Decide | Closed reduction under sedation / Distal clavicle excision / Intramedullary nailing this week / Plate fixation this week / **Sling with early follow-up** |

- **History must state:** intact skin with no tenting, normal pulses, warm hand with normal color, no arm swelling, normal sensation. That makes him a teaching patient, different from the real boy. The reveal should say so and name the extra rib.
- **Sources,** via PubMed:
  - Heyworth 2022, ages 10 to 18, completely displaced: no 2-year benefit from surgery, and more complications, 20.8% against 5.2% ([DOI](https://doi.org/10.1177/03635465221114420)).
  - Riiser 2021, ages 12 to 18: no added benefit from surgery ([DOI](https://doi.org/10.1097/BPO.0000000000001768)).
  - Song 2019: nonoperative care recommended first ([DOI](https://doi.org/10.1097/BPB.0000000000000535)).
  - **Disagreement to mention:** Gao 2019, 12 studies: faster return to activity and better Constant scores with surgery, but more complications ([DOI](https://doi.org/10.1097/BOT.0000000000001580)).
- **Demographics:** the pack is ages 24 to 39. This adds its first child. `clavicle-allman-001` teaches a shared decision about a plate; at 12, the sling comes first.

**Checker flags**
1. Middle third, and truly displaced?
2. Is the extra rib, or the inner fragment, likely to confuse a learner?
3. Does the film pass on a phone at 350 px tall?

---

## Reserves

| Film | Why it waits |
|---|---|
| PlaTiF `147`, 70F, left. Crop x1650-2400, y1150-1900. CC BY 4.0 | **Clearest knee film opened,** labelled type II. Use it if pick 2 fails. It repeats the grade of case 001 |
| [PMC11047285](https://pmc.ncbi.nlm.nih.gov/articles/PMC11047285/) Fig. 1, 62F, left hip. CC BY 4.0 | Source says Garden III, and the film is clear. It would repeat both the grade and the hip replacement answer of `femoral-neck-garden-002` |
| [PMC12204644](https://pmc.ncbi.nlm.nih.gov/articles/PMC12204644/) Fig. 1A, 63F, right shoulder. CC BY 4.0 | Would be the first live 2-part surgical neck case. The caption says only "Neer type 2", and the shift looks small, so 1-part is possible. Crop is 370x360 |
| Fat pad sign, 65M, and Mason III radial head, 33M (`specs/film-candidates-3.md`). CC BY-SA 4.0 | Good films, but they need a new pack and reference page |

## Looked at and passed over

- **Hip, 77 years old, "mildly compressed"** (Häggström): no clear line seen, and the source never gives a Garden type.
- **Clavicle, 48F** (PMC11670790): the source also reports a scapula fracture and rib fractures on that side, so Locate could have two right answers.
- **Knee, PlaTiF `061`, `232`, `037`, `078`:** type I or II is unclear on 061. The others repeat grades already live.
- **Femoral neck, 93M** (PMC13681943, not reopened): the source gives no Garden type.

## Blockers

1. **No qualified reader has seen any of these films.** This does not block a fracture-only pack, but the flags above must go to the checker.
2. **Phone checks** are owed on all three, most of all picks 2 and 3.
3. **Mathew decides on pick 3:** is it fine to teach a simple sling case on a film from a boy who had venous congestion?
4. **Pick 1 uses a broader Classify set** than the pack's A1, A2, A3 options. This is on purpose, because the source gives no subtype.
