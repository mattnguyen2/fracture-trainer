# Fracturely Walkthrough mode spec
Prepared Dec 20, 2026 night, from Mathew's decisions that evening. For builder after wave 2 field variants land. Not yet dropped on the Mac.

## What Mathew locked
- Not completely underserved. Underserved/rural is a layer.
- Setting is chosen before the case, in Settings, never interrupting the case: Standard clinical / Rural / Mixed.
- Questions tailor to the setting. No X-ray machine in the wild, no CT at a health post. Transfer time and cost are explicit where they change the answer.
- Walkthrough follows one patient's care: presentation first, decide what to do before the X-ray, information reveals slowly, case builds from there.
- Format and information density vary. Some patients arrive with lots of information, some with very little. Basic medicine is in scope (oxygen, pain meds, ABCs, tetanus, antibiotics, splint, neurovascular check), but every case ends orthopaedic-focused: basic-medicine gate, ortho payoff.
- Integrated explanation after every question, every mode, walkthrough included. Answer locks, explanation reveals immediately (why the key is right, why each distractor is wrong, citation and evidence grade for field/basic-medicine claims), then the next reveal. Final reveal: full summary, science card, field notes, contrast line, pearl. Validator enforces explanation present, no em dashes, sources for field claims. No naked right/wrong.
- Same film, different story, different answer outcome is a feature.
- Content first, design last. Quality picks only. CC BY only, no NC, core-free architecture for a future paywall. Fresh builder/researcher session every time.

## Naming gap to fix first
Paired Decide shipped as Standard / Paired / Field. Mathew's later words were Standard clinical / Rural / Mixed, chosen in Settings before a case. Recommend a labels-and-placement pass only, no logic change: Standard clinical = Standard, Mixed = Paired (regular Q3 then field Q3, contrast reveal), Rural = Field. Default Mixed. Walkthrough reads the same Settings value, so one choice governs Learn, Rounds, daily sets, and Walkthrough.

## Walkthrough flow (per case)
1. Presentation reveal, density varies by case:
   - Sparse: name, age, deformity or complaint, setting tier, transfer time. Learner picks what to ask/examine first.
   - Rich: mechanism, vitals, exam, neurovascular status, relevant history, prior imaging if the tier could have it.
2. Basic-medicine gate: one decision before imaging. Options only include what the tier actually has. Analgesia, oxygen/ABCs where indicated, splint, tetanus, antibiotics, neurovascular check, reduce now vs image first vs transfer now. Explanation after lock.
3. Imaging reveal, tier-honest: standard gets the film; rural health post gets no film or a delayed film after transfer decision, and the case must still be answerable from exam plus setting. Reveal-only teaching images stay reveal-only, never on question screens.
4. Locate, then classify, as in Learn. Explanation after each.
5. Management decision tailored to tier capability (health post: analgesia, haematoma block where taught, splint, Ottawa-style rule-out, transfer decision; district: casting, traction, sometimes external fixation; regional: operative options). Mixed setting asks standard then field, contrast reveal, same as Paired Decide.
6. Outcome reveal: consequence of the path, complication or social cost where cited, follow-up plan. Final summary with science card, field notes, pearl, sources.

## Hub (2026-12-26)
/walkthrough offers one patient, not a list (src/app/walkthrough/WalkthroughHub.tsx, `nextUp` in src/lib/walkthrough.ts).
- The card: title, about 10 min and the number of steps under the learner's setting, how many of the 9 are done, one button.
- Which patient: the case left part way (Resume, with its step), else the first one not done (Start), else the weakest
  (Review): missed last time first, then the lowest share of runs right, then the longest unseen.
- Titles name the patient, never the injury. tests/walkthroughHub.test.ts checks it.
- "All 9" opens the full list on a phone. On a desktop the list is always beside the card.
- A case is saved at every step from the first Continue on, one case at a time: starting another replaces it. It keeps the
  setting it was started under. "Start over" shows on the step it was picked up at.

