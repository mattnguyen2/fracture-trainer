# Full skeleton view in 3D Identifier: spec (2026-12-24)

**Update 2026-12-31, her whole spine (Mathew):** section 41 is the current light body. No part of the male spine is in the skeleton, released or next. This replaces the ghost, its switch and its text in sections 4 to 16, and "the whole skeleton did not change" and "still missing" in sections 18 to 40.
**Update 2026-12-31, Tier C accepted (Mathew):** rib 1 to T1, the refrozen T1, T2, T5 and T8, and C1 to C7. This replaces "proposed" and "waits for Mathew" in sections 33 to 40.
**Update 2026-12-31, Tier C accepted (Mathew):** the joint edges of right ribs 6 to 9, and the side process and rib joint areas of her T5 to T8. This replaces "proposed" and "waits for Mathew" in sections 23 to 28.
**Update 2026-12-26, no male vertebra in the body (Mathew):** C5 to C7 are dropped, because they float with nothing behind the ribs. With her own V1 to V6 in, T12 and L1 to L4 no longer fit either, so the next light body has no ghost at all (section 17). This replaces "8 stay" and "C5 to C7 and T12 to L4" everywhere below. **The app still ships the older body** (`light-body.1cecb24704.glb`, with those 8 behind the switch) until the next one passes the phone test.
**Update 2026-12-26 (Mathew):** our own whole bones are in Name it and Find it, with clues from `matching-game-descriptions.md`. Tier C, drawn, mirrored and see-through parts stay out. This replaces every "out of games until certified" line for bones; soft tissue still waits for an expert.
**Released 2026-12-25:** the skeleton and all 13 detailed regions are in the normal build, after the phone test passed on an iPhone 17 Pro (`phone-frame-rate-test.md` section 10). This overrides every "not released", "does not ship" and `ANATOMY_PREVIEW` line below, the two-phone rule, and "the app never loads the skull master" in section 8.
**Update 2026-12-25, light body rebuilt:** section 16 replaces the sizes, the overlap counts and "no patella, no rib cartilage" in sections 1, 7, 8, 13 and 14. **Labels moved:** donor, tier, variant, drawn and review labels show on the credits page only (`/attribution`, section 16). This replaces the "Text shown" table in section 4, the evidence sheet page, and "Explore only" on cards in section 5.
**Update 2026-12-25, preview:** the regions and the body view are in the app behind `ANATOMY_PREVIEW=1`. The ghost is now off by default, and every own part is Unreviewed and out of games (DECISIONS.md 2026-12-25). Those two replace what sections 4 to 6 say.
**Update 2026-12-25, last:** the ghost trim now covers all her bones, so 8 of his 24 vertebrae are left (section 14).
**Update 2026-12-25, later:** the ghost is trimmed and the light body is built, both outside the app (section 14). How a tap swaps in a detailed region is designed in section 15. **The phone frame rate test is still the shipping gate, and it has not been run.**
**Update 2026-12-25:** the matrix is confirmed and the whole skeleton is assembled and checked outside the app (section 13). It cannot ship yet: the blockers are listed there.
**Update 2026-12-24:** the open decisions are settled by Mathew (section 12 and DECISIONS.md).
Goal: show all our own bones together in 3D Identifier, and open each region in detail from there.
Builds on `own-3d-model.md`, `anatomy-3d.md`, `anatomy-3d-accuracy.md` section 6 and `on-body-camera-free.md`. Conflicts are in section 12.

**Marks:** **[measured]** on the frozen files or code for this spec. **[trial]** a throwaway build, not kept. **[target]** to be measured on a phone. Everything else is design.

## 1. In short

1. **One frame fix covers nine of the eleven frozen files.** Arm and hand are not the only ones carrying the stored move: pelvis, thigh, leg and foot carry the same one. Undo it on all of them together, or the arm fits the ribs and the pelvis does not.
2. **Two levels of detail.** A light body (37,596 triangles drawn, left side and ghost included, 18 tap targets) and one detailed file per region, loaded on tap. Never all detail at once: that is about 380,000 triangles before the skull, whose master adds 120,970.
3. **The male spine does not fit the female body.** None of it is in the next light body, which has her own V1 to V6 instead (section 17). The released body still has 8 of his vertebrae as a labelled ghost, never as a joined part.
4. **Tier C bones stay visible but are never asked, offered or marked as an answer.** Bones with one doubtful joint edge can be named, but that edge is never asked about.
5. **Ankle first,** in the viewer we already have. The body view comes after it.

## 2. What we have [measured]

| Frozen file | Bones | Triangles | Compressed | Donor |
|---|---|---|---|---|
| own-ankle (short tibia, short fibula, talus) | 3 | 12,000 | 57 KB | Female |
| own-hindfoot | 6 | 19,000 | 96 KB | Female |
| own-forefoot (`d5a3b8d725`, not `e1defa73d6`) | 21 | 27,598 | 161 KB | Female |
| own-leg | 2 | 15,000 | 65 KB | Female |
| own-thigh-knee (femur, upper tibia piece) | 2 | 17,998 | 80 KB | Female |
| own-pelvis-hip (with upper femur piece) | 5 | 52,998 | 236 KB | Female |
| own-shoulder-arm | 3 | 36,000 | 157 KB | Female |
| own-elbow-forearm | 2 | 16,000 | 71 KB | Female |
| own-wrist-hand | 29 | 70,394 | 362 KB | Female |
| own-ribs-sternum | 14 | 56,400 | 265 KB | Female |
| own-spine | 24 | 76,000 | 386 KB | **Male** |
| **Total** | **111** | **399,388** | **1.9 MB** | |
| own-skull (`d5f8e5aac8`, master, not in the total) | 25 | 120,970 | 564 KB | Female |

**Four bones are in two files.** The body uses each bone once, which leaves 107 bones and 379,388 triangles:

| Bone | Body uses | Never shown beside it |
|---|---|---|
| Tibia, fibula | own-leg | The short pieces in own-ankle |
| Tibia | own-leg | `proximal-tibia` in own-thigh-knee |
| Femur | own-thigh-knee | `proximal-femur` in own-pelvis-hip |

**Not built, so "full" needs a caveat:** patella, all left limb bones, left ribs, rib cartilage. The left hip bone is real. The screen lists what is missing. No gap is filled from Open3DModel.

## 3. Frame alignment

### The three frames

| Frame | Files | Needs |
|---|---|---|
| **Leg frame** | ankle, hindfoot, forefoot, leg, thigh-knee, pelvis-hip, shoulder-arm, elbow-forearm, wrist-hand | The matrix below |
| **Chest frame** (the body frame) | ribs-sternum. Skull is set up with the same origin | Nothing |
| **Male scan frame** | spine | Section 4 |

The chest frame is the body frame because it keeps her level: x is her left, y is up, z is front, and the tops of both hip bones sit at the same height [measured]. In the leg frame the trunk is turned about 31 degrees.

### The matrix [measured]

Leg frame to body frame, in metres, column order as three.js `Matrix4.fromArray` reads it:

```json
[0.860566, 0.083264, 0.502487, 0,
 -0.132665, 0.989138, 0.063299, 0,
 -0.491758, -0.121136, 0.862264, 0,
 -0.040185, -1.285588, -0.07284, 1]
```

It undoes the frozen femur's rigid move, then applies the ribs' shift. It was computed from `frozen_femur()` in `tools/own-model/pelvis.py` and the ribs' `originAt`. `tools/own-model/assemble.py` recomputed it on 2026-12-25: same to six decimals.
The skull and ribs need no move (identity). The male spine has its own shift (section 4).

**Check:** with it applied, the gaps match the lane-merge check in `tools/own-model/README.md`.

| Pair | README | This matrix |
|---|---|---|
| Clavicle to manubrium | 3.6 mm | 3.60 mm |
| Clavicle to rib 1 | 6.4 mm | 6.43 mm |
| Scapula to rib 2 | 6.7 mm | 6.69 mm |

Without it the clavicle sits about 1.3 m from where it belongs.

### Rules

- **Never edit or re-freeze a mesh to fix a frame.** The matrix lives once, in `content/anatomy/body.json`. The viewer applies it to the region's group.
- **Region views keep their own frame,** so the leg stands upright, and camera views and landmark dots stay valid. Only the body view applies the matrix.
- **Rotation and shift only.** A test fails on any scale, mirror or shear.
- **The foot keeps its corrected ankle.** The talus and foot were turned 13.6 degrees at the ankle on purpose. The matrix moves leg and foot together, so that stays.
- **The pose is not standing.** Caption: "Lying in a scanner, not standing." The forearm is bent and turned palm in, and the toes point down.
- **Known gap:** the elbow is 1 to 2 mm too wide, accepted by Mathew 2026-12-24. Do not close it by moving bones.
- **Skull:** the frame matches, checked 2026-12-25 against the raw scan (section 13).

### Left side, last phase

**Built into the light body 2026-12-25. Planes and checks are in section 14.**
- Mirror at draw time from the same file, so nothing extra downloads. Each mirrored part says "Mirrored from the right".
- **Legs:** a plane fitted to the two real hip bones works. The mirrored femur sits 1.0 mm from the left hip bone, against 1.2 mm on the right [measured].
- **Arm and ribs need their own plane.** The hip plane moves the body of the sternum by 21 mm sideways and 18 mm back [measured]. Fit one to the sternum, then check the ribs and clavicle for overlap. **Done, with one change:** only the sideways position comes from the sternum. Its tilt does not, because her sternum leans about 5 degrees (section 14).
- The left hip bone is never replaced by a mirrored one.
- Mirrored bones can be tapped in Explore. In games they are on screen but never asked (2026-12-27, replaces "hidden in games"). In Find it a tap on one counts as its right-side bone.

## 4. Donors and labels

### The male spine: labelled exception

**It cannot simply be slotted in.** His chest section is longer than hers. With the best up-and-down shift, his vertebrae sit from 21 mm too high (T1) to 14 mm too low (T8) against her rib heads [measured, rib heads picked by script, so treat as roughly right].
**His transform, separate from hers:** a shift only, no turn, no scaling: x -5.0, y -425.1, z -22.3 mm, that is `[1,0,0,0, 0,1,0,0, 0,0,1,0, -0.0050,-0.4251,-0.0223,1]`. Sideways and depth are fitted to the same rib heads.
**He passes through her bones in 24 places** [measured]: up to 8.1 mm deep at L5 to sacrum and T8 to rib 9, 5.3 mm at C1 to occipital, 4.1 mm at C1 to mandible, 3.8 mm at C4 to hyoid. An earlier trial gave 22 mm at L5 by another measure.
She also has six lumbar vertebrae, and he has five.

