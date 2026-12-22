# 3D anatomy, whole body: accuracy, sources and rollout (2026-12-21)

Research only. No app code, model or dependency was added. Extends `specs/anatomy-3d.md` from the
ankle pilot (branch `anatomy-ankle-pilot`) to the whole body. Where the two differ, see section 9.

**How each claim is backed**
- **[file]** measured in the archived model files this session.
- **[page]** read on the source's own page or paper.
- **[search]** taken from a search summary. The paper was not opened. Open it before quoting it in the app.
- **[design]** our judgement, not evidence.

## 1. Recommendation, ranked

1. **Keep Open3DModel as the one base for every region, and validate it harder.** It is the only
   source found that is openly licensed, covers bones, ligaments, nerves and arteries in the limbs, and was
   checked structure by structure by anatomists. Its two limb files share one coordinate system and
   together hold the whole skeleton except the skull.
2. **Fill named gaps only, from Z-Anatomy** (copy archived before its 2027 license change), one structure at a time, each reviewed.
   Same ancestry and same license. This is a patch, not a second base.
3. **Use the Visible Human bones as an outside check, not as app content.** Real CT, CC BY 4.0,
   different person. It can show that a bone is oddly shaped.
4. **Do not switch to BodyParts3D.** Its license is looser, but its parts list has no limb nerves and few limb ligaments.
5. **Do not build a mixed-source body.** Section 3 lists what breaks.

**The main tradeoff.** Open3DModel is an expert-corrected teaching model, not a scan. We can say
"reviewed teaching model of one adult". We cannot say "from a real CT" or "anatomically exact".
If Mathew wants scan-true shapes, bones can come from the Visible Human, but the nerves,
arteries and most ligaments would then have to be drawn onto it from scratch.

**Rollout:** leg and ankle, wrist and hand, hip, shoulder, knee, elbow and forearm, foot, arm, thigh,
then pelvis and spine (section 8).

## 2. What each model is made from

| Source | Geometry comes from | Accuracy evidence | License |
|---|---|---|---|
| **BodyParts3D** | MRI of one man at 2 mm voxels ("TARO"). Missing detail was then added and blurred edges redrawn in 3D software from textbooks, atlases and medical illustrators' models [page: Wikipedia] | None published that we found | CC BY 4.0 since 2025-02-27 [page] |
| **Z-Anatomy** | BodyParts3D, simplified, with structures added and vessels and nerves turned into curves [page: Open3D] | None found | CC BY-SA 4.0; CC BY-NC-SA 4.0 for material shared from 2027 [page] |
| **Open3DModel** | Z-Anatomy, remeshed. About 70% of shapes changed. **All limb vessels and nerves newly modelled.** Bones largely keep the Z-Anatomy outlines [page] | Each structure reviewed by 1 to 3 anatomists against Moore, Gray, Netter, Prometheus, papers and dissection specimens [page]. No error rate published. Its download page says correctness is not guaranteed | CC BY-SA 4.0. Several textures are non-commercial, so strip all of them |
| **Visible Human, Denver** | Cryosection photographs of two donors, outlined by hand | Checked by an author panel; left and right volumes compared; authors say inaccuracies may remain [page] | CC BY 4.0 |
| **Visible Human, BoneHub** | CT of the same donors, model-assisted outlines checked by people | No agreement figures between annotators [page] | CC BY 4.0 |
| **Human Reference Atlas** | Visible Human | Limb coverage not confirmed | CC BY 4.0 [search] |
| **BoneHub VSD feet and lower limbs** | CT, 30 feet in the foot set | Not assessed | CC BY-NC-SA 4.0. Rules out a paywall [search] |

**What this means**
- The scan behind the whole Open3DModel family has 2 mm voxels. Carpals, tarsal joints, facets
  and thin ligaments cannot come from it in fine detail. That detail is expert modelling.
- **Nerve and artery paths are drawn, not scanned, in every source that has them.** They need the hardest review.
- The volunteer was 22. The team left faint growth lines on purpose, for example below the humeral
  head and in the acetabulum. A learner could take one for a fracture, so label them.
- The aim was "canonical" adult anatomy, so one common pattern is shown and variants are not.

