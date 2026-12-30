# Spec: Case Flow, Data Model, Learning Engine, Modes
Version 0.9, Dec 27, 2026 (v0.2: views list, mixed daily sets; v0.3: Browse = case library + reference pages, Compare data and rules; v0.4: confidence tap on Classify; v0.5: View case on questions; v0.6: tap on the film for cases with pins; v0.7: only target pins score, keyboard placement; v0.8: desktop layout, feedback sheet, keyboard, trust footer; v0.9: tap step per pack, "No fracture visible" on the film, first review after a miss; see DECISIONS.md). Build from this spec; flag conflicts with CLAUDE.md.

## 1. Case data model (JSON schema)
One file per pack: `content/cases/<pack>.json`, an array of Case objects.
Validate at build time (Vitest schema test): required fields present,
exactly one correct option per question, image attribution present.
Every question has five options (specs/case-template.md). Only the ankle pack,
still on the older format, has four.
Packs that offer "No fracture visible" follow extra rules, five options on
every question among them (specs/normal-packs.md; src/lib/validateCases.ts,
packRuleErrors; none ship yet).

```jsonc
{
  "id": "ankle-weber-001",              // stable, never reused
  "pack": "ankle-weber",
  "fractureType": "ankle",              // dashboard grouping key
  "classificationSystem": "Danis-Weber",
  "difficulty": 1,                      // 1 obvious, 2 standard, 3 subtle/borderline
  "history": "24F, twisted ankle playing soccer, lateral ankle pain, able to bear weight with a limp.",
  "image": {
    "src": "/images/ankle-weber-001.webp",
    "alt": "Mortise view ankle radiograph showing fibula fracture at joint level",
    "views": [                          // every film, switcher order; [] = just src above
      { "label": "mortise", "src": "/images/ankle-weber-001.webp",
        "alt": "Mortise view ...", "attributionId": "attr-0001" },
      { "label": "lateral", "src": "/images/ankle-weber-001-lat.webp",
        "alt": "Lateral view ...", "attributionId": "attr-0002" }
    ],
    "attributionId": "attr-0001"        // must exist in ATTRIBUTION.md (or placeholder-do-not-ship)
  },
  "questions": [
    { "kind": "locate",   "prompt": "Which region is fractured?",
      "options": ["Distal fibula / lateral malleolus", "Medial malleolus only", "Talus", "Base of 5th metatarsal"],
      "correctIndex": 0, "explanation": "..." },
    { "kind": "classify", "prompt": "Danis-Weber classification?",
      "options": ["Weber A", "Weber B", "Weber C", "Maisonneuve"],
      "correctIndex": 1, "explanation": "..." },
    { "kind": "decide",   "prompt": "Stability and next step?",
      "options": ["...", "...", "...", "..."],
      "correctIndex": 2, "explanation": "..." }
  ],
  "reveal": {
    "annotations": [ { "x": 0.68, "y": 0.52, "label": "Spiral fibula fracture at syndesmosis level" } ],
    "scienceCard": {
      "mechanism": "...", "stability": "...", "bloodSupply": "...",
      "healing": "...", "missRisk": "..."
    },
    "pearl": "B = at the joint = test stability; always check the medial side.",
    "teachingImage": {                  // optional; shown only on the reveal, never before answering
      "label": "Teaching image, not this patient: MRI",
      "caption": "What the injury looks like on MRI in another patient ...",
      "src": "/images/ankle-mri-101.webp", "alt": "...", "attributionId": "attr-0134"
    }
  },
  "tags": ["syndesmosis", "stress-test"],
  "sources": [ { "label": "StatPearls: Ankle Fractures", "url": "https://..." } ]
}
```
Annotation x/y are normalized 0-1 coordinates on the image so overlays
survive resizing. An annotation may name a `"view"` label; without one it
sits on the primary film (`image.src`, which must be one of `views` when
views is non-empty). An annotation may set `"radius"` (0.02 to 0.3), how far
a tap may land and still count as a share of the film's width; the default is
0.1. Widen it for a long fracture line. An annotation may set `"kind"`:
`target` (the fracture or key finding), `normal` (checked and unbroken) or
`landmark`. Only `target` is graded by a tap, and it is set only after a
checker confirms the pin. A pin with no kind is shown and never scored. A
normal case cannot have a target pin (the validator rejects it). Each view carries its own attributionId. Options order is shuffled at runtime; correctIndex refers
to authored order. `reveal.teachingImage` is an optional image from a
different patient (for example an MRI showing what an occult injury looks
like). It is never part of `image.views`, never shown on the film or
question screens, and appears only in the reveal under its own label and
caption, with its credit. It needs its own ATTRIBUTION.md row.

