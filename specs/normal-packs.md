# Packs that mix normal and broken films

Version 1.1, 2026-12-27. Decisions 2 to 5 in section 8 are approved, and section 7 is built except where marked. No pack is mixed yet: decision 1, the qualified reader, is still open.

**In short**
- The film step gets a second answer, **"No fracture visible"**, beside tapping the film.
- **The whole pack gets the tap step, or none of it does.** If only broken films asked for a tap, the question would give away the answer.
- Points stay the same. The reveal tells a **missed fracture** from a **false alarm**.
- One scheduling gap needs a fix: today, a missed fracture can be "passed" the next day on a normal film.
- A normal film must meet the checklist in section 4. **No film has a qualified reader yet, so nothing can ship.**
- Three of the five regions still need rural versions for "film clear, exam not" cases. Section 6 drafts them with sources.

## 1. What this adds, and what it does not repeat

This answers complaints 1 and 2 in `user-complaints.md`: "I cannot read the film" and "not enough films". Today no live case is keyed as normal, and no live reveal has a pin.

| Already settled | Where |
|---|---|
| Which packs, how many cases, film shortlist, licences | `content-batch-next.md` sections 1, 2, 5 |
| "No fracture visible" in Classify, "closest look" in Locate, cleared and not-cleared Decide | `content-batch-next.md` section 3 |
| 13 validator rules for mixed packs | `src/lib/validateCases.ts`, DECISIONS.md 2026-12-25 |
| "No fracture" option needed before any target pin in a mixed pack | DECISIONS.md 2026-12-26 |
| First mixed pack, built and held | `content/unreleased/ankle-weber/README.md` |

**Words used here**
- **Normal case:** its Classify key is "No fracture visible".
- **Mixed pack:** any of its cases offers that option.
- **Target pin:** a pin on the fracture, confirmed by a checker. It is the only kind a tap is graded against.

**Conflicts found**
1. `content-batch-next.md` says Locate, Decide and the rural question have four options. `case-template.md` and the validator now need **five on every question**. Five wins.
2. `user-complaints.md` says 30 cases. There are now 35.
3. The tap gate in `case-flow.md` works case by case. Section 3 changes it to pack by pack.

## 2. The "No fracture visible" option on the film step

Same words as Classify, so the learner meets one phrase, not two.

**Before a choice** (bar at the bottom of the screen, mixed packs only)

> **Tap the fracture, or choose No fracture visible.**
> [ No fracture visible ]
> [ Skip to questions ]

**After a choice**

> **How sure are you?** Tap the film to change your answer.
> [ Guessed ] [ Fairly sure ] [ Certain ]

After a tap on the film, the hint keeps its current words, "Tap again to move it.", and "No fracture visible" stays available above the confidence buttons.

**Rules**
1. **Nothing locks until the confidence tap.** Tapping the film replaces "No fracture visible", and choosing it clears the mark. This matters because accidental taps are complaint 6.
2. **No feedback before the reveal.** Locate and Classify still ask about the same film.
3. **Both real answers look equal.** "No fracture visible" is a full-size button. "Skip to questions" is quieter, but at least 44 px tall.
4. **The bar is identical on every case in the pack,** in words, order and size.
5. **Never show the share of normals.** The learners in Boutis 2016 were not told theirs either.
6. **Accessible:** it is a real button, reached by Tab and pressed with Enter. After it is chosen, a screen reader hears "No fracture visible, selected". The film marker keeps its arrow keys.
7. **Learn only,** like the tap today. Rounds, Walkthrough, Browse and Compare do not change.

Packs that are not mixed keep "Tap the fracture." Their Classify never offers "No fracture visible", so the film step must not either.

**Known cost:** in Learn, the learner says "no fracture" twice, here and in Classify. That is accepted. The first is a gut read of the film. The second comes after Locate and carries the score.

## 3. When the tap step appears

### The rule
The tap step is on for a **whole pack** or off for a **whole pack**. It is never decided by one case.

