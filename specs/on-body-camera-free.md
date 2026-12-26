# On Body, camera-free: spec (2026-12-24)

Spec only, nothing is built. Follows DECISIONS.md 2026-12-24 and `learning-science-evidence.md` sections 4, 6 and 7.

**The idea:** the app names a landmark. The learner finds it on their own healthy ankle, commits to an answer, then checks against our 3D bones and reads why it matters in a fracture.

**Must exist first:** the own-model ankle and foot in the app. Today the app ships the interim Open3DModel ankle. Our bones are frozen but not shipped, and are bones only, with no tendons (section 4).

## 1. Flow

One round is the 6 landmarks in section 3, one at a time, no timer. The learner can stop at any point.

| Step | Screen | Rule |
|---|---|---|
| 0. Set up | Safety copy (section 5). Pick left, right or "Use the model only" | Shown at the start of every round |
| 1. Prompt | "Find your **navicular tuberosity**. Keep a finger on it." Buttons: **Found it**, **Can't find it**, **Skip**, **It hurts** | Name only. No picture, hint or bone name beyond the landmark's own |
| 2. Confidence | Guessed / Fairly sure / Certain | Asked before anything is shown. Skipped after "Can't find it" |
| 3. Commit | "Now tap the same spot on the model." Bones have no labels or highlight | Same neutral start view every time, so the camera gives nothing away. One tap, then **Lock in** |
| 4. Check | The zone lights up beside the learner's pin, with the feel cue, one movement or touch test, and the common wrong spot | The app grades the pin only |
| 5. Self-check | "Where was your finger?" On it / Close / Somewhere else / Can't tell | Four equal buttons, no color, no praise |
| 6. Why it matters | Fracture link, sources, film link if there is one | |

- "Can't find it" goes straight to step 4, then 6. It counts as an attempt.
- **Order:** never-seen landmarks first, then missed or unsure ones, then the oldest. No due dates or daily-set changes in v1.
- **End of round:** two separate lines, for example "Model: 4 of 6 in the zone" and "Your own check: 3 on it, 2 close, 1 can't tell". Never one combined score.

## 2. Keeping it honest

The app cannot see the finger, and people are poor judges of this: residents checked by ultrasound found the posterior tibial tendon 28% of the time (evidence brief, ref 34). So:

1. **Commit before the reveal.** The answer stays hidden until the learner has searched, rated confidence and locked a pin.
2. **Grade only what the app can see.** The pin shows whether they know where the landmark is. It does not show where their finger was, and the app says so: "We can check your pin. Only you can check your finger."
3. **Use a test the wrong spot would fail.** "Turn your foot out: the cord should tighten" is better than "Does it feel right?"
4. **Name the common wrong spot,** so "Close" and "Somewhere else" are easy to admit.
5. **Give no reason to overclaim.** No streak, share card, badge or accuracy credit. "Can't tell" is as easy to tap as "On it".
6. **Show a zone, not a point.** Bodies differ from one donor's bones.

**Never say:** "correct" about the finger, "mastered", "improves palpation", or that touch makes it stick.

## 3. Landmarks and why they matter

Each feel cue below now has at least two agreeing sources (checked 2026-12-24, evidence in section 3a). The **common wrong spot** column is still a draft: see 3a. Fracture links were checked in the sources listed below, mostly abstracts. The reviewer still checks every cue on a real ankle (section 11).