A case may deliberately have no film (for example, radiographs read as
normal and the lesson is clinical reasoning). Its image is
`{ "noFilm": { "label": "...", "detail": "..." }, "alt": "...", "views": [] }`
with no src or attributionId, and no annotation pins. The film and
question screens show the label and detail as a text panel in place of the
film. The launch check accepts a no-film case only if its id is on the
reviewed allowlist in tests/launchReadiness.test.ts.

A case may carry an optional `fieldVariant` (Field Setting layer, see
specs/underserved-field-setting.md Phase 1): the same patient in a
resource-limited setting. Fields: `setting` (one line), `constraints`
(explicit tags such as no-orthopedics, transfer-delay, imaging-is-a-trip),
`stem`, four `options`, `correctIndex` (the key), `explanation`,
optional `sameAnswerReason` (below),
`fieldNotes` { changes, unchanged, evidence, evidenceSource (index into
sources), transferTrigger }, `evidenceGrade` A-D (as graded in
specs/underserved-ortho-research.md), and `sources`, each with a PMID or
DOI. The validator rejects a variant with no sources, an em dash, an
out-of-range evidenceSource, or a cosmetic key: the field key, options or
explanation copying or rewording the standard Q3 (src/lib/field.ts,
cosmeticReasons).

Same-answer pairs: when the setting truly does not change the answer, set
`sameAnswerReason` to one sentence saying why. The field key must then be
the standard key word for word. Copied option sets and explanations are
still rejected, and the reason cannot repeat either explanation.

## 2. Case screen flow (Learn mode, the core loop)
States: FILM (+ tap, packs with the tap step) → Q1 → Q2 + confidence tap → Q3 → REVEAL → NEXT.
1. FILM: X-ray fills width; pinch zoom + pan; brightness/contrast sliders
   (CSS filters); history card above; view switcher if multiple views.
   "Begin questions" button. No timer in Learn mode.
   Tap grading is on or off for a whole pack (src/lib/tapGrade.ts, tapMode),
   so a missing question never marks a film with no fracture. It is on when
   every broken case has a target pin on a film that can be shown, and every
   normal case has a film that can be shown. A bar at the bottom asks "Tap the
   fracture." in place of "Begin questions". A tap marks the film and a new tap
   moves the mark; double tap still zooms and leaves the answer alone. Then
   "How sure are you?" (Guessed / Fairly sure / Certain) locks it and opens Q1.
   "Skip to questions" is always offered before an answer, so nobody who cannot
   tap a film is stuck. No feedback until the REVEAL, because Q1 asks about the
   same film. Otherwise the whole pack keeps "Begin questions".
   In a pack with normal films the bar reads "Tap the fracture, or choose No
   fracture visible." and has that button, the same on every case. The last
   choice wins, and nothing locks before the confidence tap.
   Keyboard: Tab to the film, arrows move a marker (2% of the film's width a
   press), Enter places the mark. Zoomed in, the film follows the marker.
   Only target pins count: the tap is graded against the target it fits best,
   inside its radius (src/lib/tapGrade.ts). Distance is in percent of the
   film's width, never mm, because the films carry no scale. A tap on a view
   with no target pin is off target, and a tap on a normal or landmark pin
   never counts as finding the fracture. The result is teaching only: no points, no
   scheduling, not stored. Learn only, not Rounds, Walkthrough or Compare.
