# Full skeleton view in 3D Identifier: spec (2026-12-24)

Spec only. Nothing is shipped or changed in the app.
**Update 2026-12-25:** the matrix is confirmed and the whole skeleton is assembled and checked outside the app (section 13). It cannot ship yet: the blockers are listed there.
**Update 2026-12-24:** the open decisions are settled by Mathew (section 12 and DECISIONS.md).
Goal: show all our own bones together in 3D Identifier, and open each region in detail from there.
Builds on `own-3d-model.md`, `anatomy-3d.md`, `anatomy-3d-accuracy.md` section 6 and `on-body-camera-free.md`. Conflicts are in section 12.

**Marks:** **[measured]** on the frozen files or code for this spec. **[trial]** a throwaway build, not kept. **[target]** to be measured on a phone. Everything else is design.

## 1. In short

1. **One frame fix covers nine of the eleven frozen files.** Arm and hand are not the only ones carrying the stored move: pelvis, thigh, leg and foot carry the same one. Undo it on all of them together, or the arm fits the ribs and the pelvis does not.
2. **Two levels of detail.** A light body (35,000 triangles, 18 tap targets) and one detailed file per region, loaded on tap. Never all detail at once: that is about 380,000 triangles before the skull, whose master adds 120,970.
3. **The male spine does not fit the female body.** It is shown as a labelled ghost in her trunk, never as a joined part.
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

- Mirror at draw time from the same files, so nothing extra downloads. Label it "Left side is mirrored from the right".
- **Legs:** a plane fitted to the two real hip bones works. The mirrored femur sits 1.0 mm from the left hip bone, against 1.2 mm on the right [measured].
- **Arm and ribs need their own plane.** The hip plane moves the body of the sternum by 21 mm sideways and 18 mm back [measured]. Fit one to the sternum, then check the ribs and clavicle for overlap.
- The left hip bone is never replaced by a mirrored one.
- Mirrored bones can be tapped in Explore and are hidden in games.

## 4. Donors and labels

### The male spine: labelled exception

**It cannot simply be slotted in.** His chest section is longer than hers. With the best up-and-down shift, his vertebrae sit from 21 mm too high (T1) to 14 mm too low (T8) against her rib heads [measured, rib heads picked by script, so treat as roughly right].
**His transform, separate from hers:** a shift only, no turn, no scaling: x -5.0, y -425.1, z -22.3 mm, that is `[1,0,0,0, 0,1,0,0, 0,0,1,0, -0.0050,-0.4251,-0.0223,1]`. Sideways and depth are fitted to the same rib heads.
**He passes through her bones in 24 places** [measured]: up to 8.1 mm deep at L5 to sacrum and T8 to rib 9, 5.3 mm at C1 to occipital, 4.1 mm at C1 to mandible, 3.8 mm at C4 to hyoid. An earlier trial gave 22 mm at L5 by another measure.
She also has six lumbar vertebrae, and he has five.

- **Body view:** see-through and in its own tint, placed by that best shift, behind a switch: **Spine (different donor)**, on by default.
- **No scaling or bending to make it fit.**
- **Always visible while it is on:** "Spine is from a different person: a man, 38. It does not fit this body exactly."
- **Tap:** opens the Spine region, where it is solid and correct on its own.
- **Never taught or asked in the body view:** rib-to-vertebra joints, L5 to sacrum, C1 to skull, or the number of lumbar vertebrae.
- With the switch off, the trunk shows a gap and says "Her own spine is not built".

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
- **Stay on screen in games.** This differs from unreviewed nerves, which are hidden. Hiding T5, T6 or rib 11 would make learners miscount every level below.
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
| `body.json` and one light file per region | When Skeleton opens, in parallel. Each draws as it arrives | 300 KB for all |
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

| Part | Light triangles |
|---|---|
| Foot 3,500, leg 1,500 | 5,000 |
| Thigh | 1,200 |
| Pelvis | 4,000 |
| Shoulder and arm | 3,500 |
| Forearm | 1,500 |
| Hand | 3,500 |
| Ribs and sternum | 5,500 |
| Spine | 6,800 |
| Skull | 4,000 |
| **Stored** | **35,000** |
| **Drawn with the left side mirrored** | **about 54,500, limit 60,000** |

- **Is it realistic?** Cutting all 107 bones to a tenth gave 38,926 triangles and 339 KB as separate meshes, without the skull [trial]. The budget needs a little more reduction, and grouping removes most of the per-mesh overhead. Nobody has looked at the result, so check hand and ribs by eye first.
- **Draw calls:** 18, or 29 with the left side. The limit is 100.
- Light files are for the body view only, and never for a question about a bone's shape.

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
| Zoom limits | `maxDistance` is 1.4 m, too close for a 1.6 m body. Set limits per view |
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
7. **Body height.** Section 8 says a 1.6 m body. The assembled one is 1.70 m from crown to pointed toes. Set the camera limits for 1.70 m.

### Not checked
- Nothing was viewed on a phone. The whole body was drawn on a computer only.
- The spine fit is approximate.
- iPhone risks come from the current code and general WebGL behavior, not from tests or sources opened for this spec.
- Light files were measured for size only.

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

1. **Three floating blocks** with the spine off: skull, chest with arm, pelvis with leg. The ghost is all that ties them together, and it does not fit.
2. **The ghost cuts through her bones** at the skull base, jaw, hyoid, ribs and sacrum. It shows at the skull base and sacrum even when see-through.
3. **One-sided:** no left arm, leg or ribs. Only the pelvis and skull are whole.
4. **Sternum floats:** no rib cartilage, so ribs 1 to 7 end in air.
5. **No patella,** so the knee looks empty from the front.
6. **Elbow gap** is visible from the front.
7. **Pose:** jaw open, no upper teeth, forearm bent with the hand in front of the hip, toes pointing down.

Tier C is unchanged. A clean fit says where a bone sits, not that its doubtful parts are right.

### Blockers before a full-skeleton view can ship

| Blocker | Status |
|---|---|
| **Frame rate test** on one real iPhone and one mid-range Android | **Not run.** No phone has been tested, not even for the live ankle |
| **40,000 triangles on opening** | The full-detail body is 500,358, over 12 times the limit. Only the light body (section 8, 35,000 stored) can open. Still over 40,000 on their own: ankle with foot and leg 66,598, pelvis 52,998, ribs 56,400, hand 70,394, spine 76,000, skull 120,970 |
| **Light body** | Not built. Only a throwaway trial exists, without the skull |
| **With the left side mirrored** | About 54,500 drawn, over 40,000. The 60,000 body limit in section 8 also needs the phone test |
| **Skull app copy** of 80,000 | Not made. Waits for the frame rate test |
| **Ghost against her skull** | New. The 2026-12-24 decision came before the skull was frozen. Mathew to choose: keep all 24 vertebrae, or hide the ones that cut into the skull |
| **Phases 1 and 2** | Not started. No own region is in the app |
| **Left side** | The arm and ribs still need their own mirror plane |
| **Expert review** | None. Every bone stays "Not expert-reviewed" |