| Landmark | Feel cue and test | Common wrong spot (draft) | Fracture link | Film |
|---|---|---|---|---|
| Medial malleolus | Bony bump on the inner ankle. Follow it down to its rounded lower edge, the tip [13, 14, 15, 16] | Navicular tuberosity, further forward and lower | Ottawa ankle rule: tenderness at the back edge (lowest 6 cm) or tip [1, 2]. The deltoid ligament starts here, so check it in every fibular fracture [3] | Weber |
| Lateral malleolus | Bony bump on the outer ankle, lower and further back than the inner one. Follow it to its tip [13, 14, 17] | The front edge, not the tip and back edge | Same Ottawa points on the fibula [1, 2]. Weber A breaks here, below the syndesmosis [3] | Weber |
| Achilles tendon | Thick cord above the heel. Pull the foot up toward the shin: it tightens. Follow it down to the back of the heel bone [18, 19, 20, 21, 22] | Too high, in the calf | It can pull off a piece of the calcaneus. The fragment threatens the skin: 4 of 9 operated patients had skin or soft tissue compromise [4, 5] | None yet |
| Peroneal (fibular) tendons | Cords just behind the lateral malleolus. Turn the sole outward against gentle resistance: they stand out [13, 23, 24, 25] | The fibula itself, or the Achilles further back | They can be unstable with a calcaneus fracture: about 12% to 30% across studies, depending on how it was tested. A small fleck off the fibula is a clue [6, 7, 8] | None yet |
| Base of 5th metatarsal | Bump on the outer edge of the foot, in front of and below the lateral malleolus [13, 14, 16, 26] | The cuboid, just behind it | Ottawa foot rule point [1, 2]. The peroneus brevis and the plantar fascia can each pull off a fragment [9, 10] | None yet |
| Navicular tuberosity | Bump on the inner side of the foot, in front of the medial malleolus [13, 14, 27] | Medial malleolus, or the talar head just behind it | Ottawa foot rule point [1, 2]. An avulsion here can involve the posterior tibial tendon [11]. An extra bone here can look like a fracture: found in 23% of patients at one foot clinic [12] | None yet |

- **Ottawa wording:** describe it as a rule clinicians use on injured patients, which also includes where the pain is and whether they can bear weight. Never ask learners to apply it to themselves.
- **Film link:** opens the Weber reference page (`/browse/weber`), after step 5 only. It must not open a case, which could give away a daily-set answer. The other four show no film until a licensed one ships.

### 3a. Evidence for the feel cues

Pages were read directly unless marked. Quotes are exact. Sources 13, 14 and 18 are older textbooks (1910s), used for where things are, not for clinical advice.

| Landmark | What the sources say | Result |
|---|---|---|
| Medial malleolus | OpenStax: "the large bony bump found on the medial side of the ankle region" [16]. Davis: "large and flat and has a somewhat rounded lower edge" [13]. Gray: "a broad prominence" [14]. QUT: its front, back and lower borders can each be felt [15] | **Agree.** Small rewrite: the tip is a rounded edge, not a point |
| Lateral malleolus | Davis: its tip is "2 cm. (3/4 in.) below and behind the internal" [13]. Gray: the medial one is "at a higher level and somewhat farther forward" [14]. QUT: trace the front border to the apex, then the back border [17] | **Agree.** Added "further back" |
| Achilles tendon | Place: QUT says it can be felt from "the middle 1/3 of the posterior calcaneus" up to the calf muscle [19]. Butler also puts the insertion on the back of the calcaneus [20]. Movement: Davis says it "can be made tense" by "dorsally flexing the foot" [18]. Elastography found it stiffer with more dorsiflexion [21], and that it goes slack as the ankle plantarflexes passively [22, abstract] | **Draft was wrong way round. Rewritten** from foot down to foot up |
| Peroneal (fibular) tendons | Place: Davis says they run around the "posterior and lower edge" of the lateral malleolus [13]. TeachMeAnatomy agrees [25]. Movement: QUT says the peroneus longus is best found when the subject everts "against resistance" [23]. Davda: feel them behind the malleolus "on resisted ankle dorsiflexion and eversion" [24] | **Agree on resisted eversion.** Added the resistance |
| Base of 5th metatarsal | Davis: "the large bony prominence 6 cm. (2 1/2 in.) below and in front of the external malleolus" [13]. Gray: "prominent", forward of the bump below and in front of the lateral malleolus [14]. Kenhub: "seen and felt on the lateral border of the foot" [26]. OpenStax: a bony bump on that border [16] | **Agree on place. Rewritten:** "halfway" dropped |
| Navicular tuberosity | Davis: felt "4 cm. (1 1/2 in.) below and in front of the internal malleolus" [13]. Gray: "palpable about 2.5 to 3 cm. in front of the medial malleolus" [14]. QUT: the next bump behind the medial cuneiform, "easily identified in most individuals" [27] | **Agree on place, not distance.** "Below" dropped |