- **Body view:** see-through and in its own tint, placed by that best shift, behind a switch: **Spine (different donor)**, on by default.
- **Trimmed (decided 2026-12-25):** C3 and every vertebra that cuts into any of her bones are hidden. In the released body 16 are hidden and 8 stay: C5 to C7 and T12 to L4 (section 14). **Replaced 2026-12-26:** all 24 are hidden in the next body (section 17), so the switch, its label and the lines below on gaps go with it. The Spine region itself still shows all 24.
- **No scaling or bending to make it fit.**
- **Always visible while it is on:** "Male spine, see-through. Vertebrae hidden where they do not fit her body." The card adds: "From a different person: a man, 38."
- **Tap:** opens the Spine region, where it is solid and correct on its own.
- **Never taught or asked in the body view:** rib-to-vertebra joints, L5 to sacrum, C1 to skull, or the number of lumbar vertebrae.
- **Gaps show with the switch on too:** no C1 to C4, no T1 to T11, no L5.
- With the switch off, the trunk shows one long gap and says "Her own spine is not built".

### Text shown

| Where | Text |
|---|---|
| Body view and every female region | "Donor: one woman, 59 (Visible Human Female). One person's bones, not an average." |
| Spine region | "Donor: one man, 38 (Visible Human Male). Not the same person as the other regions." |
| Talus, calcaneus, cuboid, medial cuneiform | "Donor variant: larger than published averages", with z-scores on the evidence sheet |
| Skull | "Donor variant: this is one 59-year-old woman's skull, not a typical young skull", plus its findings: no upper teeth, 7 lower teeth, and a foramen spinosum that opens sideways on both sides (a wall too thin for the scan cannot be ruled out) |
| Tier C bones | "Explore only", plus the reason in one sentence |
| Bones with one Tier C joint edge | "One joint edge is uncertain", plus which one |
| Every own bone | "Source-checked · Not expert-reviewed", linked to the evidence sheet |
| Every own view and still picture | "Courtesy of the U.S. National Library of Medicine", and that the model does not reflect the most current NLM data |

- **Evidence sheet:** one static page, `/anatomy/evidence`, one section per region: source, donor, method, sizes with z-scores, known limits, tier. Built from the provenance files plus the region JSON, and saved for offline.
- Donor, variant and tier are data in the region JSON. No label text in components.
- Drop the "adult male reference model" note from our regions. It belongs to the interim model only.

## 5. Tier C

| Bones | Status | In games |
|---|---|---|
| T5, T6, rib 11 | Accepted, whole bone (2026-12-24) | Out |
| Third and fourth toes, middle and distal phalanges (4 bones) | Accepted, whole bone (2026-12-24). The scan shows no gap, so they may be fused | Out |
| Trapezoid, metacarpal 2, little finger middle and distal phalanges | Accepted for **one joint surface** each | **In** for naming and finding the whole bone. Out of any question about that joint edge |
| Ethmoid, both lacrimals, both inferior conchae, vomer | Accepted, whole bone (2026-12-25) | Out |
| Both palatines | Accepted for their **edges** only (2026-12-25) | **In** for naming and finding the whole bone. Out of any question about an edge |

- **Take tiers from the region JSON, not the provenance files.** Those are frozen and still say "Proposed" for T5, T6, rib 11 and the four toe bones.
- **Never a question, an answer option or a wrong-answer choice.** One shared check, `inGames(structure)`: not unreviewed and not Tier C as a whole bone. `nameOptions`, `validateRegion` and the tap handler all use it.
- **One doubtful edge is a separate field,** `tierCEdge`, naming the joint and the reason. It does not affect `inGames`. No joint-edge question exists today; any added later must skip these edges: trapezoid to metacarpal 2, and the little finger's end joint.
- **Stay on screen in games.** This differs from unreviewed nerves, which are hidden. Hiding T5, T6 or rib 11 would make learners miscount every level below. **Exception:** the ghost trim hides T5 and T6 in the body view, where the spine is never asked and levels cannot be counted (section 14).
- **Tapped during Find it:** "That one is Explore only. Try another." It is not named and not counted as a miss.
- A test pins both lists, so removing a bone from it is always deliberate.

## 6. What the learner does

**Body → region → bone,** in one full-screen viewer with one canvas.

1. **3D Identifier** gets a "Skeleton" card above the region list. Region cards stay.
2. **Body view:** turn, zoom, tap. Front, back and side buttons, plus a text list that does the same job. The canvas is about 64% of screen height here, not 46%.
3. **Tap a part:** its name and labels, then **Open in detail**. A second tap on the same part also opens it.
4. **Region view:** the camera moves in while the file loads, then the detailed bones replace the light ones. The same three modes as today: Explore, Find it, Name it.
5. **Back,** including the phone's back gesture, goes up one level. Closing from the body closes the viewer.
6. **From a case,** open the region directly, never the body.

### 18 body targets

At 390 px the whole skeleton is about 500 px tall, so a rib is roughly 7 px from the next one. Small bones become groups:

- **Single bones (13):** cranium, mandible, clavicle, scapula, humerus, radius, ulna, right hip bone, left hip bone, femur, tibia, fibula, sternum (manubrium and body as one).
- **Groups (5):** hand, foot, ribs, spine, sacrum with coccyx. The card says what is inside, for example "Hand and wrist, 29 bones", and opens the region.
- The hyoid appears only in the skull region.

### Reusing taps and quizzes

- The body is an ordinary `AnatomyRegion`, so `resolveTap`, `tapFinds`, `nameOptions`, the cards and the list work as they are. New parts: several model files per region, and an `opens` field.
- **Body games:** single bones plus hand, foot and ribs. Never the spine, because its position is ours, not anatomy.
- **Region games:** as in the ankle now. Vertebrae, ribs, carpals and phalanges are asked here only.
- **Practice only, as now.** No score, streak or repetition. The levels and scoring in `anatomy-3d-accuracy.md` section 7 are a separate feature.
- Each new bone needs a source for its name. A teaching line can wait: the card already handles "Name only".

## 7. Loading

| File | When | Limit |
|---|---|---|
| Viewer code | On tap, as now | Unchanged |
| `body.json` and one light body file | When Skeleton opens | 300 KB for both. The light body is 149 KB |
| One detailed file | When that region opens | 400 KB each |
| Fallback picture | Only without WebGL | |

**Rules**
- **No prefetch** of detailed files. A learner on mobile data pays only for what they open.
- **One detailed region in memory at a time,** plus the light body. Free the old one before parsing the next. Reopening reads from the saved copy.
- **A failed file affects only itself.** That part is missing, the list says "Hand could not load. Retry", and the rest works.
- **Slow detail:** keep the light bones on screen with the size and progress. Never a blank canvas.
- **Leaving early** cancels the download.

**Region files.** The ten regions become nine detailed files, because the ankle needs the whole leg:

| Detailed file | From | Triangles | About | Opens from pack |
|---|---|---|---|---|
| Ankle, foot and leg | own-leg, talus from own-ankle, own-hindfoot, own-forefoot | 66,598 | 346 KB | ankle-weber (section 9), open-fracture-gustilo |
| Thigh and knee | own-thigh-knee | 17,998 | 80 KB | tibial-plateau-schatzker |
| Pelvis and hip | own-pelvis-hip | 52,998 | 236 KB | femoral-neck-garden, hip-intertrochanteric |
| Shoulder and arm | own-shoulder-arm | 36,000 | 157 KB | proximal-humerus-neer, clavicle-allman |
| Elbow and forearm | own-elbow-forearm | 16,000 | 71 KB | distal-radius, at a wrist view |
| Wrist and hand | own-wrist-hand | 70,394 | 362 KB | scaphoid |
| Spine | own-spine | 76,000 | 386 KB | None |
| Ribs and sternum | own-ribs-sternum | 56,400 | 265 KB | None |
| Skull | App copy of own-skull, not made yet | 80,000 target | About 389 KB [trial] | None |

`salter-harris` gets no button: our donor is an adult, with no growth plates.

**Offline: three traps in today's code**
1. **`allRegions()` lists only regions linked to a case pack.** Spine, ribs and skull have none, so their JSON would not be validated or saved. Build the list from the hub and the packs.
2. **The service worker deletes any saved model not on its list** at each deploy. Light files must be on that list.
3. **"Save 3D for offline" saves everything at once.** Show sizes per region, with the body first.

Everything saved comes to about 2.9 MB: 1.9 MB of detail, up to 0.4 MB of skull, 0.3 MB of body and the 0.3 MB interim ankle. The cap is 5 MB.

## 8. Triangles and iPhone Safari

### Body budget

**Built 2026-12-25: 37,596 drawn, under the 40,000 opening limit with the left side and the ghost counted** (section 14). This replaces the earlier plan of 35,000 stored, about 54,500 drawn and a separate 60,000 limit for the body.

- **Draw calls:** 30, with the left side and the hyoid. The limit is 100.
- The light file is for the body view only, and never for a question about a bone's shape.

### Region budget

Five own regions pass today's 40,000 opening limit: ankle, pelvis, hand, ribs and spine. All are under the 80,000 limit for everything switched on. That lower limit left room for layers these files do not have. **So a bones-only region may open at up to 80,000, on one condition: it passes the frame rate test below on both phones** (decided 2026-12-24). Until it passes, the region does not ship over 40,000.
If it fails, simplify the app copy within 0.5 mm for hand and foot and 1 mm elsewhere. Never touch the frozen file.

**The skull's master is frozen at 120,970 triangles, 564 KB compressed** (decided 2026-12-25). The app never loads it. An app copy of 80,000 triangles, about 389 KB, is made after the frame rate test below. Until that test passes on both phones, the 40,000 opening limit holds and the skull does not ship.
In the trial copy, bones touched along their joints and the right condylar canal narrowed to 0.9 mm. So the real copy needs the gap step again and a full `skullqa.py` pass. Its thin walls are drawn 1 mm thick; never teach that thickness.

### iPhone Safari

| Risk | What to do |
|---|---|
| Few live WebGL contexts | One renderer for body and regions. Never open a second. Keep the forced release on close |
| Context lost after switching apps | Today this shows "could not load". Rebuild once when the page is visible again, in the same view, then show the error |
| Memory | Geometry is small: about 5 MB even with every region loaded [estimate]. The canvas is larger, so keep the pixel ratio cap of 2 |
| Slow taps | Each tap tests 25 points against every visible mesh. Test bounding boxes first. Add an index only if a tap takes over 50 ms |
| Stutter on highlight | `highlight` refreshes every material on every tap. Change only the parts that changed |
| Battery | Keep draw-on-change. The camera move is the only animation, and it is skipped under reduced motion |
| Zoom limits | `maxDistance` is 1.4 m, too close for her 1.70 m body. Set limits per view: numbers in section 14 |
| Page scroll and back swipe | Keep the full-screen dialog. Test the edge swipe against turning the model |
| Saved files cleared by Safari | Offer the download again, as now |

**Pass marks, on one real iPhone and one mid-range Android [target]:** 30 fps while turning the body and the largest region (spine). First body part on screen within 2 seconds on 4G. A tap answers within 50 ms. Ten rounds of body to region and back without a reload or lost context.
A simulator does not count. **No phone has been tested yet, not even for the live ankle.**

## 9. Two models, never mixed

- **A region shows all our bones or all of the interim Open3DModel, never both** (2026-12-21). The body view uses only ours.
- The ankle card offers **Bones** (ours) and **Ligaments and nerves** (interim). Switching reloads the scene and changes donor, credit and license text.
- **The Weber case button keeps opening the interim view,** because its ligaments are the teaching point. It gains a link to our bones.
- No other region has an interim view, so none can lose content.

