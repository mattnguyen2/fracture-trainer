# Learning science evidence for the trainer

Research brief, 2026-12-24. Not app code, not user-facing copy. Recommendations only, except the decisions recorded in section 9.

## 1. Short answer

**Well supported:** answering before seeing the answer, feedback with explanations, spacing over days, and mixing look-alike categories. The closest radiology and ECG trials point the same way, but they are few and small.

**Not supported:** that AR teaches anatomy better than a 3D viewer or an atlas, that touching your own limb improves landmark accuracy, or that streaks and scores improve skill.

**Five changes the evidence argues for, in order:**

1. **Ask for confidence before feedback.** Learn asks after the reveal, so the tap is coloured by knowing the answer.
2. **Repeat the category, not only the film.** There are 30 cases, 3 per fracture type. A repeat can be passed by remembering the picture.
3. **Mix look-alikes on purpose.** The daily set mixes body regions. The benefit is largest when the categories resemble each other (Weber A/B/C, Colles/Smith).
4. **Add normal films, or never claim fracture detection.** No current case is keyed as a normal film.
5. **Build On Body as a palpation quiz first, with AR as an optional layer.** Test it against the existing 3D Identifier before claiming anything for it.

## 2. How this was built

- PubMed records were read as **abstracts**, unless marked "full text", which means I searched the paper's text for the quoted numbers. I did not read any paper end to end.
- Items marked "search summary" come from a web search result, not the paper. Check them before quoting.
- This is a targeted search, not a systematic review. "None found" means none found here.
- Effect sizes: d, g and SMD are all differences in standard deviations. About 0.2 is small, 0.5 medium, 0.8 large. They are not interchangeable across comparisons: a gain over *no teaching* is always far larger than a gain over *other teaching*.

| Grade | Meaning (my grading) |
|---|---|
| A | Meta-analysis of mostly controlled studies with a consistent direction |
| B | Randomized trial close to our task, or a meta-analysis with serious heterogeneity or bias |
| C | Small, indirect, non-randomized or conflicting |
| D | Reasoning only, no direct test found |

## 3. Core learning principles

### Retrieval practice (testing yourself)

| Finding | Effect | Grade |
|---|---|---|
| Testing vs restudy [1, full text] | g = 0.50 | A |
| With feedback vs without [1, full text] | g = 0.73 vs 0.39 | A |
| Final test a day or more later vs sooner [1, full text] | g = 0.69 vs 0.41 | A |
| First test is recognition vs cued recall [1, full text] | g = 0.29 vs 0.61 | A |
| Classroom quizzing, 222 studies, 48,478 students [2] | g = 0.499 | A |
| Transfer to new questions or contexts [3, full text] | d = 0.40; d = 0.21 with neither matching responses nor elaborated retrieval, 0.78 with both | A |
| Health professions: retention outcomes favoring testing [4] | 21 of 23 (SMD 0.12 to 2.5) | B |
| Health professions: transfer outcomes favoring testing [4] | 7 of 7 (SMD 0.33 to 1.1) | B |

- Multiple choice is a recognition format, the weaker one in [1]. A 2017 meta-analysis (Adesope) is reported to rate multiple choice more favorably, but I could not confirm its numbers, so none are used here.
- Multiple choice can plant the wrong options in memory. Feedback, immediate or delayed, reduces this [5].

### Spaced repetition

| Finding | Effect | Grade |
|---|---|---|
| Spaced vs massed online education, health professionals [6] | SMD 0.32 (0.13 to 0.51), moderate certainty | A |
| Same review, clinical behavior change [6] | SMD 0.67 (0.43 to 0.91) | B |
| Spaced repetition vs standard study, medical education [7] | SMD 0.78 (0.56 to 0.99) | B |
| Spaced vs massed retrieval [8, search summary] | g = 0.74 | A |
| Expanding vs equal intervals [8, search summary] | g = 0.034, no difference | A |
| Adaptive vs fixed schedule, 62 students [9] | Same scores, 38% more efficient | B |
| Spaced image diagnosis with **unique images each cycle**, 724 residents [10] | Long-term gain 15.2% vs 3.4% for bulk modules | B |