2. Q1/Q2/Q3: one question per screen, film stays visible (shrinks to top
   half on phone). Four options (Classify may have five), large tap targets. Selecting locks the
   answer and brings up the feedback sheet: right or wrong, the key after a
   miss, the explanation, then Continue. The sheet sits at the bottom of the
   screen, takes its own space after the answers, and scrolls the picked
   answer clear of itself. On a phone it is at most half the screen: a long
   reason scrolls inside it, and the verdict and Continue stay in view. The
   picked answer stays clear when Safari's toolbar comes back, until the
   learner scrolls the page.
   No going back, because the answer has been shown.
   Classify only: after the pick, "How sure are you?" Guessed / Fairly sure /
   Certain, on the same screen, before any right or wrong. The pick can
   change until that tap. Then the feedback shows as usual, plus one line for
   confident-and-wrong (a direct correction) or guessed-and-right
   (reinforcement). Locate, Decide, Rounds and Walkthrough never ask.
   The tap on the film has its own answer and does not feed this one.
   View case: a quiet text control beside the progress bar on every question
   (Locate, Classify, Decide, rural). It opens a sheet with the full history,
   word for word and with no key words marked, and a thumbnail of each film
   (or the no-film text). Closing it (X, Escape or a tap outside) returns to
   the same question with its answers and film zoom kept.
3. REVEAL: after "No fracture visible", a "Your first read" card (right, or a
   missed fracture with the film open on its target pin). A tap on a normal film
   is a false alarm. Both cards on a normal film add "A clear film does not
   clear the patient." After a tap on a broken film, a "Your tap" card (on or off target, distance to the
   pin, how sure), and the film opens on the graded pin with its tolerance
   circle, the tap and a line between them. Annotated film (annotation pins toggleable), then the teaching
   image when the case has one (labeled as not this patient), science card in
   five labeled rows, pearl highlighted, then the trust footer: how many
   sources, that the film is openly licensed and credited, not for clinical
   use, and the collapsed sources.
4. NEXT: next case or set summary (score, accuracy by type, streak).

Desktop (from 1024px; the phone layout does not change): the film stays put
at the left and history, question, feedback and reveal scroll at the right
(src/components/CaseSplit.tsx). Rounds, Walkthrough and Browse study pages
use the same split; Compare puts its two films side by side.

Keyboard (src/lib/caseKeys.ts), every case screen: 1 to 5 answer, up and down
move between answers, left and right switch the film's view, any arrow moves
between the confidence buttons once they show, Enter moves on. Enter never
skips an unanswered question, and a focused control keeps its own keys.

Decide mode (specs/paired-decide.md): Standard / Paired / Field, chosen on
the FILM screen and in Settings, stored in progress.settings.decideMode.
Default Paired; the old Field setting toggle, if on, maps to Field. Cases
without a fieldVariant are always standard, with a note that a field
version is coming. The mode is fixed when "Begin questions" is tapped.
- Standard: Q1, Q2, Q3 as above.
- Paired: Q1, Q2, Q3a standard decide, then Q3b field decide under its
  setting line (fixed order). The REVEAL adds
  a contrast line (same injury, different setting, different right answer:
  both keys and why, built from the variant's first "what changes"
  sentence) and the Field notes card. A same-answer pair says "same right
  answer", the shared key, and its `sameAnswerReason` instead.
- Field: Q1, Q2, then the field decide question in place of Q3; the REVEAL
  adds the Field notes card.
Scheduling uses the weaker of the two decide results in Paired, so a miss on
either one brings the decide concept back tomorrow. Case points count decide only when
both are right. Rounds follows the same setting (§5). Compare and Browse are
unchanged.

Scoring: per-question correct/incorrect; case score = Q2+Q3 weighted most
(classify + decide are the skills; Q1 is warm-up). Store per-case history:
attempts, last result, confidence, next due date.