## 10. Data and build changes

- `content/anatomy/body.json`: the matrix, each region's frame, light files, the 18 targets, spine shift, missing-bones text.
- `AnatomyRegion` gains `donor` and accepts several model files. Structures gain optional `tier`, `tierReason`, `tierCEdge`, `variant` and `opens`.
- `tools/anatomy/build.mjs` accepts several source files, each checked against its frozen SHA-256, and a light mode that groups meshes. Sources stay in the cache outside the repo.
- `ATTRIBUTION.md` gets a row per file, and `LICENSE-SCOPE.md` stops saying no own mesh is in the repo. The attribution test expects CC BY-SA for every region, so make it check each row's own license.
- **Our meshes go in the public repo, all rights reserved** (decided 2026-12-24). Anyone can download them, and the notice does not stop copying.

**Tests:** the matrix is rigid. The three gaps in section 3 hold within 0.1 mm on the frozen files. No bone appears twice in the body. Budgets hold. Every own region has a donor and NLM credit. A whole-bone Tier C is never a target or an option. The spine is never in a body game. No file holds a texture. The service worker list includes every light file.

## 11. Rollout

One phase per session. Each ends with tests, a look at 390 px and a commit. Pushing is Mathew's call.

| Phase | Ships | Done when |
|---|---|---|
| **1. Ankle, foot and leg** | Our bones in the current viewer, beside the interim view. Tier, donor and variant labels, evidence sheet, multi-file build | Tests pass, both phones measured, old view unchanged. **Meets On Body's need for our ankle in the app** |
| **2. Hip and knee** | Pelvis and hip, thigh and knee, with case buttons | Same checks |
| **3. Body view, lower half** | Skeleton card, light files, matrix, body to region and back | Phone pass marks met. Title says "Skeleton, lower half" |
| **4. Arm and chest** | Shoulder, forearm, hand, ribs. First phase where leg and chest frames meet | The three gap checks pass, and the shoulder looks right from four sides |
| **5. Spine** | Spine region, then the ghost in the body | Label on screen at all times, no body question touches it |
| **6. Skull** | Master frozen 2026-12-25. Waits for the frame rate test | App copy of 80,000 triangles made and passed by `skullqa.py`. Frame checked. Tiers and donor findings shown |
| **7. Left side** | Mirroring, own plane for the chest | No overlaps. Title becomes "Full skeleton", with the missing bones listed |

- **Stop rule:** if phase 1 misses the phone pass marks, fix that before phase 2. Later regions are larger.
- **Rollback:** each region is one line in `index.json`.
- **Review:** `reviewStatus` stays "pending" everywhere. No one with anatomy training has looked at any of these bones.

**Out of scope:** patella, rib cartilage, own ligaments and nerves, joint movement, exploded views, scoring, On Body itself.

## 12. Conflicts and decisions

### Conflicts found
1. **Spine.** DECISIONS.md (2026-12-23) says the male spine and female bones are "never joined as one body". Settled: that rule stands. The see-through, labelled ghost shares the picture but is never joined.
2. **The brief named arm and hand** for the frame fix. Pelvis, thigh, leg and foot need the same one (section 3).
3. **Opening limit of 40,000 triangles** (`anatomy-3d.md` and a test). Five own regions exceed it. Settled: 80,000 for bones-only regions that pass on both phones. The test changes when phase 1 is built.
4. **Overview source.** `anatomy-3d-accuracy.md` section 6 planned the overview from Open3DModel. This uses our bones, and keeps its limits.
5. **One joint surface or whole bone.** Mathew's wrist and hand decision covers one surface. `on-body-camera-free.md` drops the whole bone. Settled for 3D Identifier: these four bones can be named. On Body keeps its stricter rule, which only covers the ankle and foot.

### Decided (Mathew, 2026-12-24)
1. **Male spine:** shown in the body as a labelled, see-through ghost, never joined to the female bones.
2. **Triangles:** bones-only regions may open at up to 80,000, only if they pass the frame rate test on both phones.
3. **Trapezoid, metacarpal 2 and the little finger's middle and distal phalanges:** allowed in name-the-bone games, left out of joint-edge questions.
4. **Third and fourth toes, middle and distal phalanges:** Tier C accepted, out of games.
5. **Our meshes** stay in the public repo, all rights reserved.
6. **Skull triangle cap:** master frozen at 120,970. App copy of 80,000 after the frame rate test.

Nothing here blocks phase 1 any more. Shipping it still needs the phone tests.

6. **"Matrix lives once, in body.json"** (section 3). That file is app data and does not exist yet. Until phase 3 the matrix is in this spec and in `tools/own-model/assembly.json`. Copy it from there, do not retype it.
7. **Body height.** Section 8 said a 1.6 m body. The real one is 1.70 m from crown to pointed toes. Settled 2026-12-25: camera limits follow 1.70 m (section 14).

### Not checked
- Nothing was viewed on a phone. The whole body was drawn on a computer only.
- The spine fit is approximate.
- iPhone risks come from the current code and general WebGL behavior, not from tests or sources opened for this spec.
- The light body was looked at on a computer only.

## 13. Assembly check, 2026-12-25 [measured]

Run on copies of the frozen files with `tools/own-model/step.sh pelvis-hip assemble.py` (about 45 seconds). All numbers are in `tools/own-model/assembly.json`. The copies and pictures are in the cache's `assembly/` folder, not in git.
All 12 frozen files still match their SHA-256.

### Frames and totals

| Region | Frozen file | Triangles in file | Used in the body | Frozen in | Transform |
|---|---|---|---|---|---|
| Ankle | `4d3cf895fa` | 12,000 | 5,000 (talus) | Leg frame | Matrix |
| Hindfoot | `6563c8a852` | 19,000 | 19,000 | Leg frame | Matrix |
| Forefoot | `d5a3b8d725` | 27,598 | 27,598 | Leg frame | Matrix |
| Leg | `d1edc9ff15` | 15,000 | 15,000 | Leg frame | Matrix |
| Thigh and knee | `804d8005bb` | 17,998 | 11,998 (femur) | Leg frame | Matrix |
| Pelvis and hip | `48c58511a6` | 52,998 | 45,998 (no femur piece) | Leg frame | Matrix |
| Shoulder and arm | `c317abb76e` | 36,000 | 36,000 | Leg frame | Matrix |
| Elbow and forearm | `d3b744cbd4` | 16,000 | 16,000 | Leg frame | Matrix |
| Wrist and hand | `f8a9030703` | 70,394 | 70,394 | Leg frame | Matrix |
| Ribs and sternum | `9816f1b494` | 56,400 | 56,400 | Chest frame | None |
| Skull | `d5f8e5aac8` | 120,970 | 120,970 | Chest frame | None |
| **Her body** | | | **424,358, 108 bones** | | |
| Spine, male, ghost | `806fcc3b82` | 76,000 | 76,000, 24 bones | Male scan frame | Own shift (section 4) |
| **On screen in full detail** | | | **500,358** | | |

### Is the frame right?

- **Against the raw scan:** where the CT shows the bone edge, bones built from the CT sit within 0.05 mm of it on most regions, 0.24 mm at worst (ethmoid, too thin for the scan). The fingertips read up to 0.7 mm, partly because so small a bone fixes its own place poorly.
  The carpals read up to 0.5 mm: their shapes come from the photographs. A hip bone moved 3 mm on purpose is noticed.
- **Did she move between scans?** From skull to thigh every pair of neighbouring slices was compared. The only move is the known one at 1985 to 1986 (3.6 mm back, 6.1 mm left), already undone in the frozen femur. So head, chest, arm and pelvis share one position. A gap lost straight along the table would not show in this test. It was a one-off script, not kept.
- **Same bone in two files:** the four doubled bones lie on each other within 0.35 mm. This is what ties the leg and foot to the pelvis: the scan check covers only slices up to 1980, so not the shin or foot, nor the smallest skull pieces.

### Overlaps and gaps

**No overlap in her body:** 4,745 pairs of bones from different regions, none crossing, none inside another.

| Pair | Gap | Reads as |
|---|---|---|
| Clavicle to manubrium | 3.60 mm | Joint |
| Clavicle to rib 1 | 6.43 mm | Clear |
| Scapula to rib 2 | 6.69 mm | Clear |
| Humerus to ulna, to radius | 3.78, 5.03 mm | Too wide: the known 1 to 2 mm |
| Radius to scaphoid, to lunate | 1.35, 1.39 mm | Joint |
| Hip bone to femur | 0.91 mm | Joint |
| Femur to tibia | 1.28 mm | Joint |
| Talus to tibia, to fibula | 0.60, 0.58 mm | Joint, after the 13.6 degree turn |
| Talus to calcaneus, to navicular | 0.31, 0.28 mm | Joint |
| Skull to rib 1 (hyoid, occipital) | 77.0, 112.7 mm | Empty neck |
| Mandible to manubrium, to clavicle | 105.8, 89.4 mm | Empty neck |
| Rib 12 to hip bone, to sacrum | 76.9, 113.7 mm | Empty waist |
| Hand to hip bone, to femur | 31.3, 50.7 mm | Clear |

**Skull to her own neck cannot be measured:** her neck is not built. His C1 runs 5.3 mm into her skull base.

**Left and right:** only the pelvis and skull have both sides. Hip bones: volumes 342 and 346 ml, crests level within 0.5 mm, lower ends within 1.4 mm, fronts within 3.6 mm. Paired skull bones differ by 0 to 10%, except the small inferior conchae (30%, Tier C).
The body of the sternum sits about 6 mm left of the manubrium's middle. All of this is as she was scanned, nothing to correct.

### What would look broken to a learner

1. **Three floating blocks** with the spine off: skull, chest with arm, pelvis with leg. The trimmed ghost does not tie them together: it adds two loose pieces, with an empty neck top and an empty chest behind the ribs (section 14).
2. **The untrimmed ghost cuts through her bones** at the skull base, jaw, hyoid, ribs and sacrum. The light body hides every vertebra that does.
3. **One-sided:** no left arm, leg or ribs. Only the pelvis and skull are whole.
4. **Sternum floats:** no rib cartilage, so ribs 1 to 7 end in air. Right cartilages 1 to 10 are frozen since 2026-12-25 (`own-rib-cartilage`), not wired in yet. The mirrored left side cuts into the sternum by up to 4.5 mm and must be trimmed first.
   - Caption now, until it is wired: "Rib cartilage not shown."
   - Caption once it is in the light body: "Rib cartilage is simplified and partly drawn. Do not judge its shape or thickness."
5. **No patella,** so the knee looks empty from the front.
6. **Elbow gap** is visible from the front.
7. **Pose:** jaw open, no upper teeth, forearm bent with the hand in front of the hip, toes pointing down.

Tier C is unchanged. A clean fit says where a bone sits, not that its doubtful parts are right.

### Blockers before a full-skeleton view can ship