- Best gap depends on how long you want to remember: about 20 to 40% of a 1-week delay, 5 to 10% of a 1-year delay [11]. For one year that is roughly 18 to 36 days, so our 30-day top interval is reasonable.
- The best honest number for *an app like ours* is nearer **0.3** than 0.8.
- Anki studies are mostly observational and mixed. Keen students may simply use it more [12].

### Interleaving (mixing categories)

| Finding | Effect | Grade |
|---|---|---|
| Interleaved vs blocked, all materials [13] | g = 0.42 | A |
| Paintings (visual categories) [13] | g = 0.67 | A |
| Word lists: blocking wins [13] | g = -0.39 | A |
| ECG diagnosis, mixed vs blocked practice [14] | 46% vs 30% accuracy | B |
| Chest X-ray patterns, 40 students, overall [15] | 57% vs 43%, P = .03 | B |
| Same trial, **new** films [15] | 53% vs 40%, P = .10 | C |

- The effect grows when categories are similar to each other and cases within a category vary [13].
- A 2023 review found only 8 trials of spacing, interleaving or retrieval in radiology education, 5 of them positive [16]. "Proven in radiology" would overstate it.

### Comparing cases

- Case comparison vs other teaching: d = 0.50. It works better when the principle comes **after** the comparison [17, search summary]. Grade A in general, D for fractures.
- In ECG learning, asking novices to contrast confusable diagnoses raised accuracy, still seen at 1 week [18]. Grade B.

### Desirable difficulties

- "Desirable difficulty" is the umbrella for the effects above. It does not mean harder is better: a difficulty helps only if the learner can overcome it.
- Learners misjudge it. In a randomized physics study, students learned more with active teaching but **felt** they learned less [19]. Satisfaction ratings cannot stand in for learning.

### Feedback, confidence and gamification

- Errors made with high confidence are corrected more readily after feedback [20], but are also more likely to **come back** if the correction is forgotten [21]. This supports repeating confident errors soon.
- Among 115 orthopaedic trainees reading pediatric films, 7.8% of "definite" answers were wrong vs 23.7% of "probable" ones [22]. Confidence carries real information when it is taken with the answer.
- A 2026 randomized trial of a diagnosis quiz: leaderboards led to **3.3 times more cases** (785 vs 240) and **no better skill** (P = .40) [23]. Volume is not learning. Grade B, 71 participants.

### Radiograph practice

- Learning curves on a 234-case ankle bank: noisy to about 20 cases, steepest from 21 to 50, still rising at 234 [24].
- Median cases to reach a standard: 78 per body region at 80% (ankle: 366) [25]; 141 per region at 90% [22]. **We have 3 per type.** We can teach a classification, not certify a skill.
- Share of abnormal films in training (30%, 50%, 70%) did not change accuracy, but shifted the trade-off. Mostly-abnormal training gave more sensitivity (0.69 vs 0.51) and less specificity (0.66 vs 0.83) [26]. Our bank is beyond that range.

## 4. Body-based learning and palpation

| Study | Result | Grade |
|---|---|---|
| Body painting vs standard palpation teaching, 38 PT students, ultrasound check [27] | No difference in accuracy (P = .78); 45% found L4 | B |
| Body painting, hand anatomy [28] | No difference in retention at once or at 1 month; students liked it | C |
| Wearable hand-anatomy glove, two cohorts [29] | Alone: no advantage. Added to usual teaching: better short-term score, no long-term exam effect | B |
| Instructor hand gestures, randomized, 94 students [30] | Better recall (P < .001) and application (P = .015) | B |
| Learner pointing and tracing, 42 adults [31] | Better terminology and comprehension | B |
| Physical models vs other methods, 8 studies [32] | Better overall, spatial and long-term knowledge; not factual | B |
| Musculoskeletal self-examination [33] | Method description, no outcome data | D |