**Where sources disagree or fall short:**

1. **Achilles, foot up or down.** No source we read says pointing the foot down tightens it to the touch. Pushing down hard against resistance probably does, but that is our reasoning, not a source. Only Davis describes the foot-up test by feel. The other two measured it, and in [21] the change was not significant in every knee position.
2. **Peroneals, ankle position.** QUT adds slight plantarflexion [23] and Davda adds dorsiflexion [24], so the cue names neither. Davis makes them visible the opposite way, by "sharply adducting the foot" [18], which stretches them. How a seated learner supplies the resistance (a hand or a chair leg) has no source. The reviewer should settle it.
3. **5th metatarsal, "halfway".** Only OpenStax gives it: "at the midpoint along the lateral border of the foot" [16]. A second textbook excerpt appeared in search but could not be opened. Restore the word if a second source is read.
4. **Navicular, distance and "below".** 4 cm against 2.5 to 3 cm, so give no distance. Only Davis says "below" outright. An accessory bone can make the bump much larger [27].
5. **Common wrong spots.** No source shows which mistakes learners actually make, so do not call them common in the app yet. "Easy to confuse with" is safer. Two neighbors do have two sources for position: the cuboid is just behind the 5th metatarsal base [18, 28], and the talar head is just behind the navicular tuberosity [29, 30]. The others remain drafts.

## 4. The 3D check

- **Bones needed:** tibia and fibula (own-leg), calcaneus and navicular (own-hindfoot), fifth metatarsal (own-forefoot). None has a Tier C mark. The calcaneus keeps its donor-variant label.
- **Tendons:** we have no tendon meshes. The zone sits on the bone beside the tendon: the back of the calcaneus for the Achilles, the back of the lower fibula for the peroneals. Step 3 asks for that bone surface, and step 4 says "Tendon not shown". Do not borrow tendons from Open3DModel.
- **Zones:** a center on the mesh plus a radius in mm, placed by a written rule that can be checked. Set each radius from the size of the landmark, before testing with learners.
- **Tier C and D bones are excluded** from every prompt, zone and answer. If any part of a bone is Tier C, or proposed as Tier C and undecided, the whole bone is out. They may appear as unlabeled background.
- **Label:** "Source-checked · Not expert-reviewed", with the NLM credit.
- **Left side:** the model is a right foot. Mirror it for a left ankle and say so.

## 5. Safety copy

Before every round:

> Use your own healthy ankle. Press gently, with no more than fingertip pressure. Skip this if that ankle or foot is injured, sore, numb, swollen, has broken skin or had recent surgery. Stop if anything hurts.

**It hurts** is on every screen where the learner is touching their ankle. It ends the round:

> Stop pressing. This app cannot tell you what is causing pain. If it is bad, does not settle, or follows an injury, see a clinician.

- Nothing about pain is stored, and the app asks no follow-up questions.
- Never write "check your ankle" or "if it is tender, you need an X-ray".
- The standard "Not for clinical use" footer stays on every screen.
- Own body only. No instructions for examining someone else.

## 6. Accessibility

- **Seated is the default:** "Sit down and rest your ankle on the other knee, or on a chair." No standing, balancing or walking step. Every movement test works seated.
- **One hand:** one hand stays on the ankle, so every control works with the other thumb.
- **One side only:** the learner uses whichever ankle is healthy and reachable. No step compares left with right, or needs both feet.
- **Use the model only:** same landmarks, no touching, steps 1 and 5 removed. For limb difference, limited reach, reduced feeling, pain or preference. No reason is asked, and it is not presented as the lesser option.
- **No dragging or no WebGL:** step 3 becomes four written locations to choose from. This also serves screen readers. The normal 3D structure list stays hidden until step 4, because it names the answer.
- No timer. Respect reduced motion. Never rely on color alone. Test at 390 px.

## 7. Data stored

On the device only, inside the existing `ft:v1` progress, as an optional `onBody` field. Old saves stay valid.