## Step 2 format (2026-12-26)
The presentation is built from nodes, in this order. Each fact carries its `node`.

| Node | Rule |
|---|---|
| Preceptor presentation | The `headline`. Opens with age and sex, then setting, time since injury and mechanism |
| `abcs` | Required when the linked case is tagged `trauma`. First fact, shown without a tap. Pulse, blood pressure and respirations in numbers, the same as in the case |
| `pmh` | Past history |
| `meds` | Medicines and allergies. "No regular medicines" counts |
| `exam` | One or more |
| `neurovascular` | Perfusion and sensation |

- In a sparse walkthrough, `pmh`, `meds`, `exam` and `neurovascular` stay as taps under "What do you ask or examine?".
- Gate, management and hard stop questions end with one of the five approved lead-ins (`case-template.md` section 3). What just happened goes in `stem`, above it.
- When the patient or family asks the learner for advice ("What do you advise?"), the prompt keeps its own words and carries `conversational: true`.
- These rules block `npm test` and `check:launch`. Coverage table: `npx vitest run tests/walkthrough.test.ts --silent=false`.
- Every question has exactly five options of the same kind. Each wrong option carries `error` (the mistake, no full stop) and `category` (a plan category from `error-taxonomy.md`). The key carries neither. This blocks too.

## Scope guardrails
- Stabilization only at the gate. This is not a full emergency-medicine simulator; if a basic-medicine step does not change the ortho decision or the transfer decision, cut it.
- Every clinical claim cited PMID/DOI with evidence grade A-D, same bar as field variants. Uncitable claims get flagged, not shipped.
- Capability tiers come from the treatment reference Mathew supplied Dec 20; researcher verifies citations before builder teaches from it.
- Progress stays device-local, no sign-in, offline after first load, same as v1.
- SRS: weaker of the gate/management results drives review, consistent with Paired Decide. Walkthrough accuracy tracked separately so it does not pollute Learn stats.

## Pilot batch (existing films, no new scans)
Build 3 pilots first, one per density, review on phone before authoring more:
1. Sparse, rural: open fracture (Gustilo) at a health post, antibiotics as early as feasible, dress, splint, transfer same day. Reuses shipped variant reasoning.
2. Rich, standard: distal radius with full exam and post-reduction numbers, decide accept vs operate.
3. Mixed, Ottawa-style: ankle injury, pre-film rule-out decision, then film, then standard vs field management contrast.
Each pilot: explanation after every question, validator tests for tier-honest options (no imaging option at health-post tier), offline check, 390px walk.

## Builder paste (fresh session, after wave 2 variants)
Build Walkthrough pilots per specs/walkthrough.md. First a labels pass: Settings shows Standard clinical / Rural / Mixed (mapping to existing Standard / Paired / Field logic, default Mixed), chosen before a case, read by Learn, Rounds, daily sets, and Walkthrough. Then 3 pilot cases (sparse rural Gustilo, rich standard distal radius, mixed Ottawa ankle) reusing existing films: presentation reveal with variable density, basic-medicine gate with tier-honest options only, imaging reveal, locate, classify, tier-tailored management, outcome reveal. Integrated explanation after every question, cited PMID/DOI with grade for field/basic-medicine claims, no em dashes, CC BY only. Validator tests: explanation present everywhere, no imaging/CT option at health-post tier, reveal-only images never on question screens, offline. Commit, do not push until Mathew reviews on phone. Flag any uncitable claim instead of shipping it.

## Researcher paste (fresh session, parallel)
Verify citations for the 3 Walkthrough pilots before builder teaches from them: open-fracture antibiotic timing and transfer, distal radius acceptability thresholds, Ottawa ankle criteria full text. Each claim supported, unsupported, or needs correction, with PMID/DOI and grade. Also verify the capability-tier claims the pilots use (health post vs district vs regional) against the treatment reference. Save specs/walkthrough-accuracy.md. No app code, no downloads, reject NC/ND sources.