**License and a future paywall** (not legal advice)
- CC BY-SA allows commercial use. Edited model files must stay CC BY-SA, so anyone who gets one may share it.
- The license bars technical locks that stop people using those rights. Creative Commons' own notes
  raise this for the iOS App Store [search]. Get advice before selling a store app or encrypting packs.
  A paid tier should charge for something other than the model.
- Z-Anatomy says an app that reads its model must share the app's code. Our code is MIT and public.
  Settle this before ever closing the code.
- Any non-commercial source (VSD sets, Z-Anatomy after 2026) closes the paid route. Keep them out.
- CLAUDE.md rule 3 currently says no paywall. This section covers the question only.

## 3. Whole-body coverage

"Yes" means a mesh with that name exists. It does not mean its shape or path has been checked.
BodyParts3D is read from its parts lists, Z-Anatomy from object names in its Blender file.

| Region | Open3DModel [file] | Gaps in Open3DModel | Z-Anatomy | BodyParts3D | Visible Human |
|---|---|---|---|---|---|
| Shoulder | Bones, labrum, capsule, glenohumeral, AC, SC and coracoclavicular ligaments, plexus, axillary artery, both humeral circumflex arteries | Axillary nerve is one mesh named for its skin branch. No supraclavicular nerves | Main axillary nerve by name | Bones, arteries | Bones |
| Arm, elbow | Humerus, radial, median, ulnar and musculocutaneous nerves, brachial artery, both collaterals, annular ligament | **No anterior interosseous nerve** by name | Has it | Bones, arteries | **Elbow incomplete in the CT** |
| Forearm | Radius, ulna, membrane, oblique cord, posterior interosseous nerve, interosseous arteries | Anterior interosseous nerve | Has it | Bones, membrane, arteries | Bones, cut short at the elbow |
| Wrist, hand | All carpals, each phalanx, carpal ligaments, TFC disc, nerves to the digits, palmar arches | No named scaphoid branches of the radial artery | Not checked | Bones, main arteries | Bones; each finger's phalanges are fused into one |
| Hip | Femur, hip bone, labrum, capsule, all 3 capsular ligaments, both femoral circumflex arteries, "Femoral neck vessels" | Neck vessels are one unnamed bundle | Circumflex arteries, ischiofemoral ligament | Bones, lateral circumflex; no medial circumflex | Bones, cartilage |
| Thigh | Femoral and deep femoral arteries, perforators, sciatic nerve, septa | No nutrient artery | No nutrient artery by name | Bones, arteries | Bones, muscles |
| Knee | Menisci, cruciates, both collaterals, popliteal and genicular arteries, tibial and common fibular nerves | None found for Schatzker teaching | Collaterals in parts | Bones; no knee ligaments by name | Bones, cartilage, 4 ligaments a side |
| Leg, ankle | Everything in the pilot, muscles, 3 septa, crural fascia | No separate interosseous tibiofibular ligament | "Interosseous ligament", region not checked | Bones, membrane, arteries | Bones, muscles |
| Foot | Every bone, tarsometatarsal ligaments, plantar nerves and arteries | **Lisfranc ligament is not separate.** It would sit in a grouped cuneometatarsal mesh | Also grouped | Bones | BoneHub: toes fused. Denver: metatarsals and toes in one piece |
| Pelvis | Hip bones, sacrum, sacroiliac, sacrospinous and sacrotuberous ligaments, sacral plexus | **No iliac or gluteal arteries**, which are the bleeding lesson | Has them | Bones, internal iliac arteries | Bones |
| Spine | C1 to L5, sacrum, coccyx, discs, facet cartilage, limb nerve roots | **No ligamenta flava or longitudinal ligaments** in these files | Has them | Vertebrae, discs | Vertebrae |
| Skull | Not in the limb files. A separate skull file exists | Not downloaded | Yes | Yes | Cranium in one piece |

**Missing everywhere:** a growth plate. No openly licensed 3D one was found, so keep the original 2D
drawing. Tuberosities, trochanters and malleoli are not separate meshes, so they stay as landmarks.