| Blocker | Status |
|---|---|
| **Frame rate test** on one real iPhone and one mid-range Android | **Not run. This is the shipping gate: nothing in this spec ships until it passes on both phones.** No phone has been tested, not even for the live ankle |
| **40,000 triangles on opening** | **Solved for the body view:** the light body draws 37,596. Still over 40,000 on their own, so they wait for the frame rate test: ankle with foot and leg 66,598, pelvis 52,998, ribs 56,400, hand 70,394, spine 76,000, skull 120,970 |
| **Light body** | **Built** (section 14). Not in the app or the repo |
| **Skull app copy** of 80,000 | Not made. Waits for the frame rate test |
| **Ghost against her skull** | **Solved:** C1 to C4 hidden (section 14) |
| **Ghost against her trunk** | **Solved by hiding:** T1 to T11 and L5 hidden, no cut stays. The price is a 262 mm gap behind the ribs |
| **Phases 1 and 2** | Not started. No own region is in the app |
| **Left side** | **Solved in the light body.** The detailed regions stay right side only |
| **Body view in the app** | Not started: `body.json`, the swap (section 15), labels, camera limits |
| **Expert review** | None. Every bone stays "Not expert-reviewed" |

## 14. Light body and ghost trim, 2026-12-25 [measured]

Built by `tools/own-model/step.sh pelvis-hip light.py` (about 20 seconds, same bytes every run). Numbers are in `tools/own-model/light-body.json`, checked by `tests/lightBody.test.ts`.
The file is `light-body.b4f99c2463.glb` in the cache's `assembly/` folder, not in git, like the frozen files. All 12 frozen files still match their SHA-256.

### Ghost trim

**Rule (Mathew, 2026-12-25, replaces the skull-only rule of the same day):** hide C3 and every ghost vertebra that cuts into any of her bones, ribs and sacrum included. All 24 were tested in full detail against all her bones, mirrored left side included.

**Released body only; section 17 replaces it.** 16 hidden, 8 stay: C5, C6, C7, T12, L1, L2, L3, L4. Three of the 16 (C1, C2, C4) were already hidden. This pass tested the other 21 and hid 13 more.

| Hidden | Cuts into | Deepest |
|---|---|---|
| C1 | Occipital, mandible, right temporal, sphenoid | 5.2 mm |
| C2 | Mandible, right temporal | 3.0 mm |
| C3 | Nothing. Clears the hyoid by 0.09 mm, hidden by decision because it would float alone | None |
| C4 | Right horn of the hyoid | 3.8 mm |
| T1 | Rib 1 | 3.1 mm |
| T2 | Ribs 1, 2 | 4.6 mm |
| T3 | Ribs 3, 4 | 5.4 mm |
| T4 | Ribs 4, 5 | 4.0 mm |
| T5 | Ribs 5, 6 | 4.5 mm |
| T6 | Ribs 6, 7 | 7.7 mm |
| T7 | Ribs 7, 8 | 6.5 mm |
| T8 | Ribs 8, 9 | 8.1 mm |
| T9 | Rib 10 | 6.5 mm |
| T10 | Ribs 10, 11 | 6.2 mm |
| T11 | Rib 12 | 5.1 mm |
| L5 | Sacrum | **8.1 mm**, the deepest cut removed |

- **No cut stays,** in full detail or in the light body. The closest vertebra left is T12, 2.3 mm from rib 12.
- **What is left is two loose pieces, not a spine:** C5 to C7 in the neck, and T12 to L4 in the lower back.

| Gap | Nearest points | What is missing |
|---|---|---|
| Neck: skull to C5 | 54.5 mm | C1 to C4 |
| Trunk: C7 to T12 | **262.0 mm** | T1 to T11, so nothing stands behind the ribs |
| Low back: L4 to sacrum | 8.2 mm | L5. The gap looks small, so a learner could take L4 for L5 |

- **Nobody can count vertebrae here,** and the ribs meet no spine. Never use the body view to teach levels, rib joints or spinal curves. The Spine region still shows all 24, solid.
- T5 and T6 (Tier C) are hidden with the rest. They stay Tier C in the Spine region.
- See-through and never joined, as decided. Label: "Male spine, see-through. Vertebrae hidden where they do not fit her body."

### Mirror planes

Points with `normal . p = offset`, body frame, mm (x is her left). Ready-made matrices are in `light-body.json`.

| Plane | Normal | Offset | Fitted to | Mirrors |
|---|---|---|---|---|
| Hip | 0.999972, 0.001787, 0.007243 | -3.093 | Both real hip bones | Femur, tibia, fibula, foot |
| Chest | Same | 4.510 | Sternum, sideways only | Ribs, clavicle, scapula, humerus, radius, ulna, hand |

- **Why not the sternum's own tilt?** It leans about 5 degrees. Following it puts the left hand 38 mm higher and 67 mm further out than the right one. Her real left side is in the CT, though we never built it, so it was used as the judge:

| Median distance from the mirrored bone to her real left side | Chest plane used | Sternum's own tilt |
|---|---|---|
| Ribs | 4.7 mm | 5.9 mm |
| Shoulder and upper arm | 4.1 mm | 4.5 mm |
| Forearm | 12.3 mm | 42.0 mm |
| Hand | 22.1 mm | 64.7 mm |

- **A mirrored bone is not her left bone.** The hand is about 2 cm off, because she did not lie evenly. Never teach the left side's position.
- Never mirrored: the skull, sternum, sacrum, coccyx, ghost, and the left hip bone, which is real.
- **Known unevenness:** rib 1 is 17 mm from the manubrium on the left and 9 mm on the right.

### Size

| | Triangles |
|---|---|
| Right side and middle | 22,416 |
| Left side, mirrored | 13,482 |
| Ghost, 8 vertebrae | 1,698 |
| **Drawn** | **37,596, limit 40,000** |
| Stored in the file | 24,114 |

**152,452 bytes (149 KB)** compressed, 30 draw calls. The left side is a second node on the same mesh, so it adds almost nothing to the file.

### Loss per region

Distance between the full and the light surface, both ways.

| Region | Full | Light | Mean mm | 95% within, mm | Worst mm | Worst bone |
|---|---|---|---|---|---|---|
| Ankle (talus) | 5,000 | 210 | 0.56 | 1.42 | 3.48 | Talus |
| Hindfoot | 19,000 | 872 | 0.45 | 1.24 | 3.04 | Calcaneus |
| Forefoot | 27,598 | 1,694 | 0.42 | 1.17 | 2.32 | Fifth metatarsal |
| Leg | 15,000 | 1,000 | 0.51 | 1.41 | 3.25 | Fibula |
| Thigh | 11,998 | 840 | 0.60 | 1.65 | 4.29 | Femur |
| Pelvis | 45,998 | 2,898 | 0.52 | 1.55 | 4.45 | Sacrum |
| Shoulder and arm | 36,000 | 1,830 | 0.44 | 1.21 | 3.04 | Humerus |
| Elbow and forearm | 16,000 | 920 | 0.39 | 1.10 | 2.23 | Radius |
| Wrist and hand | 70,394 | 3,276 | 0.29 | 0.77 | 1.58 | Metacarpal 2 |
| Ribs and sternum | 56,400 | 3,278 | 0.53 | 1.46 | 3.52 | Rib 4 |
| Skull | 120,970 | 5,598 | 0.70 | 2.12 | 7.57 | Right temporal |
| Spine, ghost (8 vertebrae) | 26,200 | 1,698 | 0.83 | 2.32 | 6.40 | L1 |

At 390 px one screen pixel is about 3 mm of body, so most of the loss is under a pixel until the learner zooms in.

**Tier C is unchanged.** 11 of the 13 whole-bone and all 6 edge-only bones carry their tier in the file, on both sides. The other two, T5 and T6, are hidden. Simplifying removes detail; it never makes a bone more certain.

### Checks

- **Mirroring adds no overlap,** in full detail or in the light body.
- **Simplifying made 35 pairs of neighbours touch.** Every joint was nudged clear. 17 pairs of skull plates still touch along their seams, inside one tap target.
- **Every mirrored part is labelled** in the file: "Mirrored from the right", with its plane.
- **Not clean enough for measuring:** 23 light bones, mostly skull, have pinched edges or small folds. None has a hole. Fine to look at. Never use the light body for a gap, a size or On Body.
- The styloid tips are loose pieces in the skull master and are kept.
- Still visible: no patella, no rib cartilage, open jaw, wide elbow gap (section 13).

### Camera, for her real 1.70 m

She runs from y -1.392 to 0.308 m and is 0.51 m wide with the left side. The viewer's lens is 35 degrees.

| Setting | Value |
|---|---|
| Look at | 0, -0.542, 0 |
| Opening distance | 3.0 m (all of her, with 10% margin) |
| `maxDistance` | 3.6 m, was 1.4 |
| `minDistance` | 0.3 m |

Region views keep today's limits.

## 15. Region swap: design only, not built

**Rule: the light body and a detailed region are never drawn in the same frame.** So the most ever drawn is the larger of the two, never the sum.

### Steps

| Step | What happens | Drawn | In memory |
|---|---|---|---|
| 1. Body open | Light body only | 37,596 | 24,114 |
| 2. First tap | Highlight and card: name, labels, size, **Open in detail**. No download | 37,596 | 24,114 |
| 3. Open | Camera moves in on the light part while the file loads. Progress on screen | 37,596 | 24,114 |
| 4. Loaded | File is parsed and compiled while hidden | 37,596 | 24,114 + region |
| 5. Swap | In one frame: hide the light body, show the region in its own frame, camera set to match | Region only, 80,000 at most | 24,114 + region |
| 6. Back | In one frame: show the light body, hide the region. Then free the region | 37,596 | 24,114 |

- **The region keeps its own frame** (section 3). For regions in the leg frame, the body matrix moves the camera at the swap, not the mesh, so nothing jumps. Then the camera eases to the region's first view, or cuts there under reduced motion.
- **Leaving during 3 or 4** cancels the download and throws away anything parsed. Only the latest tap counts.
- **A failed file** leaves the light body on screen, with Retry on the card.
- **No region to region jump.** Back to the body first, so two regions are never in memory together.
- **Which file opens** comes from `opens` on each part in the light file. `body.json` maps it to a file, SHA-256, size and triangle count.

### What each part opens

| Light parts | Region | Triangles | Under 40,000? |
|---|---|---|---|
| Tibia, fibula, foot | Ankle, foot and leg | 66,598 | No, needs the phone test |
| Femur | Thigh and knee | 17,998 | Yes |
| Hip bones, sacrum and coccyx | Pelvis and hip | 52,998 | No, needs the phone test |
| Clavicle, scapula, humerus | Shoulder and arm | 36,000 | Yes |
| Radius, ulna | Elbow and forearm | 16,000 | Yes |
| Hand and wrist | Wrist and hand | 70,394 | No, needs the phone test |
| Ribs, sternum | Ribs and sternum | 56,400 | No, needs the phone test |
| Male spine | Spine, all 24, solid | 76,000 | No, needs the phone test |
| Cranium, mandible | Skull | 80,000, not made | No, needs the phone test |