| Pack | On when | Otherwise |
|---|---|---|
| Mixed | Every broken case has at least one target pin on a film that can be shown, and every normal case has a film that can be shown | "Begin questions" on every case |
| Not mixed | Every case has a target pin on a film that can be shown | "Begin questions" on every case |

**Why the second row changes too.** `scaphoid-001` and `femoral-neck-garden-003` show no fracture. If their neighbours asked for a tap and they did not, the missing question would be the answer. Those two packs cannot turn the tap on until they are mixed. Nothing changes for learners today, because no live case has a pin.

Pins can still be added one case at a time. They show on the reveal at once. Only the tap step waits for the pack.

### Placing target pins
1. Every view where the fracture can be seen gets its own target pin. A tap on a view without one counts as off target, which is unfair if the break shows there.
2. The film's qualified reader confirms each target in the same sitting as the read. That makes one visit do both jobs.
3. Use `radius` for a long line, so a tap anywhere on it counts.
4. An indirect sign, such as a wide medial space, is a `landmark`, not a target. `ankle-weber-003` needs its target on the full-length view.
5. A normal case never has a target. The validator already blocks it.

### What the reveal says ("Your tap" card, or "Your first read" after No fracture visible)

| Film | Learner | Card |
|---|---|---|
| Broken | Tap on target | As today |
| Broken | Tap off target | As today |
| Broken | No fracture visible | **Missed fracture.** "You called this film clear. Look at pin 1: [label]." Film opens on that pin |
| Normal | No fracture visible | **Right, no fracture visible.** "The pins show what to check each time." |
| Normal | Tap near a normal pin | **False alarm.** "You marked pin 2: [label]. Nothing is broken there." |
| Normal | Tap anywhere else | **False alarm.** "No fracture is visible where you tapped. The pins show what to check." |
| Any | Skipped | No card |

- Every normal film also gets one fixed line: **"A clear film does not clear the patient."** It shows on cleared and not-cleared cases alike.
- The existing confidence line follows. "Certain" and wrong keeps "Find what misled you before you move on."
- "Near" uses the pin's own radius, or the default 10% of the film's width.

### Other places the answer could leak
- **View tabs.** `ankle-weber-003` has five views, including "Full-length lower leg" and "Contralateral left ankle". The other ankle cases have one or two. That marks it as the odd one out. Suggested fix: keep the full-length film, because it holds the answer, and move the healthy left ankle to the reveal.
- **"Rural version of this case coming"** shows on the film screen. The validator already stops it from marking normals.
- **Film credits** already wait for the reveal. Keep it that way: several source titles contain "normal ankle".
- **File names** use case ids only.

## 4. Normal film checklist

A film is a normal case only if **every** line is yes. One "no" or "not sure" drops it. Do not turn a doubtful film into a "not cleared" case.

**A. Reading**
- [ ] Two people read it separately, without the source's label or each other's answer.
- [ ] One is a radiologist, orthopaedic surgeon or senior resident. Claude and Mathew do not count as that reader.
- [ ] Both say no fracture is visible, on every view shown.
- [ ] Both say nothing else on it should be reported: dislocation, joint fluid, tumour, old fracture, hardware, more than mild arthritis.
- [ ] Any harmless variant is named, and explained on the reveal.

**B. Source**
- [ ] The source or a dataset label supports "normal", and the reader agrees. A label never replaces the reader.
- [ ] Know what the label means. BTXRD "normal" means no tumour. PlaTiF "Normal" knees included plates and broken shafts.
- [ ] Licence is CC0, CC BY or CC BY-SA, read on the source's own page. BTXRD and FracAtlas stay held until their authors confirm.
- [ ] It has an ATTRIBUTION.md row, with both readers recorded.

**C. Picture**
- [ ] The whole search area is in frame, on the views in this table.
- [ ] The key edges can be followed at 390 px wide.
- [ ] No arrows, letters added by an author, names, dates or faces. A plain side marker may stay if broken films in the pack have one too.
- [ ] Skeletally mature.
- [ ] A different patient from every other film in the app.

