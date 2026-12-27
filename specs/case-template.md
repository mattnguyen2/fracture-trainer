# Case template: Step 2 format

Version 1.0, 2026-12-25. First pack written to it: `content/cases/distal-radius.json`.

This replaces the vignette, option and explanation rules in `shelf-style-guide.md` where they differ (five options instead of four, two length tiers, approved lead-ins only). `case-flow.md` still owns the data model.

**Source of the rules.** The format was adopted by Mathew and given in the 2026-12-25 build brief. The brief points to research from Dec 24. That research is not in the repo, so this file follows the brief and does not cite it. Add the link here when it is saved.

## 1. The one test that matters

**Cover the options.** Read the stem and the lead-in with the options hidden. A prepared student should be able to say the answer out loud. If they cannot, the stem is missing a fact or the question asks two things. Fix the stem, not the options.

Exception: Locate and Classify are answered from the film, so cover the options and read the film.

## 2. Vignette order

Write in this order. Skip a line only when it says "when relevant" and it is not.

| # | Element | Notes |
|---|---|---|
| 1 | Age, sex, setting, timing | First sentence: "A 45-year-old woman comes to the emergency department 3 hours after..." |
| 2 | History of present illness | Mechanism in one clause. It may point at the injury but never names it |
| 3 | Pertinent past history | Osteoporosis, prior injury, hand dominance, job or sport demand |
| 4 | Medications that change management | Anticoagulants, steroids, insulin. "Takes no anticoagulants" counts |
| 5 | Vitals, when relevant | Any mechanism that could injure more than the limb, open fractures, older hip fractures. Give numbers |
| 6 | Exam | Skin, deformity, tenderness, special tests, then perfusion, sensation and strength |
| 7 | Labs and imaging that change the decision | End with "PA and lateral radiographs are shown." Do not read the film for the student |
| 8 | Already done | Reduction, splint, repeat measurements, response |
| 9 | Lead-in | One question from section 3 |

Give findings, not verdicts: "5 degrees of dorsal tilt", not "acceptable alignment".

**Known leak.** Line 8 comes before Locate, so "after closed reduction" tells the student something is broken, and "articular step-off" hints at Locate. The validator accepts only an exact lead-in, so these facts cannot sit in the Decide prompt. A pack with normal films cannot use line 8 this way: its histories may not read the film (`content-batch-next.md`).

## 3. Approved lead-ins

The brief approves these five:

1. Which of the following is the most appropriate next step in management?
2. Which of the following is the most likely diagnosis?
3. Which of the following is the most appropriate next step in diagnosis?
4. Which of the following is the strongest risk factor for this injury?
5. Which of the following laboratory findings is most likely in this patient?

Use 1 for Decide and 2 for Classify. Locate keeps "Which structure is fractured?", because it is a film-reading warm-up and no approved lead-in fits it.

The validator's list (`LEAD_INS`) holds these five plus the wordings that cases in `content/` already used. Do not write new questions with the older management or diagnosis wordings, and do not add a wording without Mathew's approval.

No EXCEPT, NOT or LEAST. One task per lead-in.

## 4. Options

- **Five, homogeneous, parallel.** All diagnoses, or all structures, or all management steps. Same grammar, similar length.
- **Alphabetical** in the file, or numeric for numbers. The app shuffles them on screen, so the order guards against authoring habits only.
- **One action each.** Not "splint and elevate and film".
- **Every distractor is a named common error**, with a reason it is wrong. If you cannot name the error, replace the option.
- **Only one can be right.** Check each distractor against the film as well as the stem. A second small fracture on the film can make a distractor true.
- No absolutes (always, never, all, none, only). No "all of the above". No vague frequency words.
- The key is not the longest option as a habit, and does not repeat a stem word that no distractor has.

Useful error names: direction, level, joint, location, wrong patient (age or demand), film instead of patient, acute treated as chronic, undertreatment, overtreatment, distance (rural), reflex answer.

## 5. Length tiers

| Tier | Words in `history` | Use |
|---|---|---|
| `short` | 60 to 100 | Default. Every sentence matters |
| `extraction` | 150 to 250 | The skill is finding the fact that matters |