## 3. Spaced repetition rules
What is scheduled is the missed concept, not the film. A concept is one
skill (classify or decide) on one fractureType, for example "classify,
ankle". It can be reviewed on any film of that type, so a repeat cannot be
passed by remembering the picture. Stored per concept in `concepts` (§7):
- Wrong on Q2 schedules the type's classify concept, wrong on Q3 its decide
  concept: due tomorrow (interval 1d), whatever the interval was.
- Right when due: the next rung of 1, 3, 7, 14, 30 days. Holds at 30.
- Right before it is due: no change, so early practice never stretches a gap.
- Right but Classify "guessed": the classify concept is due in 2 days.
- Never missed and never guessed: not scheduled.
- Confident-and-wrong = Q2 wrong while fairly sure or certain. Due tomorrow
  too, ahead of other reviews due the same day, and listed in the danger
  zone (§4). Q1 and Q3 never count.
- Film for a review: one not yet seen, else the longest unseen, and the film
  last used for that concept only when it is the only one. One case per type
  reviews both of its concepts.
- The first review after a wrong Classify uses the kind of film that was
  missed: broken after a missed fracture, normal after a false alarm. After a
  right answer any film can come. If none of that kind is left, any film of
  the type will do. Only packs with normal films are affected.
- Daily set composition (5 cases): at most 3 reviews, oldest due first; the
  rest wait for the next day. The other slots are new cases, mixed across
  fracture types, one per type in turn, weakest-accuracy type first, so day
  one covers five types. Once every case has been seen, the cases seen
  longest ago fill the set to 5, after the reviews. They do not count as
  reviews, so the cap of 3 does not apply to them.
  Never serve the same case twice in one day.
- Each case (and walkthrough) still stores its own interval and due date.
  The daily set does not read them.
- Order changes daily: the pack is shuffled with the Eastern date as the
  seed. That order decides new cases and ties between reviews due on the
  same date. Same day and same progress always give the same set, so Home
  and Learn agree.
- A case is saved when its reveal opens, so closing the app there loses
  nothing.
- The day is the date in New York for every user, wherever they are. The
  daily set, reviews and streak turn over at midnight Eastern, daylight
  saving included. A set counts for the Eastern day it was opened on.
- Streak: consecutive Eastern days with a completed daily set. The set is
  complete when its last case is answered (its reveal opens).
All scheduler logic pure functions + Vitest tests (no Date.now inside;
inject today).

## 4. Dashboard
- Streak, total cases, overall accuracy.
- Accuracy by fractureType (bar per type, min 5 attempts to display %).
- Due today count (types with a due concept); "confident and wrong" list (the danger zone) with
  one-tap review.
- Pack progress: seen/total per pack.
- Error patterns: kinds of mistake ranked by how often they are picked
  (specs/error-taxonomy.md).
- Two decide tracks, stored apart: progress.standard counts attempts where
  the standard Q3 was asked (Standard and Paired), progress.field counts
  attempts where the field Q3 was asked (Field and Paired), each judged on
  classify plus its own decide answer. Standard accuracy rows, overall
  accuracy and weakness targeting read the standard track; the Field
  setting section reads the field track, per type, with the same 5-attempt
  minimum and its own weakest type. Data from before the tracks were stored
  derives the standard track once (all attempts minus field attempts).

## 5. Modes
- Learn: flow above, untimed, full teaching reveal.
- Rounds: 10 cases, 45s/case soft timer (visual only, no lockout),
  Q2+Q3 only, no explanations until end summary with per-case review
  links into Learn reveal. Shareable score card (text summary; no account).
  The setting (Standard clinical / Rural / Mixed) is read when the round
  starts: Standard clinical asks the standard decide, Rural the rural one,
  Mixed both (standard first). A case with no rural version asks the
  standard one. The summary scores the two decides apart, and its
  explanations and review links match the questions that were asked.