**Compartments** are not solid objects in Open3DModel. Color the muscles by group and show the septa.
Leg first, then forearm. Z-Anatomy has compartment names that can seed the grouping.

**Can one source cover it all?** Yes for all 19 fracture conditions, with small patches. Pelvis and spine need more.

**What breaks when regions come from different sources**
- **Scale and pose.** The TARO volunteer was 173 cm and 65 kg [search], the Visible Human Male 180 cm and
  90 kg. Joints would not meet at region borders.
- **Fit.** A nerve drawn for one femur can pass through another.
- **Names.** The sources use different naming schemes. Open3DModel also has typos: "Ishciofemoral",
  "Medial collatertal", "Steroclavicular". Map every mesh to our own stable id.
- **License.** Mixing CC BY into a CC BY-SA model is allowed and the result is CC BY-SA. Non-commercial material cannot be mixed in.
- **Trust.** The anatomist review covers Open3DModel only.

**Checked fit between the two limb files [file].** The sacrum, L1 and L5 have identical bounds in both,
so the files line up with no adjustment. Both hold the right limb only. Mirror for the left.

## 4. First accuracy screen, whole body [file]

A script tested every limb nerve and artery for points inside bone. This finds
impossible anatomy. It cannot prove that a path is right.

- **179 nerve and artery meshes tested, 6 flagged** (more than 2% of points inside bone and more than 1 mm deep):

| Structure | Bone entered | Deepest | Points inside |
|---|---|---|---|
| Lower subscapular nerve | 5th rib | 2.6 mm | 6% |
| Lateral plantar nerve, deep branch | 2nd metatarsal | 2.4 mm | 2% |
| Nerve to quadratus femoris | Hip bone | 2.0 mm | 4% |
| Axillary artery | Clavicle | 2.0 mm | 3% |
| Lateral thoracic artery | 6th and 7th ribs | 1.6 mm | 3% |
| Radial nerve | Humerus | 1.3 mm | 5% |

  The axillary artery and radial nerve matter most, because clavicle and humeral shaft cases teach them.
- **Radial nerve course needs a reviewer.** In the model it stays within 3 mm of the humerus from about 56 to 203 mm above
  the bone's lowest point. Cadaver studies put its exit from the spiral groove about 11 cm above the lateral
  epicondyle, range 6 to 16 cm [search]. The landmarks differ, so this is a flag, not a verdict.
- **Superficial fibular nerve needs a reviewer.** The main mesh ends 60 mm above the fibular tip. Cadaver means for
  where it pierces the fascia are about 10 to 11 cm above the lateral malleolus, range about 4.6 to 16 cm [search]. Measure
  where it crosses the crural fascia mesh.
- **Pilot landmark dots.** All four sit 0 to 2.5 mm from the bone surface, so none floats. That does not make them right:
  the lateral malleolus dot is about 15 mm from the fibula's lowest point. Define each landmark before placing it (section 5).

## 5. Proving it is accurate enough to teach from

"Accurate" cannot be one claim for the whole model. Certify **each structure for each teaching claim**: "good
enough to show that the radial nerve lies on the back of the humeral shaft" can be proven. "Accurate humerus" cannot.

### Known ways these models go wrong
Nerves or vessels through bone. Paths smoothed or missing a branch. Attachments a few mm off.
Gaps and overlaps at joints. Left and right mixed up by mirroring. Wrong or misspelled names. Detail lost when we simplify the
mesh. One variant shown as if it were the rule. Reviews of anatomy apps say formal accuracy studies are scarce and
detail is weakest in small structures [search].

### Five gates, region by region
1. **Script.** Every name maps to an id. No nerve or artery inside bone. Surface error from simplification stays under
   1 mm, or 0.5 mm in hand and foot [design]. Left is an exact mirror. Runs in the build and fails loudly.
2. **Landmarks by rule.** Write each definition first ("most distal point of the fibula"). Compute it where the
   geometry allows. Otherwise two people place it separately, blind to each other. Over 5 mm apart (3 mm in hand and foot)
   goes to discussion [design]. Replace the pilot's four estimated dots this way.