- **Under 40,000 is not permission to ship.** It only means the triangle limit is met. The frame rate test gates the whole view.
- **A mirrored part** opens the right-side region. The card says "Detail is shown on the right side". The real left hip bone is in the pelvis file.
- **Hyoid:** drawn, not a tap target. It is in the skull region.
- **In body games,** mirrored bones are shown but never asked (section 3).

### The skull copy

- **Now:** the skull has no file in `body.json`. Tapping it shows the card, and "Detailed skull is not ready yet" where the button would be. The 120,970 master is never offered.
- **When the 80,000 copy exists:** add its file, hash, size and count to `body.json`. No other change.
- **It fits, with nothing to spare:** 80,000 alone is exactly the limit, which is why the light body is hidden first. About 389 KB against the 400 KB file limit.
- **Before it goes in:** the gap step and a full `skullqa.py` pass (section 8), with the count at 80,000 or less.
- **If a phone cannot hold 30 fps at 80,000,** make a smaller copy and measure its loss again. The swap stays the same.

## 16. Light body with kneecaps and rib cartilage, 2026-12-25 [measured]

File: `light-body.1cecb24704.glb`, 167,928 bytes (164 KB), 34 draw calls. Same script, same checks, all numbers in `tools/own-model/light-body.json`. The body assembly was rerun first: 442,356 triangles in 119 of her bones and cartilages, no overlap.

| | Triangles |
|---|---|
| Right side and middle | 23,602 |
| Left side | 14,670 |
| Ghost, 8 vertebrae | 1,698 |
| **Drawn** | **39,970, limit 40,000** |

- **30 triangles are left.** Anything added to the body view now needs something else simplified. No bone was simplified harder for this build.
- **Added:** kneecap 210 a side, mirrored on the hip plane. Rib cartilage 1,954 for both sides.
- **Loss of the new parts:** kneecap 0.34 mm on average, 1.94 worst. Rib cartilage 0.56 on average, 3.62 worst (left cartilage 7). Every other region is as in section 14, except ribs and sternum: 0.54 on average, 3.55 worst (sternal body).
- **Ghost trim rerun** against the kneecaps and cartilage too: same 16 hidden, same 8 left. Section 17 drops these 8 too.

**Left rib cartilage is a trimmed mesh of its own,** not a mirrored copy of the right. Everything within 0.5 mm of the sternum or the right cartilage, or past the midline, is taken off. The right side is untouched.
- Trimmed: 1 and 3 to 8, by 1 to 9% of their volume. Cartilage 8 reached 6.2 mm past the midline plane and 7 reached 1.8. Untouched: 2, 9 and 10.
- After the trim, left cartilages 1 to 7 sit 0.08 to 0.40 mm from the sternum, so it is held on both sides.

**Overlaps:** none, tested on the packed file: 561 pairs of parts, no crossing triangles, no corner of one inside another. Skull plates still touch along seams inside one part (17 pairs).

**Tier C:** cartilages 1, 8, 9 and 10 are drawn. 4, 6 and 7 are traced but treated as Tier C (Mathew). All cartilage stays out of games.

**Ribs region** now holds the ten right cartilages: 70,398 triangles, 351,236 bytes. The 80,000 opening allowance was for bones only, so releasing it with cartilage needs Mathew's word as well as the phone test.

**Text in view now:** the region's pose note, "Mirrored from the right" on mirrored parts, the cartilage caption, and the ghost's label while it is on. A link in the viewer's footer leads to the credits.

## 17. Next light body: her V1 to V6, no male vertebra, 2026-12-26 [measured]

File: `light-body.2991f5296d.glb`, 174,528 bytes (170 KB), 35 draw calls (was 34), in the cache's `assembly/next/`. Numbers: `tools/own-model/light-body-next.json`, checked by `tests/lightBodyNext.test.ts`.
**Released 2026-12-26:** the phone pass is recorded, so the phone gate (end of this section) is open and the app shows this body. `light-body.json` is now the record of the body before it.

| | Released | Next |
|---|---|---|
| Her bones without V1 to V6 | 38,272 | 36,390 |
| V1 to V6 | 0 | 3,598 |
| Male vertebrae | 1,698 (8) | 0 |
| **Drawn, limit 40,000** | **39,970** | **39,988** |

**12 triangles are left.**

### No male vertebra
- 20 of his 24 cut into a bone drawn as hers. Deepest: T12 into V1, 8.1 mm.
- C3, C5, C6 and C7 are clear of her and hidden by decision: they would float.
- So the neck and chest have no vertebrae: 383 mm from the skull to V1. V1 starts 9 mm from right rib 12.

### Her V1 to V6
- From `own-lumbar.6a607c2893.glb`, frozen 2026-12-26, record in `tools/own-model/provenance/own-lumbar.json`. Same shape as `9097ad94e0`, which it replaces, and `7df40a9927` before it: every triangle is in the same place.
- **V1 to V6 are places in the column, not levels.** The scan does not settle L1 to L6. Never teach or ask a level from them.
- **V6's Tier C zones are wider** (Mathew): both side processes and all surface drawn at the bases of its joints. They grew from 2,135 to 4,212 mm2. No drawn surface beside the joints is left outside. The zones also take in some surface the CT does show, which errs to the careful side.
- **V4 and V5 follow V6** (Mathew, 2026-12-26): the surface drawn at their joint bases, about 75 mm2 on each, is Tier C. Marked by the same rule as V6, in the frozen file and here. V4 grew from 1,413 to 1,850 mm2 and V5 from 1,262 to 1,841. No drawn surface beside the joints is left outside.
- Still not marked: about 190 mm2 elsewhere on V6, mostly the spinous process, and about 83 on V4 and 58 on V5.

### Tier C zones in the light file
Compression reorders triangles, so a zone kept as a triangle range would be lost. The zones are now split off first: the lower spine is one tap target in two pieces, 2,985 triangles and a Tier C piece of 613 (`tier: "C"`).
- A light triangle that touches a frozen zone at all goes into the Tier C piece, so the zone is never smaller than the frozen one. All of it is covered.
- Read back from the packed file: the two pieces hold the right triangles and meet without a crack.
- V3 has no zone.

### What the other bones gave up
Rule, set before the trial (builder's, not Mathew's): a region may lose at most 0.05 mm more on average and 0.15 mm more at the 95th percentile. **All pass.** Highest: 0.03 and 0.08 mm.
- **Hands: identical,** corner for corner, to the released body. The build stops if they are not.
- Sternum, sacrum, talus and seventh cartilages keep their old share, because thinning broke them.
- Overlaps: none after nudging, mirrored side included. 15 skull seams touch, was 17.
- New small flaw: one pinched edge on the left cheekbone. No holes.

### The phone gate
- `phoneGate` in `content/anatomy/index.json` names the exact file and its SHA-256. While `passed` is null, the app uses the released hub. When it holds a date, phone and system, the app uses the hub under `next`.
- Tests stop a gate whose hash is not the file in `public/models`. A rebuilt body needs a new hash there, and a new phone test.
- **Behind it:** the skeleton with her V1 to V6 (`own-body-next`), the Lower spine region, and the new name of the male spine. The two model files are in `public/models` with ATTRIBUTION.md lines, but no page, credit list or offline save links to them.
- How to run the test and open the gate: `phone-frame-rate-test.md` section 11.
- After the pass: a later session can remove `own-body` and the old hub.

### Lower spine region
- `own-lumbar`: V1 to V6 in full detail, 24,914 triangles, 135,272 bytes, under the 40,000 opening limit (T12 joined on 2026-12-29, section 18). A tap on the lower spine shows its card, and the button on it opens the region, as for every other part.
- The Tier C zones are pieces of their own in this file too, drawn paler. What they mean is on the credits page, like all tiers.
- Each card says that V1 to V6 are places, not level names. Nothing in it is asked in a game, and the region has no game tabs (`exploreOnly`).
- **Male spine:** its hub row becomes "Male spine", with "from a different person: a man, 38. Not part of the skeleton". No part of the body opens it. The region file itself is unchanged, so inside the viewer its title is still "Spine".
- The Spine switch, its label and "her own spine is not built" are gone from the new body. Its note says the vertebrae of the neck and chest are missing.

### Still to do
1. ~~Phone test.~~ Passed 2026-12-26 (`phone-frame-rate-test.md` section 11).
2. Nobody with anatomy training has looked at V1 to V6.

## 18. Her T12 in the Lower spine region, 2026-12-29 [measured]

Built on branch `preview-skeleton-finish`, not merged. Frozen as `own-t12.d3cbc6511f.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t12.json`.

- **Why this bone:** it is the next one up from V1, it can be named by the twelfth rib it carries, and it fits a region that already exists.
- **Edge seen on the CT:** 85% of the whole bone, 86% outside the marked zones, against the 67% rule.
- **Tier C, two small zones:** where the twelfth ribs meet it, 419 triangles. The part within 3 mm of right rib 12 scores 60%. The left side passes by number, but its border rests on seed points because the left rib is not built. Accepted by Mathew, 2026-12-29.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 11, right rib 12 (0.19 mm) or V1 (0.39 mm). Sizes were not judged.
- **Known flaw, not marked:** one small spot at the front right of the body sits about 1.5 to 2 mm outside a faint wall.
- **Region:** 28,914 triangles, 157,384 bytes, 7 bones. Under the 40,000 opening limit and lighter than the male spine that passed at 60 fps, but this file has not been timed on a phone.
- **The whole skeleton did not change.** It has 12 triangles left, and any new file needs its own phone test. So T12 shows only in Lower spine, and its card says so.
- **Still missing:** T1 to T10 and C1 to C7 (T11 joined the same day, section 19).

## 19. Her T11 in the Lower spine region, 2026-12-29 [measured]

Built on branch `preview-skeleton-finish`, not merged. Frozen as `own-t11.5fa8e7b0e5.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t11.json`.

- **Name:** it carries the eleventh frozen rib and sits on T12.
- **Edge seen on the CT:** 85% of the whole bone, 89% outside the marked zones, against the 67% rule.
- **Tier C, both sides:** the side process and the area where the eleventh rib meets the bone, 858 triangles. As whole areas they score 60% on the left and 61% on the right. The left border rests on seed points because the left rib is not built. Accepted by Mathew, 2026-12-29.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 10, right rib 11 (0.13 mm), right rib 12 or T12 (0.45 mm). Sizes were not judged.
- **Known flaw:** a pit on the right, inside the Tier C zone. A small spur on the frozen right rib 11 reaches in there, so the wall is set back. It may not be real.
- **Region:** 32,914 triangles, 179,584 bytes, 8 bones. Under the 40,000 opening limit. Not timed on a phone.
- **The whole skeleton did not change,** for the same reason as T12.
- **Still missing:** T1 to T10 and C1 to C7 (T10 joined the same day, section 20).

## 20. Her T10 in the Lower spine region, 2026-12-29 [measured]

Built on branch `preview-skeleton-finish`, not merged. Frozen as `own-t10.4bc1b5e728.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t10.json`.