- **Palpation is hard to do accurately.** Residents checked by ultrasound were right 14% of the time at the medial knee joint line, 36% at the patellar tendon and 28% at the posterior tibial tendon [34].
- **So a learner saying "I found it" is not evidence that they did.** An on-body quiz with no external check can rehearse the wrong spot.
- Feedback helps hands-on skills: SMD 0.74 (0.38 to 1.09) in simulation training. Feedback **after** the attempt beat feedback during it for novices' retention [35].
- No trial found of learners palpating their **own** limb with a landmark accuracy outcome.

## 5. AR in anatomy education

| Comparison | Result | Grade |
|---|---|---|
| AR vs other methods, RCTs, 2024 [36] | SMD **-0.02** (-0.39 to 0.34) | A |
| VR vs other methods, same review [36] | SMD 0.58 (0.22 to 0.95), I² = 87% | B |
| AR vs traditional, 5 studies, 508 people [37] | -0.8 percentage points, P = .73 | A |
| **AR vs 2D methods**, same review [37] | **-5.7 points, P = .024 (AR worse)** | B |
| AR vs traditional, 5 studies [38] | +0.07 points (-7.0 to 7.2) | A |
| AR and VR **pooled together**, 27 studies [39] | SMD 0.40 (0.22 to 0.60); 0.52 as a supplement | B |
| AR since 2020, 17 studies [40] | 12 of 17 non-significant; considerable risk of bias | B |
| **3D visualization** vs other methods [41] | Spatial d = 0.50 (0.20 to 0.80); factual d = 0.30 (0.02 to 0.62) | B |

**The apparent conflict:** [39] is positive because it pools VR with AR. Reviews that isolate AR find about zero. Do not cite [39] as evidence for AR.

**AR vs a 3D screen viewer.** This is the comparison that matters to us, and I found no meta-analysis of it. The closest trials:

- Lower-limb anatomy, 58 students: AR headset 47.8%, desktop 3D 38.5%, atlas 50.9%. No overall difference (AR vs desktop P = .24). Students with **low spatial ability** did better with AR than desktop 3D (49.2% vs 33.4%, P = .015), but no better than with the atlas [42].
- A follow-up found stereo depth itself added nothing (47.9% vs 49.1%) [43]. That is mildly good news for phones, which have no stereo view.
- The same mobile app with and without AR, 44 students: no immediate difference (P = .10). AR forgot less at 14 days, reported descriptively only [44].

**AR on the learner's own body:**

- A "magic mirror" muscle-painting activity, 288 students: better knowledge retention, but also **more time on task** [45]. The gain cannot be credited to AR alone. Grade C.
- A magic mirror vs radiology atlases: comparable outcomes [46]. Grade C.
- A depth-camera system overlaid anatomy with a mean error of **0.96 cm** [47]. That can be larger than the landmark being taught. Phone accuracy on a limb is unknown and must be measured.

**Fractures specifically:** 40 students classifying jaw fractures in mixed reality vs 2D images: no accuracy difference, 2D was faster, mixed reality was liked more [48]. In 100 students, 3D **printed** models did improve pelvic fracture classification [49].

## 6. What this means for each feature

### Classification drills (Learn, Rounds, Compare)

| Design choice | Verdict | Do |
|---|---|---|
| Answer first, then explanation | Supported (A) | Keep. Explain wrong options too |
| Expanding 1-3-7-14-30 ladder | Spacing supported; the expanding shape is neutral (A) | Keep. Do not claim the ladder is optimal |
| Wrong or confident-wrong returns next day | Supported in principle (B); exact day untested | Keep |
| Confidence asked **after** feedback | **Weak.** The studies above take confidence with the answer | Move to after the last answer, before any correctness is shown. If answers must reveal one by one, ask on Classify only, before its feedback |
| Same film on every repeat | **Weak.** The best image trial used new images each cycle [10] | Show an unseen film of the same category when one exists. Report first-attempt accuracy separately |
| Round-robin across body regions | Partly supported | Good variety, but add look-alike pairs from the same system. Due reviews are not mixed by type today |
| Compare mode, features shown after the answer | Supported (A general, B for ECG) | Keep. Feed misses into it: missed Weber B, then a B vs C pair |
| Multiple choice only | Acceptable, weaker format | Try one short "name it before the options appear" step on repeats |
| Rounds withholds feedback to the end | Supported: delayed feedback also works [5] | Keep, and prompt review of misses |
| 45-second timer | No evidence found | Keep it soft. Make no speed claims |
| Streaks, share card | Volume yes, skill no [23] | Keep low-key. Never show a streak as progress in skill |