3. **Published distances.** For high-risk structures, compare with cadaver ranges. Inside the range passes. Outside goes to an expert or is hidden.
4. **Atlas check.** Two reviewers work alone from fixed screenshots (front, back, both sides, one close-up) with two named atlases open.
   Per structure: name, shape, position, attachments or course, neighbors, and whether the "why it matters" line is true. Mark each correct,
   acceptable simplification, wrong, or cannot tell. "Cannot tell" is never a pass.
5. **Expert check for red structures only.** Then record reviewer, date, atlas, edition, page and model hash.
   A changed hash reopens the review.

**Outside bone check.** Align each bone to both Visible Human donors and flag large shape differences. It cannot fail a
bone alone, because people differ. It cannot check the elbow, single phalanges or single toes.

**If a formal score is wanted:** the usual content validity rule needs at least 3 experts, all agreeing when the panel is 5 or
fewer, and 0.78 agreement for larger panels [search]. Two med students do not meet it. Do not claim "validated".

### Who can certify what

| | Med student | Anatomist or faculty |
|---|---|---|
| Names, side, layer, spelling | Yes | |
| Large bones and obvious features | Yes, with an atlas | |
| Large ligaments between clear landmarks | Yes, two reviewers | Disputes |
| Landmarks with a written rule | Yes, two reviewers | Disputes |
| Nerve and artery courses, danger zones | Can flag, cannot certify | **Yes** |
| Small ligaments, carpal and Lisfranc attachments | Can flag | **Yes** |
| "This is within normal variation" | No | **Yes** |

### Scaling without an anatomist for every structure

| Risk | Structures | Gates |
|---|---|---|
| **Green** | Long bones, clavicle, scapula, patella, ribs, large tarsals, single vertebrae | 1, 4 by one reviewer |
| **Amber** | Carpals, tarsal joints, large ligaments, menisci, main artery trunks, landmarks | 1 to 4, two reviewers |
| **Red** | Every nerve near a fracture, femoral head supply, scaphoid supply, elbow vessels, Lisfranc ligament, syndesmosis, anything drawn or patched by us | 1 to 5 |

- Ship by structure, not by region. Green and amber parts can go live while red ones stay hidden.
- Ask an anatomist for one batch of red items per region, as screenshots with yes or no questions.
- Send errors to the Open3D team. They ask for reports and credit people. They are also the best place to ask for an expert reviewer.
- Show "Report a problem with this structure" on every card.

**Highest-risk regions:** hip (blood supply is the lesson, and the vessels are one unlabeled bundle), elbow (nerve and
artery are the lesson, one nerve is missing, and the outside check fails there), wrist (small bones from a 2 mm scan), foot
(Lisfranc ligament not separate), then pelvis and spine.

## 6. Whole-body model on a phone

### Measured trial builds [file]
Textures removed, simplified, compressed. Bones, ligaments, nerves and arteries together, no muscles. No phone was tested.

| Pack | Meshes | Triangles | File | Gzipped |
|---|---|---|---|---|
| Overview: spine, ribs, right arm | 83 | 22,696 | 214 KB | 115 KB |
| Overview: right leg, hip bone, sacrum | 36 | 12,266 | 105 KB | 61 KB |
| Shoulder and clavicle | 118 | 79,237 | 532 KB | 349 KB |
| Arm and elbow | 52 | 41,292 | 255 KB | 168 KB |
| Forearm | 89 | 50,420 | 349 KB | 220 KB |
| Wrist and hand | 124 | 73,661 | 507 KB | 324 KB |
| Pelvis and hip | 70 | 53,371 | 343 KB | 231 KB |
| Thigh | 92 | 61,039 | 412 KB | 272 KB |
| Knee | 61 | 47,475 | 302 KB | 202 KB |
| Leg and ankle | 185 | 107,677 | 751 KB | 476 KB |
| Foot | 142 | 86,601 | 594 KB | 381 KB |
| Spine | 59 | 95,268 | 520 KB | 381 KB |

These took every matching structure, at finer quality than the pilot (40,000 triangles, 264 KB, 25 structures). They are the upper end.
Choosing structures per fracture, as the pilot did, brings them down. The ten regions total about 4.5 MB, above the current 3 MB cap.

### Budgets [design]