```ts
onBody?: Record<string /* landmark id */, {
  attempts: number;            // reached step 4 after touching
  modelAttempts: number;       // times step 3 was locked in, model-only rounds included
  modelHits: number;           // locked answers that were right
  lastModelHit: boolean | null;
  confidence: Confidence | null;   // latest, null after "Can't find it"
  lastCheck: "on" | "close" | "off" | "cant-tell" | "not-found" | null; // null = model only
  lastSeen: string;            // YYYY-MM-DD
}>
```

- **Not stored:** pain, side, skip reasons, or whether someone chose model-only for a health reason.
- Never feeds Learn accuracy, streaks, the daily set or analytics events.
- `migrate()` and `parseImport()` drop fields they do not know, so both must learn `onBody`. Export and import must round-trip it. Unknown landmark ids are dropped on import.

## 8. Content and validator

`content/on-body/ankle.json`. No landmark text in components.

```jsonc
{
  "region": "ankle",
  "model": "own-ankle-foot",             // placeholder id for the own-model region
  "landmarks": [{
    "id": "navicular-tuberosity",
    "name": "Navicular tuberosity",
    "kind": "bone",                      // bone | tendon
    "zone": {
      "structure": "navicular",          // bone the zone sits on
      "center": [0, 0, 0], "radiusMm": 0,   // set at build time
      "rule": "how the center was chosen"
    },
    "tendonNote": null,                  // required for kind "tendon"
    "feelCue": "", "selfTest": "", "commonMiss": "",
    "textCheck": { "options": ["", "", "", ""], "correctIndex": 0 },
    "fractureLink": "",
    "reference": null,                   // Browse system slug, or null
    "sources": { "feel": ["label", "label"], "fracture": ["label"] }
  }],
  "sources": [{ "label": "", "url": "" }]
}
```

Anatomy structures also need a new `tier` field (`A` to `D`), copied from the own-model decisions.

**The validator rejects:**
- a zone on a bone that is missing, Tier C or D, or has no tier
- a model that is not our own, or has no credit row
- a zone center more than 2 mm off its bone, no radius, or no rule
- fewer than two feel sources, no fracture source, or a source label that does not exist
- a tendon without a `tendonNote`
- a `textCheck` without exactly four different options and one valid answer
- a `reference` that is not a Browse page
- empty text, duplicate ids, or an em dash

**Other tests:** nothing before step 4 shows the zone, cue or answer; every touching screen has "It hurts"; progress migration and export round-trip; the round works offline after the model has been opened once.

## 9. Later: camera AR

An optional extra, never a replacement or a requirement. **No claim that AR teaches better.** Pooled trials of AR against other methods show about no difference (evidence brief, section 5). Allowed wording: "Another way to practice landmarks."

- Build only if measured overlay error, checked by ultrasound or an examiner on varied limbs, is smaller than the zone. Set the limit per landmark first.
- The overlay appears after step 3, never during the search, and does not grade the finger.
- Camera frames stay on the device and are not stored. Needs its own spec.

## 10. Not in v1

Other body regions, due dates, examining a partner, hints, sound or haptics, and any score for finger position.

## 11. Decided by Mathew, 2026-12-24

1. **Waits for the own-model ankle in the app.** No launch on the interim model: zones placed on one do not fit the other.
2. **Lives inside 3D Identifier** as a Model / On Body toggle, not as a home card.
3. **Reviewer:** the 3D ankle's reviewer checks all six targets and feel cues on a real ankle before release.
4. **Feel cues:** two agreeing sources each before they ship.

## Sources

Read as PubMed abstracts unless marked. Before shipping, check each claim against the 2/3-pass rule.