- **Name:** it carries the tenth frozen rib and sits on T11.
- **Edge seen on the CT:** 89% of the whole bone, 92% outside the marked zones, against the 67% rule.
- **Tier C, both sides:** the side process and the area where the tenth rib meets the bone, 864 triangles. On the right, the surface facing rib 10 scores 64% and the side process 66.9%, just under the rule. As whole areas both sides pass (72% left, 76% right). The left is marked because its border rests on seed points: the left rib is not built. Accepted by Mathew, 2026-12-29.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 9, right rib 10 (0.11 mm), right rib 11 or T11 (0.60 mm). Sizes were not judged.
- **Known flaw:** the front of the right side process is rough, inside the Tier C zone, because the frozen rib 10 it is set back from is rough there. It may not be real.
- **Kept, not marked:** a small bright knob on the front of the right lamina. It is in the scan and could be calcified ligament.
- **Region:** 36,914 triangles, 201,672 bytes, 9 bones. Under the 40,000 opening limit. Not timed on a phone.
- **The whole skeleton did not change,** for the same reason as T12.
- **Still missing:** T1 to T9 and C1 to C7 (T9 joined the same day, section 21).
- **Before T9:** at 4,000 triangles it would take this region to 40,914, over the opening limit. It needs fewer triangles, a second region, or a new limit with a phone test. Mathew chose a second region (section 21).

## 21. Upper spine region, with her T9, 2026-12-29 [measured]

Built on branch `preview-skeleton-finish`, not merged. Mathew chose a second region because Lower spine is nearly full: Upper spine holds T9 and up, Lower spine stays T10 to V6. T9 is frozen as `own-t9.c9a5f54122.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t9.json`.

- **Name:** it carries the ninth frozen rib and sits on T10.
- **Edge seen on the CT:** 89% of the whole bone, 92% outside the marked zones, against the 67% rule.
- **Tier C, both sides:** the side process and the area where the ninth rib meets the bone, 1,017 triangles. By number no part falls under the rule, but two only just pass: the surface facing right rib 9 scores 68% and the left side process 67%. As whole areas they score 72% left and 77% right. Marked to match T10 to T12: the left border rests on seed points because the left rib is not built, and the right wall is set back from the frozen rib. Accepted by Mathew, 2026-12-29.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 8, right rib 9 (0.12 mm), right rib 10 (0.56 mm) or T10 (0.60 mm). Sizes were not judged.
- **Known flaw:** a pit on the right, where the pedicle meets the body, inside the Tier C zone. A small bump on the frozen right rib 9 reaches in there, so the wall is set back. It may not be real.
- **Found on the way, not changed:** the frozen right rib 9 leaves out a small part of its neck, near slices 1430 to 1435.
- **Region:** 4,000 triangles, 23,036 bytes, 1 bone. Room for nine bones of this size under the 40,000 opening limit. Not timed on a phone.
- **The whole skeleton did not change,** for the same reason as T12. No part of it opens Upper spine: the way in is the row on the 3D Anatomy page.
- **Still missing:** T1 to T8 and C1 to C7.

## 22. Her T8: stopped, not frozen, 2026-12-29 [measured]

- **Result:** built in the cache only (`lumbar/t8/`, read `REPORT.md` there). The surface facing the frozen right rib 9 is seen at 42%, against the 67% rule, and 4 triangles cross that rib. The whole bone scores 85%.
- **Cause:** the frozen right rib 9 holds a piece that the CT shows as T8's own lower right corner. T8's side wall and lower end plate run into it without a break, and a dark line parts it from the rib head. T8 set back from that rib gets a notch that is not real.
- **Trial with rib 9 left out:** the same surface scores 83%, the whole bone 87%, and the mesh checks pass. Not checked against a corrected rib 9.
- **The same fault higher up, by eye:** ribs 6 and 7 hold the lower right corners of T5 and T6. Rib 8 holds a thin sliver of T7. Rib 5 looks clean.
- **T7, T6 and T5 were not started.** Naming was not in doubt.

## 23. Heads of right ribs 6 to 9 rebuilt, 2026-12-29 [measured]

Asked for by Mathew after T8 stopped (section 22). Built on branch `preview-skeleton-finish`, not merged. New frozen file `own-ribs-sternum.bc25bff32e.glb`. The old one, `9816f1b494`, stays in the cache unchanged.

- **What was wrong:** each of the four heads held the lower right corner of the vertebra above it (T5 to T8). Ribs 6, 7 and 9 also left out part of their own neck.
- **What changed:** only those four heads and necks. The other ten bones have the same corners and triangles as before. The shafts and front ends of ribs 6 to 9 stayed within 0.5 mm.
- **Edge seen on the CT, head and neck as a whole:** rib 6 83%, rib 7 77%, rib 8 72%, rib 9 77%, against the 67% rule.
- **Tier C, joint edge only, proposed:** the border redrawn against the vertebra scores 66% (rib 6), 66.9% (rib 7), 17% (rib 8) and 49% (rib 9). Waits for Mathew. The ribs stay in the games, as other bones with one uncertain edge do.
- **Checks:** closed, one piece each, no self crossing. No overlap with each other, the rib cartilage (closest 0.11 mm, rib 8) or T9 to T12 (closest 0.12 mm, rib 9 to T9).
- **Rib 8:** a shallow dip on top of its head, where the corner of T7 sits.
- **Region:** 70,398 triangles as before, 351,152 bytes. Not timed on a phone again.
- **The whole skeleton did not change.** It still shows the old heads. Its rebuild and phone test are a separate job.

### 23a. Ribs 6 and 7, second correction, same day [measured]

Found while building T7: the new file still left out the back of the neck of ribs 6 and 7, where the scan shows bone. Frozen again as `own-ribs-sternum.341e5e8cc8.glb`, which is the file in use. `bc25bff32e` and `9816f1b494` stay in the cache unchanged. The numbers below replace the ones in section 23.

- **What moved, against `bc25bff32e`:** ribs 6 and 7 at the back of the neck, up to 4.3 mm. Ribs 8 and 9 at a few points of the joint edge, up to 2.5 mm. The other ten bones have the same corners and triangles.
- **Edge seen on the CT, head and neck as a whole:** rib 6 85%, rib 7 82%, rib 8 72%, rib 9 76%.
- **Tier C, joint edge only, still proposed:** the redrawn border scores 57% (rib 6, now with the edge to T6), 69% (rib 7), 7% (rib 8, few points) and 49% (rib 9). The frozen record still says 17% for rib 8: that is the earlier file's number. 7% is right for this one.
- **Left as it is:** a point about 1 mm wide on the neck of rib 6, toward T6, where the border does not show.
- **Checks:** as in section 23, all passed. T8 (section 24) was built next to the earlier file. It still clears the new one: 0.35 mm to rib 8, 0.41 mm to rib 9. T9 clears rib 9 by 0.12 mm.
- **Region:** 70,396 triangles, 351,128 bytes.

## 24. Her T8 in the Upper spine region, 2026-12-29 [measured]

Built on branch `preview-skeleton-finish`, not merged, against the corrected ribs (section 23). Frozen as `own-t8.8273992f3c.glb` (replaced on 2026-12-31 by `80281ee946`, section 33), 4,000 triangles. Record: `tools/own-model/provenance/own-t8.json`. Closes section 22.

- **Name:** it carries the eighth frozen rib and sits on T9.
- **Edge seen on the CT:** 87% of the whole bone, 91% outside the marked zones, against the 67% rule. Facing right rib 9 it scores 70%, was 42% with the old rib.
- **Tier C, both sides, proposed:** the side process and the areas where the eighth and ninth ribs meet the bone, 1,279 triangles. One part is under the rule: the surface facing right rib 8, 65%. As whole areas they score 74% left and 75% right. The left borders rest on seed points because the left ribs are not built. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 7, right rib 8 (0.35 mm), right rib 9 (0.41 mm) or T9 (0.57 mm). Sizes were not judged.
- **Kept:** a bony spur at the lower right front corner. It is in the scan. It is this donor, not the usual shape.
- **Region:** 8,000 triangles, 45,680 bytes, 2 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 to T7 and C1 to C7.

## 25. Her T7 in the Upper spine region, 2026-12-29 [measured]

Built the same way as T8 (section 24), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t7.13920bf4c6.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t7.json`.

- **Name:** it carries the seventh frozen rib and sits on T8.
- **Edge seen on the CT:** 86% of the whole bone, 91% outside the marked zones, against the 67% rule. Facing right rib 7 67%, facing right rib 8 66%.
- **Tier C, both sides, proposed:** the side process and the areas where the seventh and eighth ribs meet the bone, 1,356 triangles. Parts under the rule: facing rib 8 66%. As whole areas they score 73% left and 76% right. The left borders rest on seed points because the left ribs are not built. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 6, right rib 7 (0.24 mm), right rib 8 (0.33 mm) or T8 (0.59 mm). Sizes were not judged.
- **Note:** the right lower corner, where T7 meets rib 8, was marked by hand on the scan. The spur on T8 next to it is not on T7.
- **Region:** 12,000 triangles, 68,316 bytes, 3 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 to T6 and C1 to C7.

## 26. Her T6 in the Upper spine region, 2026-12-29 [measured]

Built the same way as T7 (section 25), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t6.968c740f2a.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t6.json`.

- **Name:** it carries the sixth frozen rib and sits on T7.
- **Edge seen on the CT:** 87% of the whole bone, 90% outside the marked zones, against the 67% rule. Facing right rib 6 65%, facing right rib 7 78%.
- **Tier C, both sides, proposed:** the side process and the areas where the sixth and seventh ribs meet the bone, 1,216 triangles. Parts under the rule: facing rib 6 65%. As whole areas they score 73% left and 78% right. The left borders rest on seed points because the left ribs are not built. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 5, right rib 6 (0.25 mm), right rib 7 (0.13 mm) or T7 (0.59 mm). Sizes were not judged.
- **Note:** a bony spur on the upper front edge is in the scan and is kept. It almost touches a spur of T5. The dark gap between them shows, and hand-placed points hold the two apart.
- **Region:** 16,000 triangles, 90,556 bytes, 4 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 to T5 and C1 to C7.

## 27. Rib 6, last correction, 2026-12-29 [measured]

Found while starting T5: rib 6 still held about 3 mm of the lower right corner of T5. Frozen again as `own-ribs-sternum.2102888386.glb` (replaced on 2026-12-31 by `c0c1826395`, section 33), which is the file in use. The three older files stay in the cache unchanged.

- **What moved:** only the top of the head of rib 6, up to 3.3 mm. The other 13 bones have the same corners and triangles as in section 23a.
- **Edge seen on the CT:** head and neck of rib 6 86%. Its redrawn border 57%, still Tier C, joint edge only, proposed. The other scores are those of section 23a.
- **Checks:** as in section 23, all passed. Rib 6 clears T6 by 0.25 mm, as before. T6, T7 and T8 did not have to change.

## 28. Her T5 in the Upper spine region, 2026-12-29 [measured]