| | Limit |
|---|---|
| Overview | 300 KB, 35,000 triangles stored, about 60,000 drawn once the limbs are mirrored |
| Region pack | 400 KB. 600 KB for hand and foot if needed |
| Visible triangles in a region | 40,000 by default, 80,000 with all layers on |
| Draw calls | Under 100. Published rules of thumb say 100 to 200 on weak phones [search] |
| All regions saved offline | 5 MB, replacing 3 MB |
| Speed target | 30 fps while turning, on one iPhone and one mid-range Android |

- **Draw calls are the likely limit, not triangles.** Merge context bones that cannot be tapped. Keep tappable parts separate.
- Keep the pilot's draw-only-on-change loop, pixel ratio cap of 2, and meshopt compression.
- Free the old region's memory before opening the next. Keep one region and the overview loaded.

### Navigation

**Body → region → structure.** One screen, one canvas.
1. **Body.** Light skeleton, bones only. Regions are large tap zones, never single bones. A text list does the same job.
2. **Region.** Tap: the camera flies in while the pack loads, then the detailed parts replace the overview bones. Both use the
   same coordinates, so nothing jumps. Slow network: stay on the overview bones and show progress.
3. **Structure.** Tap: highlight, name, one line on why it matters. "Isolate" fades the rest.
4. **Back** goes up one level, and so does the phone's back button. A small trail shows "Body / Wrist / Scaphoid".
5. **From a case**, open the region directly. Never make a learner find it from the whole body.

**Offline.** Save the overview with the first region opened. Save each region when opened, one file each, in a cache that
survives deploys, as in the pilot. Settings lists regions with sizes and a remove button. A failed region must not affect the others.

### Touch and selection [design unless marked]
- **Scroll conflict.** three.js OrbitControls turns off page scrolling on its canvas [search]. Keep the viewer full screen, as
  the pilot does. On a normal page show a still picture that opens it. Never put a live canvas in a scrolling page.
- One finger turns, two fingers zoom and pan, double tap frames a structure. Always show Reset and view buttons (front, back, inner, outer).
- Limit panning so the model cannot be lost. OrbitControls keeps the body upright and reaches every side, top and bottom. Free tumbling is not needed.
- A tap moves less than 8 px. The pilot's fingertip rings let thin nerves win over the bone beneath. Keep them.
- **Hidden parts:** tapping the same spot again steps to the next structure behind. Add layer switches, fade, and the text list.
- **Small parts:** when several targets sit under a finger, zoom in or offer a short list of names. Do not guess.
- **Explode** only for wrist, midfoot and spine. Label it "spread apart, not real position". Turn it off in games about position.
- **Labels:** one at a time, in a fixed card at the bottom. Optional numbered pins, 5 at most.
- Raycasting: add a bounding-volume index only if a tap takes over 50 ms on the Android phone.

## 7. Identify-the-bone game, whole body

Modes, levels, thresholds and scoring below are [design]. The evidence paragraph is not.

**Evidence.** Repeating anatomy in any form beat no repetition in a study of 180 students [search]. Free rotation is mixed: seeing many
angles seemed to handicap students with weaker spatial skills, and students left alone stayed near standard views [search]. So
**start at standard views and add rotation as difficulty.** We found no trial of a game like this one. Do not claim it works better.

### Modes

| Mode | Task | Rotation |
|---|---|---|
| Find it | "Tap the scaphoid" | Free |
| Name it | One bone lit, 4 names | Fixed view, then free |
| Odd angle | Name it from an unusual view | Locked until answered |
| Turn to it | "Show me the bone's back surface" | The turn is the answer |
| Lone bone | Name an isolated bone, then its side | Free |
| Match the film | Turn the model to match an AP or lateral film | The angle is scored |
| What's at risk | "Fracture here. Tap the nerve in danger" | Free |

Build Name it, Find it and Odd angle first. "Match the film" and "What's at risk" tie closest to the app's cases, so build them next.

### Difficulty
Four levels per structure. Move up after 2 correct in a row, down after a miss.
1. Large bone, standard view, choices from other regions.
2. Same region choices, view turned 30 to 60 degrees.
3. Small bone or landmark, neighbor bones as choices, unusual view.
4. No surroundings, or no choices.

