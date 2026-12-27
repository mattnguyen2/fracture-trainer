# Error taxonomy: nine kinds of mistake

Version 1.0, 2026-12-26. Every wrong option carries one category. The app counts which ones the learner picks and ranks them on the Progress page as "Error patterns".

**Open, for Mathew:** the brief asked for nine categories but no list was in the repo. These nine condense the error names in `case-template.md` section 4. Changing the list means retagging, and counts under a removed category are dropped.

## Categories

Set `category` on each `distractors` entry. Film categories go on Locate and Classify. Plan categories go on Decide and its rural version. The validator blocks anything else (`error-category`).

| `category` | On screen | Use it when the learner |
|---|---|---|
| `location` | Location | names the wrong bone, end or level |
| `pattern` | Fracture pattern | misreads direction, displacement, fragments or joint involvement |
| `system` | Classification rules | sees the film right but mixes up what a group or number means, or grades by something the system does not use |
| `reflex` | Reflex answers | picks the common, expected or feared injury |
| `workup` | Choosing tests | orders a test that adds nothing, repeats one that cannot answer, or acts before the test that decides |
| `undertreatment` | Undertreatment | gives too little support, surgery, follow-up or warning |
| `overtreatment` | Overtreatment | does more than the injury needs |
| `timing` | Timing | rushes what can wait, or waits on what cannot |
| `fit` | Matching the plan | uses a treatment for another injury, patient or place, or one that cannot do the job |

**When two fit,** follow the option's `error` line first, then its `why`. If the wrong thing is when, use `timing`. If the plan would be right for someone else, use `fit`.

In walkthroughs, `error` and `category` sit on the wrong option itself. Plan categories only.

Labels and hints live in `src/lib/errors.ts`.

## Counting

- Stored in `progress.errors` on this device, as `{ seen, picked }` per category. No account, no server. Export and import carry it.
- `seen` goes up by one for each question that offers the category, however many options carry it. `picked` goes up when the learner picks one of them.
- Learn counts when the reveal opens. Rounds counts when the round ends, so a round that is quit does not count. Browse, Compare and Walkthrough do not count.
- Rounds still changes nothing else: not the schedule, streak or accuracy.
- Questions without `distractors` do not count: the ankle pack, until its Step 2 rewrite.

## Ranking

Weakest first, by `picked / seen`, then by `picked`. A category needs 5 questions for a percentage. Below that it is listed last as "Too few". A category never picked is not listed. The ranking does not change which cases are served.