**Unsupported line in our own spec:** case-flow.md §2 says "changing answers teaches guessing". Exam studies point the other way: changes are more often wrong to right (2.8 vs 1.0 per student [50]; same direction in a scoping review [51]). Locking is still right because feedback appears at once. Only the stated reason should change.

### Paired Decide

- **Supported by analogy:** same injury, two settings, then an explicit contrast line. That is a case comparison with the principle given afterward [17]. No trial tests this format in fracture care. Grade D for our exact use.
- **Risk:** fixed order means the rural answer always follows the standard explanation. Rural accuracy is therefore cued, and cannot be compared fairly with standard accuracy.
- **Do:** keep the fixed order for teaching. Before the contrast line, ask "what changed the answer?" with the constraint as the choice. For any study, randomize the order or test rural decisions alone on new cases.
- **Do:** include some pairs where the answer does **not** change, or learners will learn "rural means pick the other one". The validator currently rejects a field key that copies the standard one, so this needs a spec decision.

### Walkthrough

- **Supported:** interactive patient cases vs traditional teaching give similar knowledge (SMD 0.11, -0.17 to 0.39) and better skills (SMD 0.90, 0.49 to 1.32), with low-quality evidence overall [52].
- **Supported design features:** repetition to mastery, advance organizers, better feedback and explicit contrasts [53].
- **Supported:** prompted reflection. Novices given cues scored 0.58 vs 0.41 with free reflection, 2 weeks later. There was **no transfer** to neighboring diagnoses that were not studied [54].
- **Do:** add one cue at the gate ("which finding would change your plan?"). Follow each walkthrough with a different case testing the same decision, days later.
- **Do not assume** that slow information release beats showing the whole case. I found no trial that settles it.
- **Do not claim** better real-world decisions. We measure taps on options.

### On Body AR quiz (proposed)

No spec for this exists in the repo, so this assumes: the app names a landmark, the learner finds it on their own limb, and AR shows where it should be.

| Design choice | Verdict |
|---|---|
| Recall first: learner points **before** any overlay | Supported (A for retrieval, B for feedback after the attempt) |
| Overlay visible while searching | Avoid. It turns recall into tracing |
| Touch and movement cues ("slide down to the tip, then turn your foot") | Plausible (C). Cheap and needs no AR |
| Used alongside films and the 3D Identifier | Supported as a supplement, not a replacement [29] |
| AR overlay graded as correct or incorrect | **Not supportable** until phone error is measured. Show a zone, not a point |
| Self-rated "found it" fed into accuracy | Avoid. Log it separately as practice |

**Smallest useful version:** no camera. Name a landmark, learner finds it, then the 3D model and a self-check cue appear ("the bone should end under your finger"). Tie each landmark to a film: feel the distal fibula, then read the Weber film.

**AR go/no-go:** proceed only if median overlay error, checked by an examiner or ultrasound on varied limbs, is smaller than the zone being taught. Set the limit per landmark before testing.

**Guardrails:** own healthy limb only, never an injured one, never "check your ankle". Camera frames stay on the device and are not stored. Offer an equal non-AR path for learners with limb difference, limited reach or no suitable phone.

## 7. Claims we can and cannot make

| Claim | Status | Use instead |
|---|---|---|
| "Uses retrieval practice and spaced repetition, methods shown to improve retention" | **OK** | As written |
| "Mixes look-alike fractures, which helps people tell visual categories apart" | **OK** once look-alikes are mixed on purpose | |
| "Proven to improve fracture classification" | **No.** The app is untested | "Built on tested learning methods. The app itself has not been studied yet" |
| "Learn twice as fast" or any percentage | **No** | Leave out |
| "AR helps you learn anatomy better" | **No.** Pooled effect is about zero | "Another way to practice landmarks" |
| "Feeling it on your own body makes it stick" | **No.** Direct studies are mostly null | "Connect the film to a landmark you can feel" |
| "Improves palpation skill" | **No.** Never measured | Leave out |
| "Trains you to spot fractures" | **No.** No normal films | "Practice classifying fractures" |
| "Mastered" or "competent" | **No.** 3 cases per type | "3 of 3 correct so far" |
| "Matched to your learning style" | **No.** Not something the app does | Leave out |
| "Students love it, so it works" | **No.** Liking and learning can diverge [19, 28, 48] | Report them separately |
| "Improves patient care" | **No** | Leave out |