Set starting difficulty from **size on screen, how much is hidden, and how alike the choices are**. The first two can be computed
for each view. Later replace the guess with real error rates, if aggregate analytics allow it.

**Fairness rules.** Every question needs a view where at least 30% of the target is visible. Never ask for the side of a bone from a view where it cannot be told.
Never quiz a structure that has not passed review. Landmarks accept a tap within a set distance.

### Progression across the body
- A region opens when its pack ships. Nothing is locked behind play, because a case may need it.
- **Region round:** 10 questions, one region, large bones first.
- **Whole-body round:** 10 questions from regions already started, at least 3 regions, no two in a row from the same one. Uses
  overview bones only, so it needs no region downloads. Small structures appear only from saved regions.
- **Body map:** regions fill in as structures are learned. This is the progress screen.

### Scoring and repetition
- Right or wrong decides repetition. Points: 10 for right, up to 5 more for level. **No speed bonus by default**, because it rewards guessing.
- **Keep the case streak and case accuracy untouched.** A short anatomy round must not stand in for the daily 5. Give anatomy its own count.
- Store progress per **structure and skill** (`scaphoid:name`, `scaphoid:find`), never per angle, or the queue explodes.
- Reuse the app's intervals: wrong 1 day, guessed 2, fairly sure 3, 7, 14, certain three times 30. `scheduleCase` expects three
  answers per case, so split out a shared core instead of faking a case.
- Ask confidence once per item on review rounds only. Skip it in quick rounds and treat a right answer as "guessed".
- Review at most 10 due items a day, oldest first, mixed across regions.
- **Link to cases:** a missed Q1 (locate) adds that bone to the anatomy queue. Anatomy results never change case scheduling.
- Bump the saved-progress version and include anatomy in export and import.

## 8. Rollout order

Order: conditions already in the app first, then wave 3, then review risk. Wave 3 is research only and not yet reviewed, so its regions wait for its cases.

| # | Region | In the app now | Wave 3 | Main work |
|---|---|---|---|---|
| 0 | Overview skeleton | All | All | Bones only. Ship with region 2, when there is something to navigate |
| 1 | **Leg and ankle** | Weber, Gustilo (tibia), Salter-Harris (2 ankle cases) | Maisonneuve | Finish the pilot: review, fix 4 landmarks, add compartments. It already reaches the fibular neck |
| 2 | **Wrist and hand** | Distal radius, scaphoid, Salter-Harris (radius) | Bennett, half of Galeazzi | Carpal review. Draw scaphoid supply. 2D growth plate |
| 3 | **Hip** | Garden, intertrochanteric | | Highest value and highest risk. Expert must check neck vessels |
| 4 | **Shoulder** | Neer, clavicle | | Axillary nerve check. Fix artery touching clavicle |
| 5 | **Knee** | Schatzker, Gustilo (popliteal case) | | Good coverage already |
| 6 | **Elbow and forearm** | Gustilo (forearm case) | Supracondylar, Monteggia, Galeazzi | Patch anterior interosseous nerve. Forearm compartments |
| 7 | **Foot** | | Lisfranc, Jones | Draw the Lisfranc ligament. Expert check |
| 8 | **Arm** | | Humeral shaft | Fix the radial nerve |
| 9 | **Thigh** | | Femoral shaft | Mostly bone and artery. Reuses hip and knee |
| 10 | **Pelvis** | None | None | Add iliac and gluteal arteries. Wait for cases |
| 11 | **Spine** | None | None | Add ligaments and nerve detail. Wait for cases |

After region 5, all 10 current conditions have 3D. After region 9, all 19 do. Pelvis and spine bones still appear in the overview and the bone game from the start.

**Move to the next region only when** the last one has passed its gates and been measured on two phones.

## 9. Corrections to `specs/anatomy-3d.md`