| Region | Views needed | Edges the reader must clear | Easy to mistake for a fracture |
|---|---|---|---|
| Ankle | Mortise or AP. Lateral if available | Fibula shaft to tip, both malleoli, back of the tibia, talar dome, even joint space | Tibia and fibula overlap, small round bones near the tips |
| Wrist | PA and lateral | Distal radius on both views, ulnar styloid, scaphoid waist, carpal alignment | Growth plate scar, folded edge of the scaphoid |
| Hip | AP | Neck edges, trabecular lines, both trochanters, socket rim | Skin folds, head and neck overlap, leg turned out |
| Shoulder | AP or Grashey | Surgical neck, greater tuberosity, glenoid rim, head sits in the socket | Biceps groove, vessel channel, growth plate scar |
| Knee | AP | Both plateau surfaces, tibial spines, fibular head, femoral condyles | Overlapping plateau rims, growth plate scar |

The last two columns are a working list for the reader to correct. They are not sourced teaching content.

**D. Fit with the pack**
- [ ] Crop, contrast and sharpness match the broken films beside it.
- [ ] Normals come from at least two sources per region, so the look of one dataset is not the answer.
- [ ] Age, sex and side in the history fit the film. If they conflict, change the history.
- [ ] The history is as serious as its neighbours: real mechanism, swelling, tenderness.

**E. Pins**
- [ ] 2 to 4 pins with `kind: "normal"`, each on an edge or space the reader cleared.
- [ ] Labels say what was checked: "Fibula edge unbroken at the joint".

**Blind test before release.** Someone who has not seen the pack tries to pick out the normals twice: from histories alone, then from small thumbnails alone. If they clearly beat guessing, fix the pack.

### How many normals
- **Floor:** 3 in a deep pack, 2 in shoulder and knee. **Ceiling:** half the pack. The validator enforces at least 2 and at most half.
- **Aim for 30 to 50% normal.** The one randomized trial we have tested 30%, 50% and 70% abnormal films [1]. Overall accuracy did not differ. Training on mostly abnormal films gave better sensitivity and worse specificity.
- The current plan of 4 normals in 15 is 27%, just outside that range. **Five in 15 would be inside it.** The held ankle pack, 3 of 6, is at the ceiling.
- **Mix easy and hard normals.** In Boutis 2016, normals were easier on average, but some were among the hardest films of all. Tenderness over the fibula made a normal film harder [2]. Medical students got 65% of normals and 45% of abnormals right.
- Both studies used children's ankle films, so this is a guide, not proof for adults.

## 5. Scoring

### Points: no change
Locate 1, Classify 2, Decide 2. A case counts as correct when Classify and Decide are both right. The tap and "No fracture visible" on the film step give no points, are not stored and do not schedule anything.

Boutis 2016 counted an abnormal film as correct only if the learner also marked the right place. We keep the place as teaching only, because our target pins are new and a badly placed pin should not cost points.

### Four outcomes in Classify

| Film | Learner's Classify answer | Name | Points |
|---|---|---|---|
| Broken | Right class | Correct | 2 |
| Broken | Wrong class | Wrong class | 0 |
| Broken | No fracture visible | **Missed fracture** | 0 |
| Normal | No fracture visible | Correct | 2 |
| Normal | Any class | **False alarm** | 0 |

- **No extra penalty for a miss.** In real care it is usually worse, but a bigger penalty teaches people to call everything broken.
- **Confident and wrong works as it does today,** for misses and false alarms alike.
- **Error categories stay at nine.** The held ankle pack already tags a missed fracture as `pattern`. False alarms use `pattern` or `reflex`, whichever the option's `error` line describes.
- **No sensitivity or specificity on Progress.** With 3 or 4 normals in a pack, one slip moves the number by 25 to 33 points. It would look precise and mean little. Revisit when a learner can meet at least 20 different normals.