The validator warns outside 50 to 120 and 130 to 280. Aim for the ranges above.

**Extraction content (Ryan content selection).** Surround the deciding fact with plausible noise: things a real chart would hold, all true, none misleading. Good noise is a stable old diagnosis, an unrelated old injury, a normal survey, a minor abrasion. Do not add false trails with no answer, and do not bury the fact in odd wording. About one case in three is enough.

**Trauma ABCs can be the answer.** When the airway, breathing or circulation is unstable, the key is to treat that first, however striking the limb film is. Write some of these, so the primary survey is worth reading. If the survey is normal, say so in numbers.

## 6. Reveal order

1. **Key info**: the words in the stem that decide the answer. Two to four exact pieces. The card shows the whole history with these pieces highlighted.
2. **Attending tip**: 40 words at most. What a good attending says while walking to the next room. A habit, not a summary.
3. **Explanation**: why the key is right, tied to a stem or film fact. Under it, **Why not the others** opens with a tap and lists each distractor's error and why.
4. Science card and pearl, unchanged.

**On screen since 2026-12-26** in Learn, the Rounds case review and Browse. A case without these fields keeps the older reveal.

- **Why not the others** starts closed. Each question has its own list, and the app remembers an opened list for that case only, until it reloads. The next case starts closed.
- Because the list starts closed, the explanation must make sense without it. It does not have to cover every distractor.
- In Browse, the Key info card replaces the History card after the reveal, so the history shows once.
- Key info pieces must not overlap each other, and each must appear once in the history. `tests/keyInfo.test.ts` checks that exactly these pieces are highlighted.

## 7. Fields

| Field | Where | Rule |
|---|---|---|
| `lengthTier` | case | `short` or `extraction` |
| `keyInfo` | case | List of exact pieces of `history` |
| `distractors` | each question and `fieldVariant` | One `{ option, error, category, why }` per wrong option, `option` copied word for word, `category` from `error-taxonomy.md` |
| `attendingTip` | `reveal` | 40 words at most |
| `tags` | case | `trauma` (vitals with numbers required), `homogeneous-options` (you checked section 4), `non-limb`, `demographics-relevant` |

```jsonc
{
  "lengthTier": "short",
  "history": "A 45-year-old woman comes to the emergency department 3 hours after ...",
  "keyInfo": ["45-year-old", "3 mm articular step-off"],
  "questions": [
    {
      "kind": "decide",
      "prompt": "Which of the following is the most appropriate next step in management?",
      "options": ["... five, alphabetical ..."],
      "correctIndex": 1,
      "explanation": "...",
      "distractors": [
        { "option": "Casting in the current position for 6 weeks",
          "error": "Applies the older-adult answer",
          "category": "fit",
          "why": "Under 65, these numbers favor surgery over accepting the position." }
      ]
    }
  ],
  "reveal": { "attendingTip": "..." },
  "tags": ["trauma", "homogeneous-options"]
}
```

## 8. Rural variants

- Keep every existing variant. It follows the option rules in section 4.
- The stem adds only what the setting changes, then ends with an approved lead-in. No yes or no options.
- **Same answer on purpose:** set `sameAnswerReason` to one sentence, and copy the standard key word for word. Leave it out when the decision differs, even slightly.

## 9. Rewriting an existing pack

1. Keep IDs, films and the wording of every key. If a key looks wrong or incomplete, flag it to Mathew. Do not change it quietly.
2. If the stem and the film disagree, the stem follows the film.
3. Read each film again before writing distractors.
4. Check every claim you keep or add against its source.
5. Take the pack off `STEP2_LEGACY_PACKS` in `src/lib/validateCases.ts` in the same commit.
6. Run `STEP2_DETAIL=1 npx vitest run tests/step2Rules.test.ts --silent=false --reporter=verbose`. Fails must be zero. Fix each warning or say why it stays.
7. Run the full tests, `npm run check:launch` and `npm run build`. Play the cases at 390 px.

No em dashes anywhere.