1. Bessen 2009, states both Ottawa rules (relevant text read). [DOI](https://doi.org/10.1136/bmj.b3056)
2. Archives of Trauma Research 2015, states both rules (relevant text read). [PMC4475341](https://pmc.ncbi.nlm.nih.gov/articles/PMC4475341/)
3. StatPearls: Ankle Fracture, as already cited in `content/anatomy/ankle.json`. [PubMed](https://pubmed.ncbi.nlm.nih.gov/31194464/)
4. Hong 2022, calcaneal tuberosity avulsions, 9 patients. [DOI](https://doi.org/10.1016/j.injury.2021.12.046)
5. Liu 2024, review of the same injury. [DOI](https://doi.org/10.1016/j.injury.2023.111207)
6. Mahmoud 2018, meta-analysis: 29.3% overall. [DOI](https://doi.org/10.1053/j.jfas.2017.11.032)
7. Vosoughi 2023: 16.7%, tested during surgery. [DOI](https://doi.org/10.1177/10711007231175666)
8. Ketz 2016: 11.6% tested during surgery, 30% on imaging. [DOI](https://doi.org/10.1097/BOT.0000000000000494)
9. He 2022, fifth metatarsal base avulsions. [DOI](https://doi.org/10.1186/s13047-022-00571-2)
10. DeVries 2015, fifth metatarsal base anatomy, 10 cadavers. [DOI](https://doi.org/10.1053/j.jfas.2014.08.019)
11. Davis 1993, navicular tuberosity avulsion, case report and review. [PubMed](https://pubmed.ncbi.nlm.nih.gov/8519120/)
12. Alsager 2022, accessory navicular, 503 clinic patients. [DOI](https://doi.org/10.5144/0256-4947.2022.327)

Feel cues (section 3a):

13. Davis, Applied Anatomy, Surface Anatomy of the Foot. [Page](https://chestofbooks.com/health/anatomy/Human-Body-Construction/Surface-Anatomy-Of-The-Foot.html)
14. Gray, Anatomy of the Human Body (1918), Surface Anatomy of the Lower Extremity, online copy. [Page](https://www.theodora.com/anatomy/surface_anatomy_of_the_lower_extremity.html)
15. Queensland University of Technology (QUT) podiatry anatomy, medial malleolus. [Page](https://podiatry-anatomy-app.qut.edu.au/content/osteology/medial-malleolus.html)
16. OpenStax, Anatomy and Physiology 2e, 8.4 Bones of the Lower Limb. [Page](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb)
17. QUT, lateral malleolus. [Page](https://podiatry-anatomy-app.qut.edu.au/content/osteology/lateral-malleolus.html)
18. Davis, Surface Anatomy of the Foot, continued: tendons and joints. [Page](https://chestofbooks.com/health/anatomy/Human-Body-Construction/Surface-Anatomy-Of-The-Foot-Continued.html)
19. QUT, Achilles tendon. [Page](https://podiatry-anatomy-app.qut.edu.au/content/muscles/achilles-tendon.html)
20. Butler 2025, Achilles tendoscopy surface anatomy. [DOI](https://doi.org/10.1016/j.eats.2024.103326)
21. Liu 2020, elastography, 20 healthy people. [DOI](https://doi.org/10.1038/s41598-020-63730-0)
22. Hug 2013, elastography, 9 people, abstract only. [DOI](https://doi.org/10.1016/j.jbiomech.2013.07.015)
23. QUT, peroneal tendons. [Page](https://podiatry-anatomy-app.qut.edu.au/content/muscles/peroneal-tendons.html)
24. Davda 2017, peroneal tendon disorders, review. [DOI](https://doi.org/10.1302/2058-5241.2.160047)
25. TeachMeAnatomy, lateral compartment of the leg. [Page](https://teachmeanatomy.info/lower-limb/muscles/leg/lateral-compartment/)
26. Kenhub, metatarsal bones. [Page](https://www.kenhub.com/en/library/anatomy/metatarsal-bones)
27. QUT, navicular tuberosity. [Page](https://podiatry-anatomy-app.qut.edu.au/content/osteology/navicular-tuberosity.html)
28. QUT, cuboid. [Page](https://podiatry-anatomy-app.qut.edu.au/content/osteology/cuboid.html)
29. QUT, medial neck of talus. [Page](https://podiatry-anatomy-app.qut.edu.au/content/osteology/medial-neck-of-talus.html)
30. Gray (1918), Surface Markings of the Lower Extremity, online copy. [Page](https://www.theodora.com/anatomy/surface_markings_of_the_lower_extremity.html)