Built the same way as T6 (section 26), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t5.3a2cbacd84.glb` (replaced on 2026-12-31 by `37c301d9bf`, section 33), 4,000 triangles. Record: `tools/own-model/provenance/own-t5.json`.

- **Name:** it carries the fifth frozen rib and sits on T6.
- **Edge seen on the CT:** 87% of the whole bone, 91% outside the marked zones, against the 67% rule. Facing right rib 5 76%, facing right rib 6 75%.
- **Tier C, both sides, proposed:** the side process and the areas where the fifth and sixth ribs meet the bone, 1,148 triangles. No part is under the rule. Marked for the same reason as on T8: the walls show less clearly there. As whole areas they score 71% left and 75% right. The left borders rest on seed points because the left ribs are not built. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 4, right rib 5 (0.12 mm), right rib 6 (0.43 mm) or T6 (0.60 mm). Sizes were not judged.
- **Note:** bony spurs on the upper and lower front edges are in the scan and are kept. Near the midline the upper one touches a spur of T4 and may be fused to it, so the split there was set with hand-placed points. The lower one stays clear of T6.
- **Region:** 20,000 triangles, 112,956 bytes, 5 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 to T4 and C1 to C7.

## 29. Her T4 in the Upper spine region, 2026-12-31 [measured]

Built the same way as T5 (section 28), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t4.1a2c01f55f.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t4.json`.

**Corrected the same day.** The first freeze (`9372e93e45`) left out 1 to 3 mm of the front wall of the right side process, on slices 1322 to 1331. The marker spread had given that wall to rib 4, and the frozen rib does not hold it, so neither bone did. The 67% score did not show it. Only the CT close-up did. Do not use the first freeze.

- **Name:** it carries the fourth frozen rib and sits on T5. Counting down from the skull, with seven neck vertebrae, gives the same number.
- **Edge seen on the CT:** 87% of the whole bone, 92% outside the marked zones, against the 67% rule. Facing right rib 4 73%, facing right rib 5 54%.
- **Tier C, both sides, proposed:** the side process and the areas where the fourth and fifth ribs meet the bone, 1,035 triangles. Parts under the rule: facing rib 5 54%, pedicle side wall left 63%, split through the front bridge, top 11%. As whole areas they score 76% left and 79% right. The left borders rest on seed points because the left ribs are not built. **Top front edge**, 144 mm2: the split through the solid bone bridge, seen at 18%, so it is drawn, not traced. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 3, right rib 4 (0.13 mm), right rib 5 (0.13 mm) or T5 (0.47 mm). T3 was checked again against this file: 0.45 mm, no overlap. Sizes were not judged.
- **Note:** solid bone about 15 mm wide joins the front edges of T3 and T4. The disc gap behind it is clear, and the split follows the plane of that disc. The lower right corner has a wall fainter than 250 HU and rests on a line set by hand inside the bone.
- **Region:** 24,000 triangles, 135,224 bytes, 6 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 to T3 and C1 to C7.

## 30. Her T3 in the Upper spine region, 2026-12-31 [measured]

Built the same way as T4 (section 29), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t3.1a42174839.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-t3.json`.

- **Name:** it carries the third frozen rib and sits on T4. Counting down from the skull, with seven neck vertebrae, gives the same number.
- **Edge seen on the CT:** 87% of the whole bone, 90% outside the marked zones, against the 67% rule. Facing right rib 3 85%, facing right rib 4 71%.
- **Tier C, both sides, proposed:** the side process and the areas where the third and fourth ribs meet the bone, 1,219 triangles. Parts under the rule: pedicle side wall left 64%, split through the front bridge, bottom 7%. As whole areas they score 75% left and 83% right. The left borders rest on seed points because the left ribs are not built. **Bottom front edge**, 127 mm2: the split through the solid bone bridge, seen at 21%, so it is drawn, not traced. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 2, right rib 3 (0.50 mm), right rib 4 (0.63 mm) or T4 (0.45 mm). Sizes were not judged.
- **Note:** solid bone about 15 mm wide joins the front edges of T3 and T4, split as on T4. The front spurs of T2 and T3 nearly touch, and a dark gap between them shows. A small notch under the left lower joint surface is where a lip of T4 pushes in. The lower left corner has a wall fainter than 250 HU and rests on a line set by hand inside the bone.
- **Region:** 28,000 triangles, 157,840 bytes, 7 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 to T2 and C1 to C7.

## 31. Her T2 in the Upper spine region, 2026-12-31 [measured]

Built the same way as T3 (section 30), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t2.c9ef0506be.glb` (replaced on 2026-12-31 by `9cffe31c40`, section 33), 4,000 triangles. Record: `tools/own-model/provenance/own-t2.json`.

- **Name:** it carries the second frozen rib and sits on T3. Counting down from the skull, with seven neck vertebrae, gives the same number.
- **Edge seen on the CT:** 89% of the whole bone, 92% outside the marked zones, against the 67% rule. Facing right rib 2 75%, facing right rib 3 47%.
- **Tier C, both sides, proposed:** the side process and the areas where the second and third ribs meet the bone, 1,240 triangles. Parts under the rule: facing rib 3 47%. As whole areas they score 83% left and 80% right. The left borders rest on seed points because the left ribs are not built. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 1, right rib 2 (0.40 mm), right rib 3 (0.11 mm) or T3 (0.41 mm). Sizes were not judged.
- **Note:** the front spurs of T2 and T3 nearly touch, and a dark gap between them shows. The front wall of the right side process was given to T2 with hand-placed points, because the marker spread had put it with rib 2. The frozen rib 2 still holds a crumb of that wall, slices 1280 to 1285, so the tip of the process has a small dent there that is not real.
- **Region:** 32,000 triangles, 180,728 bytes, 8 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: T1 and C1 to C7.

## 32. Her T1 in the Upper spine region, 2026-12-31 [measured]

Built the same way as T2 (section 31), on branch `preview-skeleton-finish`, not merged. Frozen as `own-t1.e139f96c47.glb` (replaced on 2026-12-31 by `da25dda3f2`, section 33), 4,000 triangles. Record: `tools/own-model/provenance/own-t1.json`.

- **Name:** it carries the first frozen rib and sits on T2. Counting down from the skull, with seven neck vertebrae, gives the same number.
- **Edge seen on the CT:** 88% of the whole bone, 90% outside the marked zones, against the 67% rule. Facing right rib 1 79%, facing right rib 2 99%.
- **Tier C, both sides, proposed:** the side process and the areas where the first and second ribs meet the bone, 1,126 triangles. No part is under the rule. Marked for the same reason as on T8: the walls show less clearly there. As whole areas they score 82% left and 88% right. The left borders rest on seed points because the left ribs are not built. Waits for Mathew.
- **Checks on the frozen file:** closed, one piece, one canal, no self crossing. No overlap with right rib 1 (0.20 mm), right rib 2 (1.19 mm) or T2 (0.57 mm). Sizes were not judged.
- **Note:** the marrow of the right side process, the walls against the left first rib and the right front corner rest on hand-placed points. The frozen right rib 1 holds a sliver of T1's body wall, slices 1278 to 1281, so the joint area there has a dent up to about 3 mm deep that is not real.
- **Region:** 36,000 triangles, 203,488 bytes, 9 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: C1 to C7.

## 33. T5, T8, ribs 1 and 2, T1 and T2 corrected, 2026-12-31 [measured]

Asked for by Mathew. Built on branch `preview-skeleton-finish`, not merged. The replaced files are kept: T1, T2, T5 and T8 in the cache's `superseded/`, the ribs beside the new one in `frozen/`.

- **T5, `37c301d9bf`, and T8, `80281ee946`:** the front wall of the right side process is back (T5 slices 1344 to 1353, T8 1414 to 1419). It was the fault found on T4 (section 29).
- **Ribs, `c0c1826395`:** rib 1 held a sliver of the side wall of T1, rib 2 a crumb of the right side process of T2. Both are out. Away from slices 1277 to 1286 the two ribs moved by less than 0.5 mm. The other 12 bones have the same corners and triangles.
- **T1, `da25dda3f2`, and T2, `9cffe31c40`:** rebuilt against those ribs. The two dents that were not real are gone.

| Edge seen on the CT, 67% rule | Before | Now |
|---|---|---|
| T5 right side process | 69% | 79% |
| T5 facing right rib 5 | 76% | 81% |
| T8 facing right rib 8 | 65%, under | 67.5% |
| T8 facing right rib 9 | 70% | 68% |
| T1 facing right rib 1 | 79% | 86% |
| T2 facing right rib 2 | 75% | 88% |
| T2 facing right rib 3 | 47%, under | 52%, under |

- **Whole bones:** T1 88%, T2 90%, T5 87%, T8 87%. Outside the marked zones 90%, 92%, 91% and 91%.
- **Overlaps:** all 12 of her chest vertebrae checked against each other and against the right ribs: none. The smallest gap is 0.11 mm (T2 to rib 3, T10 to rib 10).
- **Tier C, proposed, waits for Mathew:** the joint edge of rib 1 to T1, a patch a few mm wide. The scan shows 15% of the border redrawn there. The head and neck as a whole score 88%. Rib 2 needs none: 92% of its redrawn border shows.
- **Tier C zones of T1, T2, T5 and T8:** the same areas as accepted before, on new files. Their frozen records say not yet confirmed.
- **Left as it is:** the front lip of the right side process of T2, slices 1279 to 1282, is fainter than the bone threshold, so about 2 mm of it is missing. The frozen rib 8 still holds a crumb of the tip of T8, slices 1419 to 1422.
- **Regions:** Upper spine 36,000 triangles, 203,532 bytes. Ribs and sternum 70,398 triangles, 351,172 bytes. Not timed on a phone.
- **The whole skeleton did not change.**

## 34. Neck region, her C7, 2026-12-31 [measured]

Asked for by Mathew: a Neck region with C7 to C1, built one by one from the bottom, one commit each, under the rules used for T1 to T12. Built on branch `preview-skeleton-finish`, not merged. New region `own-neck`, in Head and neck, behind the same phone gate, Explore only, not in a game, not expert-reviewed. C7 is frozen as `own-c7.f3bd490273.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c7.json`.

- **Name:** it sits on the frozen T1, which carries the first rib. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 83% of the whole bone, 94% outside the marked zones, against the 67% rule. The surface facing T1 85%.
- **Tier C, both sides, proposed:** the side process with its artery hole, 928 triangles. These are under the rule: left 30%, right 37%. Their walls are only 80 to 150 HU in the scan, so they were found at 75 HU inside hand-set boxes, and the marrow was closed by hand-set balls. The outline can be off by about 1 mm. Waits for Mathew.
- **Artery holes:** both are open in the mesh, as in the scan. So the mesh has three openings, not one, and the check asks for exactly that.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with T1 (0.51 mm) or right rib 1 (3.19 mm). Sizes were not judged.
- **The whole skeleton did not change.**

## 35. Her C6 in the Neck region, 2026-12-31 [measured]

Built the same way as C7 (section 34), on branch `preview-skeleton-finish`, not merged. Frozen as `own-c6.b62680c439.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c6.json`.

- **Name:** it is number 2 above the frozen T1, which carries the first rib, and it sits on C7. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 90% of the whole bone, 96% outside the marked zones, against the 67% rule. Facing C7 90%.
- **Tier C, proposed:** both side processes, with the artery hole in each: their thin walls hardly show in the scan. 930 triangles. Seen: left 63%, right 59%. Under the rule: left 63%, right 59%. Waits for Mathew.
- **Openings:** the canal and one closed artery hole in each side process, both dark in the scan.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with C7 (0.35 mm). Sizes were not judged.
- **Note:** the front bar of the right side process is fainter than the rest on slices 1245 and 1246, and was closed at 80 HU inside a hand-set box.
- **Region:** 8,000 triangles, 44,968 bytes, 2 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: C1 to C5.