### Scheduling: one gap to fix
Reviews bring back "classify, ankle" on any ankle film, preferring an unseen one. In a mixed pack that can reward the same mistake:

1. Monday: the learner calls a broken ankle "No fracture visible". Wrong, due Tuesday.
2. Tuesday: the review happens to be a normal ankle. They say "No fracture visible" again.
3. It counts as right, and the skill moves to 3 days. The miss was never retested.

**Fix:** in a mixed pack, the first review after a wrong Classify uses the same kind of film as the one missed. A missed fracture comes back on a broken film, a false alarm on a normal one.

- It applies only to that first review, while the classify interval is 1 day. After a right answer, any film can come up, so the kind stays hard to predict.
- Within that kind, keep today's order: unseen first, then longest unseen, and the same film only if it is the only one.
- If no film of that kind is available, use any film of the type.
- No new stored data. The app already saves the last case and the interval for each skill.
- The review screen must not say why the film was chosen.

## 6. Rural versions

### Rules
1. **The film stays the same and is already taken.** Say where: "She brings the films from the district hospital." Do not write "no X-ray here" and then show one, unless the stem explains it, as `ankle-weber-004` does.
2. **The question is what to do with a clear film when the next test is far away.** That is the real rural skill.
3. **The scarcity changes the route, not the worry.** A not-cleared patient is never cleared because the scan is too far.
4. **Mix the kinds here too.** If only not-cleared normals had rural versions, the rural question would give away the plan.
5. **Same answer is fine** when it is true. Mark it with `sameAnswerReason`.
6. Five options, a named error and a plan category for each wrong one, sources with a PMID or DOI, and a transfer trigger. No option says "normal" or "no fracture".
7. The setting line must not read the film. It may say so in the stem, because Classify is over by then.

### How many
- **Deep packs (ankle, wrist, hip):** at least one cleared and one not-cleared normal with a rural version. The validator needs at least 2 broken cases without a rural version for each normal without one.
- **Shoulder and knee:** every normal needs one, because every broken case there already has one.

### Drafts by region
The keys below are **drafts for authoring, not approved answers.** "Exists" means the text is already in the repo.

| Region | Not cleared: the clear film does not end it | Cleared: exam and film agree |
|---|---|---|
| **Ankle** | `005` suspected Charcot: exists. `006` suspected syndesmosis injury: **draft A** | `004` sprain: exists |
| **Wrist** | Snuffbox tenderness: **draft B** | Wrist sprain, no snuffbox or radius tenderness. Short splint and early movement. **Needs sources** |
| **Hip** | `garden-003`, CT today when MRI is 6 hours away: exists | Young adult, groin strain, walks, painless hip rotation. Activity as tolerated. **Needs sources** |
| **Shoulder** | Fixed loss of external rotation: **draft C** | Cuff strain with full passive rotation. Early movement. **Needs sources** |
| **Knee** | Tense swelling, cannot bear weight: **draft D** | Contusion, walks four steps, bends to 90 degrees. Weight-bearing as tolerated. **Needs treatment sources** |

**Draft A, ankle, suspected syndesmosis injury.** *District hospital with X-ray and plaster, MRI 5 hours away.*
- **Key idea:** protect the ankle, then take weight-bearing or stress films here. Travel for MRI if the joint opens or the exam stays positive.
- **Evidence:** no single exam test settles it. Pressing over the ligaments is the most sensitive (92%), the squeeze test the most specific (85%). Exam cannot tell stable from unstable, so more imaging is needed [3]. An earlier review agrees that no single test is enough [4].
- **Still needed:** a source for when to repeat the films, and for how well weight-bearing films do. Suggested grade C.