- Browse: two layers, both bookmarkable and saved for offline use. This is
  the SEO/share surface.
  - Reference pages, one per classification system, at /browse/<slug>
    (e.g. /browse/weber), from `content/browse/<slug>.json` (schema and
    rules in content/browse/README.md): overview, key facts, criteria
    table, discriminators ("tell them apart"), pearls, pitfalls, where
    sources disagree, example case links, numbered sources. On a phone
    the criteria table renders as one card per class, each citing its
    >=2 row sources. Example links come only from `exampleCaseIds`, and
    every linked case must have a licensed film. The schematic diagram
    shows once its art exists (`schematic` is the art brief).
  - Case library at /browse: every case filterable by pack (?pack=<id>),
    spoiler-free rows (first sentence of history, difficulty, last result,
    never the classification). /browse/case/<id> shows history and film,
    then one tap reveals each question's answer and explanation plus the
    full reveal. When the case has key info, its card replaces the history
    card after the reveal. Studying records nothing; "Quiz me" runs a normal Learn
    review. "case" is reserved and can never be a system slug.
- Compare: two films stacked on phone, one question, reveal explains the
  discriminating features. Data: `content/compare-pairs.json`, a list of
  {id, title, caseIds[2], prompt, options[2], correctCaseId,
  discriminatingFeatures[{feature, caseA, caseB}], explanation, pearl,
  sources}. Routes /compare (list) and /compare/<id> (bookmarkable).
  - Film order is the authored order: caseIds[i] is film i and option i,
    and caseA/caseB describe caseIds[0]/caseIds[1]. Explanations name
    films by position ("the second film"), so the app never shuffles;
    authors balance which position is correct across pairs.
  - Neutral until answered: no history, pair title, credits, pins or
    diagnostic alt text; films are "First film" / "Second film". The
    reveal shows the answer, explanation, discriminating features per
    film, pearl, sources, each film's credit and pins, and study links.
  - Both cases must have licensed films. Practice only: nothing recorded.

## 6. Home screen
Fits one phone screen: top bar with the menu button, Today card ("Start
Today's Cases" primary button with due count, plus one streak pill that
opens Progress), mode entries (Walkthrough/Rounds/Browse/Compare/3D Identifier), footer
disclaimer + attribution link. Accuracy by type and pack progress live on
Progress (/dashboard). The menu is a left drawer with Home, 3D
Identifier, Progress, Settings and Credits; the button is on those five
screens. The other mode screens keep their own back links.

Desktop: a sidebar with every mode and menu screen replaces the menu button,
content is at most 1200px wide, and Home is a grid: Today (large), streak and
accuracy with the three weakest types beside it, modes in a row below.

## 7. Persistence (localStorage v1)
Key `ft:v1`: { streak: {count, lastDay}, cases: { [id]: {attempts,
lastCorrect, confidence, intervalDays, dueDate} }, concepts:
{ ["<fractureType>:<classify|decide>"]: {intervalDays, dueDate, lastCase} },
settings }. `concepts` is optional and additive, still storage version 1.
`walkthroughRun` { id, setting, pos, answers, examined } is optional too: the
one walkthrough left part way.
Without `concepts` (older data, or an older version saved last), it is rebuilt from
`cases`: every case ever missed or last guessed becomes a concept with the
same interval and due date.
Versioned key; migration function on load; export/import JSON button in
settings (user owns their data; also the future study-data bridge).
If progress cannot be read (blocked, corrupt, unknown version) the app
starts from empty, and if it cannot be written the flow still works. Either
way a warning stays on screen on every page until it works again.

## 8. Acceptance criteria for v1 case engine
- 5 placeholder cases playable end-to-end on a phone viewport.
- Scheduler unit tests pass (wrong→1d, confident-wrong→1d, retire path).
- Case schema validation test fails loudly on missing attribution/sources.
- Offline: after first load, daily set works with network off (PWA cache).
- Disclaimer visible on home + reveal; attribution page reachable.