That file was not edited. These entries are wrong or out of date [file]:
- "No ischiofemoral ligament": present, spelled "Ishciofemoral ligament".
- "No tibial (medial) collateral ligament": present, spelled "Medial collatertal ligament".
- "No retinacular arteries": a "Femoral neck vessels" mesh lies along the femoral neck. An expert must confirm what it shows before it is labeled or replaced by a drawing.
- "No mesh for the main axillary nerve": the mesh named for its skin branch starts by the plexus and passes the humerus, so it seems to include the main nerve. Needs review.
- "Out of scope for v1: spine, full hand and foot": replaced by this whole-body scope.
- The 3 MB total cap needs to become about 5 MB.

`main` has no viewer code now. CLAUDE.md on `main` again covers images only, so the 3D rules return with the pilot branch.

## 10. Decisions for Mathew

1. Accept "reviewed teaching model" as the accuracy claim? Recommended: yes.
2. Who is the expert for red structures? Without one, nerves and small vessels stay hidden. Ask the Open3D team first.
3. Allow single Z-Anatomy patches? Recommended: yes, from the archived copy only.
4. Raise the offline cap to about 5 MB? Recommended: yes.

## 11. Not done
- No model was viewed on a phone, and no trial pack was looked at on screen.
- The live AnatomyTOOL site was down for maintenance. Its pages were read from the 2026-12-21 archive.
  **Skeleton, hand and skull files could not be downloaded.** Get them, and check for newer versions, when it returns.
- The Open3D team planned head, neck and internal structures for late 2025 to mid 2026. Whether they shipped is unknown.
- PubMed was not searched successfully. Every cadaver distance above needs its paper opened and a second source.
- Human Reference Atlas limb coverage was not confirmed.

## Sources

**Read directly:**
[Open3D: about](https://anatomytool.org/node/63904) and [downloads](https://anatomytool.org/open3dmodel-create) (archived copies) ·
[BodyParts3D license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), [description](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html), [parts lists](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) ·
[How BodyParts3D was built](https://en.wikipedia.org/wiki/Anatomography) ·
[Z-Anatomy license](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/) (archived copy) ·
[Visible Human models, Denver](https://digitalcommons.du.edu/visiblehuman/) and [paper](https://www.nature.com/articles/s41597-022-01905-2) ·
[BoneHub Visible Human](https://huggingface.co/datasets/BoneHub/visible-human-3d-models)

**Search summary only, open before citing:**
[TARO, NICT](https://emc.nict.go.jp/bio/model/model01_1_e.html) ·
[BoneHub feet](https://huggingface.co/datasets/BoneHub/vsd-feet-seg) and [lower limbs](https://huggingface.co/datasets/BoneHub/vsd-lower-extremities-seg) ·
[Human Reference Atlas library](https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html) ·
[App accuracy review](https://link.springer.com/article/10.1186/s40561-023-00285-3) ·
[Superficial fibular nerve 2022](https://link.springer.com/article/10.1007/s00276-022-02909-8), [2023 abstract](https://avesis.iuc.edu.tr/yayin/0400e991-6566-48c5-95d1-75b2b3481eb8/nervus-peroneus-superficialisin-fascia-crurisi-deldigi-noktanin-anatomik-ozellikleri) ·
Radial nerve: [PMC8667237](https://pmc.ncbi.nlm.nih.gov/articles/PMC8667237), [PMC6492309](https://pmc.ncbi.nlm.nih.gov/articles/PMC6492309) (from the same search; which paper holds which figure was not checked) ·
[Content validity, Polit 2007](https://pubmed.ncbi.nlm.nih.gov/17654487/) and [2006](https://pubmed.ncbi.nlm.nih.gov/16977646/) ·
Rotation and key views: [Norman keynote](https://library.med.utah.edu/publishing/slice/2005/documents/Normann_keynote.pdf), [McMaster record](https://experts.mcmaster.ca/scholarly-works/840984) ·
[Anatomy repetition study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7383800) (link not matched to the 180-student study; check) ·
[CC on technical locks](https://wiki.creativecommons.org/wiki/4.0/ETM) and [ShareAlike](https://wiki.creativecommons.org/wiki/4.0/ShareAlike) ·
[PlayCanvas draw-call guide](https://developer.playcanvas.com/user-manual/optimization/guidelines/) ·
[OrbitControls and scrolling](https://discourse.threejs.org/t/orbitalcontrols-on-mobile-devices/58430)