**Draft B, wrist, snuffbox tenderness.** *X-ray and plaster on site, MRI 8 hours away and paid up front.*
- **Key idea:** splint now, repeat films in 10 to 14 days. Save the MRI trip for pain that lasts.
- **Evidence:** some scaphoid fractures show only weeks later, but fewer than 10% of these patients turn out to have one [5]. Where a scan is in reach, guidance is MRI, or CT, within 3 to 5 days [6].
- **Watch out:** this is close to the rural version of `scaphoid-001`. Change the patient and the constraint, or the learner is recalling an answer.
- Source [5] is a trial protocol. Check for its results before authoring. Suggested grade C.

**Draft C, shoulder, arm locked in internal rotation after a seizure.** *Rural hospital with X-ray, CT 4 hours away.*
- **Key idea:** take an axillary or scapular Y view now, on the same machine. A sling and discharge is the classic miss.
- **Evidence:** in a review of neglected posterior dislocations, the front view alone gave the right diagnosis in 19 of 166 cases (11%). Adding an axillary or Y view, or CT, gave it in 36 of 36 [7].
- **Backup:** if no other view is possible, bedside ultrasound. A meta-analysis of 10 studies found about 100% sensitivity (95% CI 86 to 100%) for shoulder dislocation of any direction [8]. Its abstract does not report posterior dislocations separately.
- This is likely a **same-answer pair**: the second view is the right next step in both settings.
- **Film warning:** the front view must be truly normal. If it shows any sign of dislocation, it fails section 4. Suggested grade C, because [7] collected cases that were already known.

**Draft D, knee, tense swelling and cannot bear weight.** *X-ray and basic ultrasound on site, CT 3 hours away.*
- **Key idea:** treat it as a hidden plateau fracture. Splint, no weight on the leg, and look for fat floating on blood in the joint with ultrasound. Send for CT either way, sooner if fat is seen.
- **Evidence:** in 48 patients with suspected knee fracture, plain films found 26 of 31 fractures inside the joint. Ultrasound pointed to 4 of the 5 that films missed [9]. That is one small study, so a clear ultrasound does not end the workup.
- **Do not suggest a standing lateral film.** It showed joint fat better than a lying one in a study of 61 patients [10], but this patient cannot stand.
- **For the cleared knee:** the Ottawa knee rule had a pooled sensitivity of 98 to 99% in two reviews [11, 12]. It decides who needs a film. It does not clear someone who already fails it.
- Suggested grade C.

**For the hip:** never write a "cleared" case for an older adult who cannot walk after a fall. Among older patients with a suspected hip fracture and no definite fracture on film, 39% had one that needed surgery [13].

## 7. For the builder

Do this in order. Steps 1 to 3 need no films or readers. **No live case changes on screen until a mixed pack ships.**

**1. Pack gate and option**
- Replace the per-case check `canTap(films)` with a pack-level one that returns off, tap, or tap with "No fracture visible". `FilmStep` in `LearnSession.tsx` uses it.
- `NO_FRACTURE` lives in `validateCases.ts`, which imports Ajv. **Move it, with `isNormalCase` and `isMixedPack`, to a small file the browser can load.** Importing it from there would ship the validator to every phone.
- The locked answer is a tap or "no fracture", plus confidence.
- `gradeTap` returns nothing when a case has no target. Normal cases need the new results from section 3.

**2. Scheduler**
- Add whether a case is normal to what the scheduler receives, and apply the section 5 fix in `dueReviews`.

**3. Validator, mixed packs**
- A normal case has 2 to 4 pins with `kind: "normal"`. Today one pin of any kind passes.
- At least one normal tagged `cleared` and one tagged `not-cleared`, in the existing `tags`.
- **Not built:** report, but do not fail, a pack where only some broken cases have target pins. The gate already keeps it safe.

**4. Held ankle pack** (`content/unreleased/ankle-weber/`)
- Add `kind: "normal"` to the pins on 004, 005, 006 and the spare 007.
- After the read, set target pins on 001, 002 and 003.
- Tag cleared (004, 007) and not cleared (005, 006). Fix the view tabs on 003.