## 8. How to validate the app

### Kirkpatrick levels, applied

| Level | For us | Realistic? |
|---|---|---|
| 1 Reaction | Usability, would use again | Yes, but proves nothing about learning |
| 2 Learning | Accuracy on **unseen** films, immediate and delayed | **Yes. The main target** |
| 3 Behavior | Performance on rotation, supervisor-rated reads | Hard; needs a partner school |
| 4 Results | Missed fractures, patient outcomes | Not feasible. Do not imply it |

The levels are a filing system, not a quality score. Published critiques say they suit only simple, short-term designs, wrongly assume each level causes the next, and ignore how and why something works [55, 56]. A strong Level 2 trial beats a weak Level 3 survey.

### Which design answers which question

| Question | Design | Watch for |
|---|---|---|
| Is the test itself fair? | Pilot: students vs residents vs attendings on the same films | Do this first. Use Kane's four inferences: scoring, generalization, extrapolation, implications [57] |
| Does the app teach anything? | Randomized waitlist | Easy to win: online learning vs nothing is about 1.0, vs other teaching about 0.12 [58]. Weak evidence |
| Is it better than usual study? | Parallel randomized trial, **equal time**, same content | Log minutes. Without this, more practice looks like a better app |
| Does one feature help? | **Within-person**: randomize fracture types to version A or B for each learner | Best value for a solo builder |
| On Body vs 3D Identifier | Randomized crossover with **different landmark sets** per period | You cannot unlearn: never reuse content. Test for order effects |
| Works across a class? | Cluster randomized | Needs many classes and cluster-adjusted analysis |

### Learners needed (80% power, two-sided 5%)

My own calculation, normal approximation. The within-person column assumes a 0.5 correlation between conditions. Add 20 to 30% for dropout.

| True effect | Two groups, per group | Within-person, total |
|---|---|---|
| 0.2 | 393 | 197 |
| 0.3 | 175 | 88 |
| 0.4 | 99 | 50 |
| 0.5 | 63 | 32 |
| 0.8 | 25 | 13 |

A 20-per-group AR study can only detect very large effects, and a null result from one does **not** show equivalence. To claim "as good as", set a margin in advance and run an equivalence test [59]: at ±0.3, about 191 per group.

### Recommended first study

1. **Question:** does same-system interleaving beat blocked practice for classifying **new** films?
2. **Design:** within-person. Each learner gets half the fracture types interleaved, half blocked, assigned at random.
3. **Primary outcome:** accuracy on unseen films at 2 to 4 weeks. One outcome, fixed in advance.
4. **Secondary:** immediate accuracy, confidence calibration, minutes used, new-film vs seen-film gap.
5. **Size:** 50 completers for an effect of 0.4, so recruit about 65.
6. **Needed first:** more films per type, a held-back test set never shown in the app, and two independent readers agreeing on each key.
7. **Before any data:** ethics review or a written exemption, consent, preregistration. v1 has no accounts and aggregate analytics only, so study data needs its own separate, consented process.
8. **Report with** GREET for the teaching [60] and CONSORT for the trial, with the crossover extension where it applies [61].

**On Body study, later:** same landmarks taught by On Body, by the 3D Identifier, and by written palpation steps with no AR. The third arm matters: without it, a gain could come from touching, not AR. Primary outcome: distance from the true landmark by ultrasound or a blinded examiner, on **another person**, at 2 weeks. Measure spatial ability at the start, since it may change who benefits [42].

## 9. Decisions

**All decided by Mathew, 2026-12-24. Item 1 was built 2026-12-25 (DECISIONS.md).**