## 36. Her C5 in the Neck region, 2026-12-31 [measured]

Built the same way as C6 (section 35), on branch `preview-skeleton-finish`, not merged. Frozen as `own-c5.458a783f7f.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c5.json`.

- **Name:** it is number 3 above the frozen T1, which carries the first rib, and it sits on C6. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 90% of the whole bone, 93% outside the marked zones, against the 67% rule. Facing C6 89%.
- **Tier C, proposed:** both side processes, with the artery hole in each: their thin walls show less clearly in the scan than the rest. 938 triangles. Seen: left 86%, right 74%. No part is under the rule. Waits for Mathew.
- **Openings:** the canal and one closed artery hole in each side process, both dark in the scan.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with C7 (9.77 mm), C6 (0.5 mm). Sizes were not judged.
- **Note:** the line of the right joint with C4 was marked on both sides by hand, because the first marker spread gave a wedge of C5 to C4. A bony spur behind the left lower joint surface is in the scan and is kept.
- **Region:** 12,000 triangles, 66,992 bytes, 3 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: C1 to C4.

## 37. Her C4 in the Neck region, 2026-12-31 [measured]

Built the same way as C5 (section 36), on branch `preview-skeleton-finish`, not merged. Frozen as `own-c4.505e87ccdb.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c4.json`.

- **Name:** it is number 4 above the frozen T1, which carries the first rib, and it sits on C5. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 86% of the whole bone, 88% outside the marked zones, against the 67% rule. Facing C5 80%.
- **Tier C, proposed:** both side processes, with the artery hole in each: their thin walls show less clearly in the scan than the rest. Also the back third of the right upper joint surface: the gap to C3 is so narrow there that its edge follows a line read by eye. 1,023 triangles. Seen: left 89%, right 84%, right joint 50%. Under the rule: right joint 50%. Waits for Mathew.
- **Openings:** the canal and one closed artery hole in each side process, both dark in the scan.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with C5 (0.52 mm). Sizes were not judged.
- **Note:** a first file from the same day, `own-c4.1b378e41ba.glb`, was replaced before C3 was built. Its right upper joint surface was up to about 2 mm off at the back. A brighter view of the scan shows the joint line there.
- **Region:** 16,000 triangles, 89,388 bytes, 4 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: C1 to C3.

## 38. Her C3 in the Neck region, 2026-12-31 [measured]

Built the same way as C4 (section 37), on branch `preview-skeleton-finish`, not merged. Frozen as `own-c3.bca414aa35.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c3.json`.

- **Name:** it is number 5 above the frozen T1, which carries the first rib, and it sits on C4. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 85% of the whole bone, 90% outside the marked zones, against the 67% rule. Facing C4 63%.
- **Tier C, proposed:** both side processes, with the artery hole in each: their thin walls show less clearly in the scan than the rest. Also the left upper joint surface and the back of the right lower joint surface: the gaps to C2 and C4 are so narrow there that the edges follow lines read by eye. 1,456 triangles. Seen: left 89%, right 84%, left upper joint 48%, right lower joint 58%. Under the rule: left upper joint 48%, right lower joint 58%, facing her-c4 (3 mm) 63%. Waits for Mathew.
- **Openings:** the canal and one closed artery hole in each side process, both dark in the scan.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with C5 (9.15 mm), C4 (0.26 mm). Sizes were not judged.
- **Note:** a bony rim of C3 hooks round the outside of the left joint with C2. It is in the scan and is kept.
- **Region:** 20,000 triangles, 112,292 bytes, 5 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: C1 to C2.

## 39. Her C2 in the Neck region, 2026-12-31 [measured]

Built the same way as C3 (section 38), on branch `preview-skeleton-finish`, not merged. Frozen as `own-c2.c3e88019c5.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c2.json`.

- **Name:** it is number 6 above the frozen T1, which carries the first rib, and it sits on C3. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 91% of the whole bone, 96% outside the marked zones, against the 67% rule. Facing occipital 65%, Facing C3 69%.
- **Tier C, proposed:** both side processes, with the artery hole in each: marked as in the rest of the neck, though here they show well. Also the left lower joint surface, and the front and tip of the dens: the gaps to C3, C1 and the skull base are so narrow there that the edges follow lines read by eye. 1,076 triangles. Seen: left 94%, right 98%, left lower joint 49%, front and tip of the dens 34%. Under the rule: left lower joint 49%, front and tip of the dens 34%, dens 66%, facing occipital (3 mm) 65%. Waits for Mathew.
- **Openings:** the canal and one closed artery hole in each side process, both dark in the scan.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with occipital (0.75 mm), C4 (8.67 mm), C3 (0.18 mm). Sizes were not judged.
- **Note:** the tip of the dens carries a thin bony spur that nearly reaches the skull base in the scan. Its last millimetres are cut off. A loose fleck of calcium in front of the dens was left out.
- **Region:** 24,000 triangles, 135,236 bytes, 6 bones. Not timed on a phone.
- **The whole skeleton did not change.** Still missing: C1.

## 40. Her C1 in the Neck region, 2026-12-31 [measured]

Built the same way as C2 (section 39), on branch `preview-skeleton-finish`, not merged. Frozen as `own-c1.fd3cdb0138.glb`, 4,000 triangles. Record: `tools/own-model/provenance/own-c1.json`.

- **Name:** it is number 7 above the frozen T1, which carries the first rib, and it sits on C2. Counting down from the skull gives the same number.
- **Edge seen on the CT:** 90% of the whole bone, 97% outside the marked zones, against the 67% rule. Facing occipital 56%, Facing C2 78%.
- **Tier C, proposed:** both upper joint surfaces, facing the skull base, and the back of the front arch, facing the dens: the gaps there are so narrow that the edges show less clearly in the scan than the rest. 713 triangles. Seen: left upper joint 51%, right upper joint 58%, back of the front arch 51%. Under the rule: left upper joint 51%, right upper joint 58%, back of the front arch 51%, facing occipital (3 mm) 56%. Waits for Mathew.
- **Openings:** the canal and one closed artery hole in each side process, both dark in the scan.
- **Checks on the frozen file:** closed, one piece, no self crossing. No overlap with occipital (0.42 mm), C2 (0.44 mm). Sizes were not judged.
- **Note:** it has no body, as expected of C1. The frozen skull base lines up with the scan at both joints. A loose fleck of calcium under the front arch was left out.
- **Region:** 28,000 triangles, 157,496 bytes, 7 bones. Not timed on a phone.
- **The whole skeleton did not change.** The neck is complete, C1 to C7.

## 41. Whole skeleton with her own spine, 2026-12-31 [measured]

Asked for by Mathew. Built on branch `preview-skeleton-finish`, not merged. File: `light-body.2ee139c3a3.glb`, 198,824 bytes, 39 draw calls, in the cache's `assembly/next/`. Numbers: `tools/own-model/light-body-next.json`, checked by `tests/lightBody.test.ts` and `tests/lightBodyNext.test.ts`.

- **New in it:** her C1 to C7 and T1 to T12, beside V1 to V6, and the corrected ribs (`own-ribs-sternum.c0c1826395.glb`). Nothing of the male spine.
- **Triangles:** 39,746 of 40,000. The spine has 8,794 of them.
- **Fit in full detail:** 144 bones, 9,203 pairs, no overlap. The mirrored left ribs also clear her vertebrae. The closest is left rib 11 to T11, 1.18 mm.
- **Overlaps in the light body:** none after 14 rounds, apart from 17 skull seams inside one part.
- **Three parts:** Neck, Upper spine and Lower spine, each opening its own region. Explore only, never in a game. Tier C zones are paler pieces, never smaller than the frozen ones.

### How it fits under 40,000
- The simplifier used for V1 to V6 may move corners, and loses about half as much at the same count. It is now used wherever it leaves a bone whole. Some skull plates keep the old one.
- Triangles go where one more saves the most loss. Three rules on top: no bone may lose more than in the body the phone passed, a vertebra keeps its canal and artery holes, and the skull keeps its count.
- Bones that touch after simplifying step back 0.1 mm at a time into themselves until nothing crosses.

### Loss, last phone-tested body to this one, mm

Lower spine compares V1 to V6 only. Its triangles include T10 to T12.

| Region | Mean | 95% within | Worst point | Triangles, one side |
|---|---|---|---|---|
| ankle | 0.56 to 0.34 | 1.44 to 0.86 | 3.6 to 1.73 | 190 |
| hindfoot | 0.48 to 0.38 | 1.3 to 0.98 | 3.04 to 2.2 | 596 |
| forefoot | 0.45 to 0.33 | 1.25 to 0.91 | 2.45 to 2.3 | 1170 |
| leg | 0.53 to 0.24 | 1.45 to 0.66 | 3.25 to 1.77 | 978 |
| patella | 0.36 to 0.29 | 1.0 to 0.71 | 1.94 to 1.54 | 104 |
| thigh-knee | 0.63 to 0.25 | 1.72 to 0.66 | 4.29 to 1.71 | 1140 |
| pelvis-hip | 0.55 to 0.31 | 1.61 to 0.81 | 4.45 to 3.21 | 3624 |
| shoulder-arm | 0.46 to 0.28 | 1.28 to 0.74 | 3.09 to 3.34 | 1478 |
| elbow-forearm | 0.42 to 0.3 | 1.17 to 0.84 | 2.41 to 1.87 | 532 |
| wrist-hand | 0.29 to 0.28 | 0.77 to 0.75 | 1.58 to 1.82 | 1630 |
| ribs-sternum | 0.56 to 0.36 | 1.55 to 0.97 | 3.77 to 2.74 | 2720 |
| rib-cartilage | 0.56 to 0.41 | 1.53 to 1.09 | 3.62 to 4.47 | 1644 |
| skull | 0.73 to 0.59 | 2.16 to 1.93 | 7.57 to 8.52 | 5060 |
| neck | none to 0.41 | none to 1.14 | none to 3.31 | 1906 |
| upper-spine | none to 0.41 | none to 1.07 | none to 2.92 | 2196 |
| lumbar | 0.34 to 0.32 | 0.89 to 0.82 | 3.64 to 1.89 | 4692 |

- **Mean and 95%: no region is worse.** The single worst point is worse in the hand, the shoulder and arm, the rib cartilage and the skull.
- **Small flaws:** C2 has one pinched edge and C5 one small fold. The other flawed bones are skull plates. No holes. Fine to look at, never for measuring.

### Released and next
- **Released 2027-01-01:** this file. The phone pass is recorded (`phone-frame-rate-test.md` section 12), so `phoneGate` is open.
- **Before it:** `light-body.2991f5296d.glb`, passed on 2026-12-26. It stays in the app's files as `own-body`, no longer shown.
- **Still open:** nobody with anatomy training has looked at any of it.