**5. Documents:** update `case-flow.md` sections 2 and 3, and log the changes in DECISIONS.md.

**Tests**
- One broken case without a target turns the tap off for the whole pack.
- In a mixed pack, the bar has the same text and buttons on a normal and a broken case.
- All seven rows of the reveal table.
- Film tap, then "No fracture visible", then film tap again: the last choice wins, and nothing locks before confidence.
- A missed fracture comes back on a broken film, a false alarm on a normal one. After one right answer, either can appear.
- A pack with one kind left still serves a review.
- Packs that are not mixed schedule exactly as before.

**Check by hand:** 390 px and 320 px wide, text at 200%, keyboard only, VoiceOver, and offline.

**Not in this spec:** tap in Rounds, a detection score, normal pairs in Compare, normal walkthroughs, new error categories.

**What the app may say:** "Some films are normal." Not "trains you to spot fractures", and no accuracy claim.

## 8. For Mathew to decide

**2 to 5 approved by Mathew, 2026-12-27.** 1 is open.

1. **Who is the qualified reader?** This blocks every mixed pack. Everything else can be ready first.
2. **Pack-wide tap gate for all packs?** Recommended. It changes the case-by-case rule shipped 2026-12-26.
3. **Same-kind first review after a miss?** Recommended. It changes the scheduling rule in `case-flow.md` section 3.
4. **Five normals in 15 instead of four?** Recommended for ankle and wrist, if the reader passes enough films. The hip pack already gets there by counting `garden-003`.
5. **Move the healthy left ankle on `ankle-weber-003` to the reveal?** Recommended. It is useful for comparison, but its tab marks the case.

## 9. Sources

Found through PubMed on 2026-12-27. **[2] was read in full. The others were read as abstracts only,** so each needs a full read before its numbers go into a case.

1. Pusic et al 2012, share of abnormal films in training, randomized trial, 100 residents. PMID 22324528. https://doi.org/10.1111/j.1365-2923.2011.04165.x
2. Boutis et al 2016, difficulty of normal and abnormal ankle films. PMID 27103955. https://pmc.ncbi.nlm.nih.gov/articles/PMC4830375
3. Netterström-Wedin and Bleakley 2021, exam tests for syndesmosis injury, meta-analysis. PMID 33774464. https://doi.org/10.1016/j.ptsp.2021.03.005
4. Sman et al 2013, exam tests for syndesmosis injury, systematic review. PMID 23222193. https://doi.org/10.1136/bjsports-2012-091702
5. Cohen et al 2020, SUSPECT trial protocol, suspected scaphoid fracture. PMID 32994236. https://doi.org/10.1136/bmjopen-2020-036998
6. Clementson et al 2020, scaphoid fracture guidelines. PMID 32175096. https://doi.org/10.1302/2058-5241.5.190025
7. Xu et al 2015, neglected posterior shoulder dislocation, systematic review. PMID 30035045. https://doi.org/10.1016/j.jot.2015.02.004
8. Gottlieb et al 2022, ultrasound for shoulder dislocation, meta-analysis. PMID 35094451. https://doi.org/10.1111/acem.14454
9. Bonnefoy et al 2006, ultrasound in acute knee trauma, 48 patients. PMID 16786321. https://doi.org/10.1007/s00330-006-0319-x
10. Tosun et al 2024, standing and lying knee films, 61 patients. PMID 37594525. https://doi.org/10.1007/s00330-023-10163-8
11. Kazemi et al 2023, Ottawa knee rule, meta-analysis of 18 studies. PMID 37215241. https://doi.org/10.22037/aaem.v11i1.1934
12. Bachmann et al 2004, Ottawa knee rule, systematic review. PMID 14734335. https://doi.org/10.7326/0003-4819-140-5-200403020-00013
13. Haj-Mirzaian et al 2020, hidden hip fracture in older patients, meta-analysis. PMID 32633673. https://doi.org/10.1148/radiol.2020192167