1. **The confidence tap moves before feedback, on Classify only:** after the learner picks an answer, before right or wrong shows. Every question keeps its immediate explanation. The rating no longer covers Decide, so "confident and wrong" is judged on Classify alone.
2. **Some paired cases may keep the same answer in the rural setting.** The author marks the pair as deliberate and explains why the setting does not change the answer. The validator still rejects unmarked copies and simple rewording. Only some pairs, so that "rural" does not come to mean "pick the other one".
3. **On Body starts without a camera:** the app names a landmark, the learner finds it, then checks. Next step is a short spec for this version only, starting with ankle landmarks. Camera AR may come later as an enhancement. The app makes no claim that On Body or AR teaches better than other methods.
4. **The next content batch goes deeper:** more cases in a few look-alike systems, not more fracture types.
5. **The same batch adds a small set of normal films per region,** instead of a statement that the app does not teach detection. Until those films ship, the app still makes no detection claim (section 7).

**To settle when the batch is specced:** which systems and how many films; what Classify and Decide ask on a normal film; and "No fracture" as an option on fracture cases too, or its presence gives the answer away.

## 10. Gaps in this brief

- No study tests this app, Paired Decide, or an on-body AR quiz on the learner's own limb.
- I did not assess risk of bias study by study. Heterogeneity was large in many of these reviews.
- Most trials test students within hours to weeks. Little is known about retention over a year.
- Phone AR feasibility (browser support, limb tracking) was not researched.

## Sources

1. Rowland 2014, testing vs restudy meta-analysis. https://doi.org/10.1037/a0037559
2. Yang 2021, classroom quizzing meta-analysis. https://doi.org/10.1037/bul0000309
3. Pan & Rickard 2018, transfer meta-analysis. https://doi.org/10.1037/bul0000151 (full text: https://sc-pan.github.io/pdf/PR_2018.pdf)
4. Green 2018, BEME Guide 48, test-enhanced learning. https://doi.org/10.1080/0142159X.2018.1430354
5. Butler & Roediger 2008, multiple choice and feedback. https://doi.org/10.3758/mc.36.3.604
6. Martinengo 2024, spaced digital education meta-analysis. https://doi.org/10.2196/57760
7. Maye 2026, spaced repetition in medical education meta-analysis. https://doi.org/10.1111/tct.70353
8. Latimier 2021, spaced retrieval meta-analysis. https://doi.org/10.1007/s10648-020-09572-8
9. Kerfoot 2010, adaptive spacing RCT. https://doi.org/10.1016/j.juro.2009.10.005
10. Kerfoot 2010, histopathology diagnosis RCT. https://doi.org/10.1016/j.jamcollsurg.2010.04.023
11. Cepeda 2008, optimal gaps. https://doi.org/10.1111/j.1467-9280.2008.02209.x
12. Frappa 2026, Anki systematic review. https://doi.org/10.1007/s40670-026-02643-5
13. Brunmair & Richter 2019, interleaving meta-analysis. https://doi.org/10.1037/bul0000209
14. Hatala 2003, mixed ECG practice. https://doi.org/10.1023/a:1022687404380
15. Rozenshtein 2016, interleaved chest X-ray teaching. https://doi.org/10.1016/j.jacr.2016.03.031
16. Thompson 2023, radiology education systematic review. https://doi.org/10.1016/j.jacr.2023.08.028
17. Alfieri 2013, case comparison meta-analysis, Educational Psychologist 48(2):87-113. https://www.lrdc.pitt.edu/Schunn/papers/ContrastingCasesMeta-AlfieriEtAl2013.pdf (link did not return the PDF on 2026-12-24)
18. Ark 2007, contrastive ECG learning. https://doi.org/10.1111/j.1365-2929.2007.02688.x
19. Deslauriers 2019, actual vs felt learning. https://doi.org/10.1073/pnas.1821936116
20. Carpenter 2018, hypercorrection in class. https://doi.org/10.1080/09658211.2018.1477164
21. Butler 2011, high-confidence errors return. https://doi.org/10.3758/s13423-011-0173-y
22. Starvaggi 2026, orthopaedic trainees, pediatric films (cohort). https://doi.org/10.1097/BPO.0000000000003446
23. Kristensen 2026, leaderboard RCT. https://doi.org/10.1093/ced/llag384
24. Pusic 2011, radiograph learning curves. https://doi.org/10.1097/ACM.0b013e3182178c3c
25. Lee 2019, cases to competency (cohort). https://doi.org/10.1002/aet2.10329
26. Pusic 2012, abnormal-case prevalence RCT. https://doi.org/10.1111/j.1365-2923.2011.04165.x
27. Scogin 2024, body painting and palpation RCT. https://doi.org/10.1080/10669817.2023.2278264
28. Jariyapong 2016, body painting, hand. https://doi.org/10.3402/meo.v21.30833
29. Smyth 2021, embodied hand anatomy. https://doi.org/10.1002/ase.1987
30. Yohannan 2022, "Air Anatomy" RCT. https://doi.org/10.1002/ase.2088
31. Macken & Ginns 2014, pointing and tracing. https://doi.org/10.3109/0142159X.2014.899684
32. Yammine 2016, physical models meta-analysis. https://doi.org/10.1007/s10459-015-9644-7
33. Canoso 2020, musculoskeletal self-examination. https://doi.org/10.1016/j.aanat.2019.151457
34. Mehta 2018, resident palpation accuracy. https://doi.org/10.1002/jum.14523
35. Hatala 2014, feedback meta-analysis. https://doi.org/10.1007/s10459-013-9462-8
36. Salimi 2024, VR and AR meta-analysis. https://doi.org/10.1002/ase.2501
37. Bölek 2021, AR meta-analysis. https://doi.org/10.1038/s41598-021-94721-4
38. Moro 2021, VR and AR meta-analysis. https://doi.org/10.1002/ase.2049
39. García-Robles 2024, pooled XR meta-analysis. https://doi.org/10.1002/ase.2397
40. Williams 2025, AR systematic review. https://doi.org/10.1002/ca.24234
41. Yammine 2015, 3D visualization meta-analysis. https://doi.org/10.1002/ase.1510
42. Bogomolova 2020, AR vs desktop 3D vs atlas RCT. https://doi.org/10.1002/ase.1941
43. Bogomolova 2023, stereo vs mono AR RCT. https://doi.org/10.1002/ase.2164
44. Noll 2017, mobile AR RCT. https://doi.org/10.2196/mhealth.7943
45. Barmaki 2019, AR body painting. https://doi.org/10.1002/ase.1858
46. Bork 2019, magic mirror. https://doi.org/10.1002/ase.1864
47. Ma 2016, magic mirror precision. https://doi.org/10.1002/ca.22675
48. Dirr 2026, mixed reality fracture classification RCT. https://doi.org/10.3390/jcm15083018
49. Yan 2023, 3D printed pelvic fractures RCT. https://doi.org/10.1016/j.jsurg.2022.10.016
50. Merry 2021, answer changing. https://doi.org/10.1152/advan.00090.2020
51. Coffey 2024, answer changing scoping review. https://doi.org/10.1016/j.nedt.2023.106052
52. Kononowicz 2019, virtual patients meta-analysis. https://doi.org/10.2196/14676
53. Cook 2010, virtual patients meta-analysis. https://doi.org/10.1097/ACM.0b013e3181edfe13
54. Mamede 2019, guided reflection. https://doi.org/10.1111/medu.13829
55. Yardley & Dornan 2012, Kirkpatrick critique. https://doi.org/10.1111/j.1365-2923.2011.04076.x
56. Allen 2022, outcome evaluation critique. https://doi.org/10.1111/medu.14654
57. Cook 2015, Kane's validity framework. https://doi.org/10.1111/medu.12678
58. Cook 2008, internet-based learning meta-analysis. https://doi.org/10.1001/jama.300.10.1181
59. Lakens 2017, equivalence testing. https://doi.org/10.1177/1948550617697177
60. Phillips 2016, GREET. https://doi.org/10.1186/s12909-016-0759-1
61. Dwan 2019, CONSORT crossover extension. https://doi.org/10.1136/bmj.l4378
