# Own bone models from NLM Visible Human data

Builds our own bone meshes from the original CT slices (specs/own-3d-model.md). Done so far: right distal tibia, distal fibula and talus
(`ankle`), then calcaneus, navicular, cuboid and three cuneiforms (`hindfoot`), then metatarsals, toes and sesamoids (`forefoot`),
then the whole tibia and fibula (`leg`), then the whole femur with the upper end of the tibia (`thigh-knee`),
then both hip bones, sacrum, coccyx and the upper end of the femur (`pelvis-hip`),
then the clavicle, scapula and whole humerus (`shoulder-arm`),
then the whole radius and ulna (`elbow-forearm`),
then the 24 vertebrae of the male donor (`spine`),
then the 12 right ribs and the sternum of the female donor (`ribs-sternum`),
then the 29 bones of the right wrist and hand (`wrist-hand`),
then the 25 pieces of the skull, jaw and hyoid (`skull`),
then the right kneecap (`patella`),
then the right rib cartilages 1 to 10 (`rib-cartilage`), shown in the body view and the ribs region, never asked.
Nothing here ships. The scripts are MIT. The meshes are not: all rights reserved for now.
Credit, always: **Courtesy of the U.S. National Library of Medicine.**

```
cd tools/own-model
./slicer-python.sh ingest.py        # slices + SHA-256; refuses if the NLM terms are not pinned in the cache
./slicer-python.sh segment.py       # crop, HU sweep, separation
./slicer-python.sh mesh.py          # repairs (logged), smoothing, simplification
./slicer-python.sh qa.py            # pose, mesh checks, measurements
./slicer-python.sh export.py        # FREEZE: GLB in the cache, provenance/own-ankle.json here
node after-freeze.mjs               # compressed size; unpacks the pilot for pictures only
./slicer-python.sh render-sheet.py  # review sheets
```

For the hindfoot, set `OWN_MODEL_REGION=hindfoot` for every step and run `hindfoot.py` in place of `qa.py`. It needs the ankle's `mesh.py`
to have been run once, because the six bones follow the frozen talus.

For the forefoot, set `OWN_MODEL_REGION=forefoot` and run `forefoot.py` in place of `segment.py`, `mesh.py` and `qa.py`: it does all three. It needs the
frozen ankle and hindfoot files. `render-sheet.py` takes optional sheet numbers (`01 01b 02 ... 99`), so a region with many bones can be drawn in parts.

For the leg, set `OWN_MODEL_REGION=leg` and run `ingest.py`, `segment.py`, then `leg.py` in place of `mesh.py` and `qa.py`. It needs the frozen ankle and hindfoot files.
- `"code": "leg"` in a region's JSON tells `export.py` and `render-sheet.py` which module to use.
- `source.pin` names a region's own hash list, for slices the first list does not cover. Shared slices must match every list. Never add to an old list: frozen files record its hash.

For the thigh and knee, set `OWN_MODEL_REGION=thigh-knee` and run `ingest.py`, then `thigh.py` in place of `segment.py`, `mesh.py` and `qa.py`. It needs the frozen leg file and the
leg's cached tibia (`leg.py`). The hip end of the scan is a separate series: `seam` in `thigh-knee.json` holds the rigid move that joins it, and any region above slice 1986 needs the same care.

For the pelvis and hip, set `OWN_MODEL_REGION=pelvis-hip` and run `ingest.py`, then `pelvis.py` in place of `segment.py`, `mesh.py` and `qa.py`. It needs the frozen thigh and knee file and
the thigh's cached femur (`thigh.py`).

For the shoulder and arm, set `OWN_MODEL_REGION=shoulder-arm` and run `ingest.py`, then `arm.py` in place of `segment.py`, `mesh.py` and `qa.py`. It needs the frozen thigh and knee file and
the thigh's cached femur (`thigh.py`), for the shared body position.
- `source.photos` makes `ingest.py` fetch NLM's colour photographs too, with their own hash list. `photo` holds the marks set on them, and `join` how they meet the CT.

For the elbow and forearm, set `OWN_MODEL_REGION=elbow-forearm` and run `ingest.py`, then `elbow.py` in place of `segment.py`, `mesh.py` and `qa.py` (`elbow.py fit` prints only how well the
photographs lie on the CT). It needs the frozen thigh, pelvis and shoulder files, the thigh's cached femur (`thigh.py`), and the arm's cached elbow outline and its move (`arm.py`), named with their hashes in `humerus`.

For the spine, set `OWN_MODEL_REGION=spine` and run `spine-ingest.py` in place of `ingest.py`, then `spine.py` in place of `segment.py`, `mesh.py` and `qa.py` (`spine.py log` also prints the repairs).
It needs no frozen file. It is the **male** donor: his slices are in `raw/male`, and every slice is placed by its own header, because his pixel size changes twice.

For the ribs and sternum, set `OWN_MODEL_REGION=ribs-sternum` and run `ingest.py`, then `ribs.py` in place of `segment.py`, `mesh.py` and `qa.py`. It needs no frozen file. `ribs.py build rib1 rib2` builds only those
bones, so several runs can share the work. `ribs-tiles.py` draws the labels or the finished surfaces on zoomed CT, and `ribs-check.py` measures the surfaces against the scan. Both change nothing.

For the wrist and hand, set `OWN_MODEL_REGION=wrist-hand` and run `ingest.py`, then `wrist.py` in place of `segment.py`, `mesh.py` and `qa.py`. It needs the frozen thigh, elbow and pelvis files and the thigh's
cached femur (`thigh.py`). `wrist.py` builds the carpals from the photographs, and calls `hand.py` (metacarpals) and `fingers.py` (phalanges, thumb sesamoids), which work on the CT.
`wrist-check.py` looks for missing photographs, and `wrist-tiles.py` and `finger-tiles.py` draw the checkpoint pictures. These three change no mesh.

For the patella, set `OWN_MODEL_REGION=patella` and run `patella.py` in place of `segment.py`, `mesh.py` and `qa.py`. It needs the frozen leg and thigh files and the leg's cached tibia (`leg.py`). It downloads nothing.

For the rib cartilage, run `./step.sh rib-cartilage` with `ingest.py`, `cartilage.py`, `cartilage-body.py`, `export.py` and `after-freeze.mjs`, in that order. It needs the frozen ribs and shoulder files, `assembly.json` and `light-body.json`.
`cartilage.py` builds and checks, and `cartilage-check.py` scores what can be seen. `cartilage-body.py` tries the pieces in the body and estimates the light body's cost; with `render` it draws the pictures.

- **Data, not code:** thresholds, seed points, cut surfaces, node names and pose are in `ankle.json`, `hindfoot.json`, `forefoot.json`, `leg.json`, `thigh-knee.json`, `pelvis-hip.json`, `shoulder-arm.json`, `elbow-forearm.json`, `spine.json`, `ribs-sternum.json` and `wrist-hand.json`.
- **Cache:** `~/Desktop/fracturely-own-model-cache` (or `OWN_MODEL_CACHE`). Steps are stored by a hash of code, settings and input, so only
  what changed is rebuilt. CT, masks, meshes and renders stay there, never in git.
- **Tools:** Python, VTK, SimpleITK and scipy as bundled in 3D Slicer 5.12.4. No trained model. Blender was downloaded but not needed.
- **Clean room:** nothing before `after-freeze.mjs` opens an Open3DModel or Z-Anatomy file. Do not change a mesh to match the comparison picture.

## Overnight loop
`run-regions.sh` builds the pending regions in `queue.md`, one fresh headless Claude session each. It commits and never pushes.
- `--dry-run` prints every command. `--smoke` runs one short session that changes nothing. No argument starts or resumes the queue.
- **Session limits:** a permission list for commands, plus Claude Code's macOS sandbox, which blocks every host except NLM's and all writes outside the repo and cache.
  All Python and Node goes through `step.sh <region> <script>`.
- **Scratch scripts:** a session must commit or delete each script it adds before it reports. `step.sh <region> drop <scripts>` deletes them and refuses tracked files.
  Any left over are listed in `reports/HALT.md` with the cleanup commands.
- **Halts** with `reports/HALT.md` on any failed check: QA, a bone at 1 hour, a blocker, an error or usage limit, no commit, a dirty tree, a timeout (150 minutes).
  The script checks provenance, mesh hash, renders and tests itself instead of trusting the report.
- **Gated:** `wrist-hand` and `skull` never run unattended. Both are done.
- **Skull steps:** For the skull, set `OWN_MODEL_REGION=skull`. `skullqa.py` builds what is missing and checks everything; `skullqa.py test` proves the check catches damage; `base-check.py` prints the openings, `base-check.py gaps` the joints; `export.py --draft` writes a draft manifest to `drafts/` and freezes nothing.
- **Two lanes at once:** `run-regions.sh --lane a` and `--lane b` do the same from two git worktrees (`../fracture-trainer-lane-a`, `-b`), each with its own branch,
  queue file (`queue-lane-a.md`, `-b`), lock and logs. A lane cannot write the main repo's files, the other lane's worktree or its branch. The cache is shared: files are
  named by region, and each raw folder has one lane that may add to it. `lane-prompt.md` holds the extra rules. After both are merged, run the overlap
  checks between their regions, copy the results into `queue.md`, and delete the two lane queues.

## How separation works
Joint gaps are thin dark sheets, so a Hessian filter finds and removes them. What is left is eroded to one core per bone, each core is
named by a seed point, and a watershed grows it back to its joint line. Where two bones truly touch, a cut surface is placed by hand:
one was needed, a sphere through 21 joint-line points between talus and navicular.

## Result: ankle, 2026-12-21
- **Time, separation and cleanup:** 12 minutes for all three bones together, about 2 of them unattended machine time. By share of the
  problems met, roughly 9 for the talus and 1 to 2 each for tibia and fibula (split estimated, only the total was timed).
- **Mesh checks:** all pass. Closed, one piece, no self-crossing, no overlap, right side. 12,000 triangles, 57 KB compressed.
- **Size check: 3 of 8 miss.** Talus length 57.3, width 43.7 and height 34.6 mm are 2.5 to 4 SD above the female means, but near the male ones
  (56.1, 43.3, 32.3; Gualdi-Russo 2007). Scale is not the cause: CT outlines match NLM's photographs, and her heel bone is large too.
- **Threshold:** 200 or 300 HU instead of 250 moves the talus surface 0.13 to 0.19 mm on average, 0.9 mm at most.

## Known limits: ankle
- Under the talar head the bones touch and CT shows no gap. That edge follows the fitted sphere, not a visible surface.
- Tibia and fibula come within 0.04 mm in the notch, as scanned.
- Standing pose rests on one figure (neck 21 degrees below horizontal) known only from a search summary. Get a second source.
- Not done from section 8 of the spec: a second talus from the photographs, the tap test, and a look by a med student.

## Result: hindfoot and midfoot, 2026-12-21
- **Time:** about 12 minutes for all six bones together. Estimated shares: cuboid 3, calcaneus 2, navicular 2.5, each cuneiform 1.5. No bone came near 1 hour.
- **Cuts:** six fitted surfaces. The talonavicular one is reused from the ankle. The saddle-shaped joints use a curved patch, because a sphere missed by 2.8 mm.
- **Mesh checks:** all pass, also against the frozen ankle bones. Closest joint gap 0.28 mm. 19,000 triangles, 96 KB compressed. The ankle file still rebuilds bit for bit.
- **Thin walls:** the outer wall of the cuboid peaks at only 110 to 220 HU, so cuboid, navicular and intermediate cuneiform are filled from an 85 HU copy.
- **Clearance:** where two labels touched, each surface was stepped back by one voxel (0.36 to 0.5 mm) so bones never cross.
- **Threshold:** 200 or 300 HU instead of 250 moves the surfaces 0.08 to 0.18 mm on average, 0.85 mm at most.
- **Size: 3 of 17 fail, 3 warn.** Fail: calcaneus axis length 83.3 mm (7.4 SD over a female mean, near the male mean of 80.0), cuboid height 30.0 mm
  (3.5 SD), medial cuneiform height 38.5 mm (3.1 SD). Warn: calcaneus facet height, Bohler angle, cuboid breadth.
  Decided by Mathew: size alone does not bar a bone from games. These three and the talus go in, with a variant label and z-scores in the evidence sheet.

## Known limits: hindfoot
- The cuboid and cuneiform references are for both or unknown sexes, give no range, and may measure along slightly different axes. Harris and Case 2012 has female values for every tarsal, but the full text was not open.
- Navicular and lateral cuneiform: the joint line fades underneath, so that edge follows a fitted surface.
- The arch is not a standing arch. The foot was scanned unloaded and pointing down, and only the ankle hinge was corrected.
- A small separate ossicle behind the navicular is left out. It may be an accessory navicular.
- Nobody with anatomy training has looked at these bones yet.

## Result: forefoot, 2026-12-22
- **Bones:** 21. Five metatarsals, fourteen toe phalanges, two big toe sesamoids.
- **Time:** 28 minutes by the clock for all bones together, about 10 of them waiting for renders. Only the total was timed. Estimated shares: second metatarsal 4,
  third metatarsal 1.5, every other bone 1 or less.
- **Separation:** long thin bones get a marker line along the marrow instead of one core. Nine joints needed a hand-placed cut, eight in the small toes and one at the big toe.
- **Frozen neighbours:** ankle and hindfoot bones are put back into the scan and walled in. Without the wall they flooded into the second and third metatarsal bases.
  Mesh checks passed anyway: only the renders and CT overlay showed it. That first freeze (`e1defa73d6`) is superseded, do not use it.
- **Mesh checks:** all pass, also against the frozen ankle and hindfoot. Closest joint gap 0.19 mm. 27,598 triangles, 161 KB compressed.
- **Threshold:** 200 or 300 HU instead of 250 moves the surfaces 0.09 to 0.25 mm on average, 1.13 mm at most (tip of the little toe).
- **Size:** lengths are in the provenance file. No reference used: the repo has no sourced values for these bones, so no size was judged.

## Known limits: forefoot
- Third and fourth toes: no gap shows between middle and end bone, only one dense plate. They may be fused. The cut is drawn, not seen. Tier C is proposed for those four bones and waits for Mathew.
- Second metatarsal: the underside of its base has a small split where the bone fades in the scan. It may not be a real cleft.
- First metatarsal head: spurs and a round pit about 5 mm wide on top are kept as scanned.
- Fifth metatarsal head: a small nodule underneath is part of the mesh. It may be a separate sesamoid.
- Lateral sesamoid: a small knob at its front may be a separate fragment. Loose pieces beside it are left out.
- The toes are bent up and the foot was unloaded. This is not a standing foot.
- Nobody with anatomy training has looked at these bones yet.

## Result: leg, 2026-12-22
- **Bones:** 2, the whole right tibia and fibula. They replace the ankle's two short pieces, whose frozen file is unchanged. Do not show both at once.
- **Time:** 17 minutes by the clock for both, scripting and machine time included. Only the total was timed. Estimated shares: tibia 11, fibula 6.
- **Separation:** the ankle's settings, with new seeds at the knee. Every joint gap shows, so neither bone needed a cut of its own.
- **Thin wall:** the tibial plateau leaks at 160 HU. A 110 HU copy seals it but also holds cartilage, ligament and tendon. Mesh checks passed with a strip of tendon
  on the fibula: only CT overlays showed it. So that copy is used for deep marrow only, 3 mm in, or 1.5 mm in two hand-set boxes at the back outer plateau.
- **Mesh checks:** all pass, also against the frozen talus and hindfoot. Closest gap 0.54 mm, tibia to fibula. 15,000 triangles, 65 KB compressed.
- **Repeat check:** the lower ends match the frozen ankle pieces to 0.03 to 0.05 mm on average, 0.53 mm at most. Same scan and same method, so this shows consistency, not accuracy.
- **Threshold:** 200 or 300 HU instead of 250 moves the surfaces 0.10 to 0.14 mm on average, 0.99 mm at most.
- **Size:** tibia 349.7 mm and fibula 343.8 mm long, no reference used: the repo has no sourced lengths. The three ankle sizes with a published value pass.

## Known limits: leg
- Lateral plateau, back outer corner: the wall is thinner than the scan can show, so that surface depends partly on the two boxes.
- Fibular head: a small hook about 3 mm long on the back inner side is kept as scanned. It may be a spur or calcified tendon.
- The upright pose still comes from the lower shaft, so the bones stay on the frozen talus. The whole tibia was not aligned again.
- Nobody with anatomy training has looked at these bones yet.

## Result: thigh and knee, 2026-12-22
- **Bones:** 2. The whole right femur, and the upper 90 mm of the tibia. The tibia piece is cut from our own frozen leg, not built again. Do not show it together with the whole tibia.
- **Time:** 13 minutes by the clock for both, scripting and machine time included. Only the total was timed. Estimated shares: femur 12, proximal tibia 1.
- **Two scan series:** they meet between slices 1985 and 1986, and the body lay about 7 mm further over in the upper one. The upper part is slid and rolled 0.5 degrees as one rigid piece.
  CT overlays show no step in the shaft.
- **Separation:** the hip and knee joint gaps both show, so no cut was needed.
- **Fixed before the freeze:** a false pit about 2 mm deep at the top of the head-neck junction (sealed with a thin-wall box), a piece of tendon calcium stuck to the greater trochanter
  (now left out), and one dangling triangle left by the simplification. Only the last one failed a mesh check: CT overlays and renders showed the other two.
- **Mesh checks:** all pass, also against the frozen tibia and fibula. Closest gaps 1.28 mm, femur to tibia, and 0.57 mm, tibia to fibula, as in the frozen leg. 17,998 triangles, 80 KB compressed.
- **Threshold:** 200 or 300 HU instead of 250 moves the femur surface 0.12 to 0.14 mm on average, 0.5 mm or less for 99 in 100 points. Measured along rays through the scan, not by building the bone
  again. About 1 point in 20 has no 250 HU edge within 2 mm.
- **Size:** femur 425.6 mm long, head 47.2 mm across, 82.1 mm across the epicondyles, neck-shaft angle 121.6 degrees, neck turned forward 9.9 degrees. No reference used: the repo has no sourced values.

## Known limits: thigh and knee
- Up to about 1 mm of femur length may be missing at the seam. The slice spacing given by NLM was kept.
- No tilt was corrected at the seam. Soft tissue suggests about 0.3 degrees. A curve fit through the femurs gave 1.5 to 3, but is a weaker test. One degree would move the head about 2.5 mm.
- Head-neck junction, top and back: the wall is thinner than the scan can show, so that surface depends on the box and is uncertain by 1 to 2 mm.
- The hip end has coarser pixels (0.94 mm) than the knee end (0.72 mm).
- Rough edges on the trochanters are kept as scanned. The knee is as it lay in the scanner, unloaded.
- The patella is its own region, built later (`patella`).
- The live pilot has no femur, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: pelvis and hip, 2026-12-22
- **Bones:** 5. Right and left hip bones, sacrum, coccyx, and the upper 140 mm of the right femur. Both hip bones come from the scan, neither is mirrored. The femur piece is cut from our own
  frozen femur. Do not show it together with the whole femur.
- **Time:** 40 minutes by the clock for all five, scripting and machine time included. Only the total was timed. Estimated shares: sacrum 27, right hip bone 5, left hip bone 4, coccyx 2, proximal femur 2.
- **Separation:** seeds sit in the hard outer bone, because marrow seeds leaked through the thin walls. The frozen femur is walled in. No cut surface was needed. All slices are in the upper scan series.
- **Sacrum wall:** thinner than the scan can show, with marrow as dark as muscle, so no threshold closes it. Hand-set inside and outside marks flood towards each other and meet on the faint wall
  (`wallFill` in `pelvis-hip.json`). The canal and nerve holes are marked as outside, so they stay open.
- **Fixed before the freeze:** a hollow sacrum, and a false bridge of bone in the canal at the left third nerve hole. The mesh checks did not catch the bridge.
- **Mesh checks:** all pass, also against the frozen femur and tibia. Closest gap 0.15 mm, right hip bone to sacrum. Hip joint 0.91 mm. 52,998 triangles, 236 KB compressed.
- **Threshold:** 200 or 300 HU instead of 250 moves the surfaces 0.11 to 0.19 mm on average, 0.7 mm or less for 99 in 100 points, measured along rays. No 250 HU edge within 2 mm:
  2.5% of points on the right hip bone, 2.1% left, 21% sacrum, 30% coccyx.
- **Size:** hip bones 223.5 mm (right) and 225.1 mm (left) tall, socket 52.0 mm across, pelvis 266.5 mm wide, sacrum 123.3 mm wide and 129.5 mm long. No reference used: the repo has no sourced values.

## Known limits: pelvis and hip
- Sacrum and coccyx: where the wall is too thin to see, the surface is a best estimate. On the sacrum it may sit about 0.5 mm too deep.
- Left sacroiliac joint, back lower corner: a bony spur touches the sacrum. It is given to the hip bone, and the line between them fades for about 4 mm.
- Right sacroiliac joint, back upper part: a small extra joint surface is kept as scanned.
- Left fourth sacral nerve hole: an open notch in this scan. The bone there may be too thin to show.
- Pose: the pelvis follows the frozen right leg, so it is turned about 30 degrees and tilted. It is not a level standing pelvis. `viewTurnDeg` turns the camera for the pictures, never the bones.
- A small nodule at the left pubic symphysis is kept. Calcium in nearby arteries is left out. The coccyx is one piece.
- The left femur and the last lumbar vertebra are only marked as neighbours, not built. She has six lumbar vertebrae.
- The live pilot has none of these bones, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: shoulder and arm, 2026-12-23
- **Bones:** 3. Right clavicle, scapula and whole humerus.
- **Time:** 28 minutes by the clock for all three over two sessions, scripting and machine time included. Only the total was timed. Estimated shares: humerus 18, scapula 7, clavicle 3.
- **Two sources for the humerus:** the CT cuts off the outer side of the elbow. From slice 1450 down the bone comes from the colour photographs, turned and slid as rigid blocks onto the bone edge
  the CT does show. Mean distance 0.51 and 0.66 mm. Above 1436 it is CT only, and one fades into the other between.
- **Lost photographs:** about 18 mm above the elbow is a blend between two photo blocks. CT edge points there were not used in the fit and lie 0.40 mm away on average, 0.93 mm for 95 in 100.
- **Separation:** all three part at 350 HU, so no cut was needed.
- **Thin blade:** the usual cleanup drops anything under about 3 mm at this pixel size, which would eat the scapula. `arm.py` keeps bright sheets that stay under 250 HU instead.
- **Fixed before the freeze:** a hole in the lower blade, pits at both clavicle ends, streak spikes on the scapula, and a rough humeral shaft from brightening at the rim of the scan circle.
- **Mesh checks:** all pass, also against the frozen femur and tibia, which are far away. Closest gaps 1.16 mm, scapula to humerus, and 1.73 mm, clavicle to scapula. 36,000 triangles, 157 KB compressed.
- **Threshold:** 200 or 300 HU instead of 250 moves the surfaces 0.11 to 0.15 mm on average, 0.6 mm or less for 99 in 100 points, measured along rays, CT part only. No 250 HU edge within 2 mm:
  3.9% of points on the clavicle, 3.2% scapula, 2.6% humerus.
- **Size:** humerus 290.7 mm long, head 47.4 mm across, 57.2 mm across the epicondyles, scapula 184.4 mm and clavicle 141.0 mm at their longest. No reference used: the repo has no sourced values.

## Known limits: shoulder and arm
- Overlap with ribs, sternum and spine is not checked. They are built in the other lane, so it waits for the merge.
- Humerus length rests on where the elbow photographs sit along the arm, and could be out by about 1 to 2 mm.
- Outer side of the elbow: photographs only, with no CT to check against. The marks and brightness limits were set by eye.
- Just above the elbow hollows a faint ledge of up to about 1 mm runs round the bone. The wall between the hollows is drawn 1.65 mm thick; the real one is about 1 mm.
- The photographed outline sits 0.4 to 0.5 mm inside the CT's, because CT blurs hard bone outward.
- Scapular blade: drawn about 1.5 mm thick where the scan is too coarse to show it. Do not teach its thickness. Small streak bumps and a faint line across the outer border remain.
- Acromion: a small knob beside the clavicle and thin flakes underneath may be spurs or calcium. Kept as scanned.
- The arm lay slightly out from the body, and the bones share the frozen leg's turned position. This is not a standing shoulder.
- The live pilot has none of these bones, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: elbow and forearm, 2026-12-23
- **Bones:** 2. The whole right radius and ulna.
- **Time:** 27 minutes by the clock for both up to the freeze, scripting and machine time included. Only the total was timed. Estimated shares: radius 14, ulna 13.
- **Two sources for both bones:** the CT cuts off the outer side of the upper forearm, so the upper ends come from the colour photographs. The radius fades into the CT between slices 1604 and 1618, the ulna
  between 1644 and 1658. Photographs 1522 to 1692 show no lost slices.
- **One rigid move per bone:** the humerus's move did not fit further down, by up to 15 mm. The forearm lay about 5 degrees differently at the elbow in the scan and in the photographs. Each bone was fitted on its own to
  every edge the CT shows, also where the scan circle cuts it. Mean distance 0.62 mm radius, 0.80 mm ulna, about 0.45 mm of it CT blur.
- **Fixed before the freeze:** skin fat taken for bone, a slab of noise from the rim of the scan circle on the radius, a flake of radius given to the ulna at the wrist, and small holes near the radial styloid. Only the last failed
  a mesh check: overlays and renders showed the others.
- **Mesh checks:** all pass, also against the frozen humerus and hip bone. Closest gaps 0.67 mm, radius to ulna, 3.78 mm, ulna to humerus, and 5.03 mm, radius to humerus. 16,000 triangles, 71 KB compressed.
- **Threshold:** 200 or 300 HU instead of 250 moves the surfaces 0.12 to 0.15 mm on average, 0.5 mm or less for 99 in 100 points, measured along rays, CT part only. No 250 HU edge within 2 mm:
  3.9% of points on the radius, 3.8% ulna.
- **Size:** radius 217.4 mm long, head 21.0 by 19.5 mm, lower end 35.0 mm wide, ulna 235.5 mm long. No reference used: the repo has no sourced values.

## Known limits: elbow and forearm
- **The elbow gap is 1 to 2 mm too wide.** In the photographs it is 2.7 mm (ulna) and 2.9 mm (radius). The likely cause is the frozen humerus: fitted again on its own, its lower end sits best about 1 to 1.5 mm further
  down, inside the 1 to 2 mm error noted above. It was not changed, and the forearm was not moved to hide it. To fix it, build the humerus again with its slide free of the upper photo block.
- Outer side of both upper ends: photographs only, with no CT to check against. Marks and brightness limits were set by eye.
- Ulna, just below the radial head: ligament as bright as bone was cut away along a hand-set line, uncertain by about 1 mm.
- Radius at the wrist: the notch facing the ulna rests on hand-set marks, and a ridge about 1 mm high in it may not be real. Gaps in the thin wall on the thumb side were closed in one hand-set box.
- Biceps tuberosity of the radius: a rough pit where red marrow lies close to the surface.
- The forearm lay bent and turned palm inward. This is not a standing arm.
- Overlap with ribs, sternum and spine waits for the lane merge. The carpal bones are not built.
- The live pilot has none of these bones, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: spine, 2026-12-23
- **Bones:** 24, C1 to L5, from the **male** donor, because the female one has six lumbar vertebrae. His skull, ribs, sacrum and hip bones are only marked as neighbours.
- **Time:** 59 minutes by the clock for all 24, download, scripting and machine time included. Only the total was timed. Estimated shares: C1 and L5 6 each, T6 5, C7 and T7 4, every other bone 3 or less.
- **Two faulty files on the NLM server:** `c_vm1260` is a copy of `c_vm1259`, so that slice is interpolated. `c_vm1295` is stored 7.5 mm to one side and is moved back. `spine.py` stops on any other repeat or
  uneven step. No other slice that could be tested is out of place. The changes of pixel size at 1237 and 1261 show no step.
- **Separation:** the bones touch at the facet joints, so eroded cores do not work. A watershed floods from 468 small hand-set seeds, and only the dark sheet of a joint or disc stops it. Every facet joint was looked at on
  the CT. No cut surface was needed. Three overlapping sections are built side by side.
- **Thin walls:** marrow of some transverse processes leaked out. It is closed only inside hand-set balls (`plugs`), so true openings such as the vertebral artery holes stay open.
- **Fixed before the freeze:** pieces of rib and skull stuck to C1, T2 to T6 and T10, facet tips given to the wrong vertebra, and thin spinous processes of L2 and L3 that a spike filter had bitten into. Renders and CT zooms showed these; most had passed the mesh checks.
- **Mesh checks:** all pass. Closed, one piece, no self-crossing, no overlap (39 near pairs tested, the rest are over 10 mm apart). Closest gap 0.17 mm, T8 to T9. 76,000 triangles, 386 KB compressed.
- **Outline check:** on 20 slices the mesh outlines follow the bone. The surface sits 0.05 to 0.25 mm (median per bone) from the 250 HU edge of the scan. No such edge within 1.5 mm: 3 to 11% of points, mostly joints and thin walls.
- **Threshold:** 200 or 300 HU instead of 250 moves the surface 0.08 to 0.25 mm (median, C4, T6 and L3 built again), 0.6 mm or less for 95 in 100 points. T6 changes most: volume +7.5% and -5.9%.
- **Left and right:** from the scan header. The liver lies on the donor's right and the tip of the heart on the left, which agrees.
- **Size:** 618 mm from the top of C2 to the bottom of L5, along the table. Width, depth and height of each bone are in the provenance file. No reference used: the repo has no sourced values.

## Known limits: spine
- T5 and T6, left facet joint: a few millimetres of the upper facet of T6 are given to T5. Found after the freeze, so not changed. Tier C is proposed for both and waits for Mathew.
- T2: a notch near the tip of both transverse processes, and T6: a pit in the left pedicle and a split left tip. The walls there are fainter than the threshold. They are likely solid in life.
- C3: the right artery hole is open at the front, because that bar of bone is too thin to show. C1: a gap about 2 mm high in the front root of the right transverse process is kept as scanned.
- C1, front rim of the right upper joint surface: small sharp ridges may be leftovers of the line against the skull.
- Rough tips or small spurs on lower facets: L1 and L5 left, T12 right, T9 left. The lines at T6/T7, T12/L1 right, L2/L3 left and L5 to sacrum left are the least certain.
- The arms lay beside the trunk, so dark and bright streaks cross T6 to L1. The scan is averaged there by up to 0.8 mm. Fine detail is lost, and small ridges can be noise.
- Pose: as he lay on the scan table, leaning about 1.4 degrees. The curves are not those of a standing spine.
- **Different donor:** do not join these bones to the female pelvis or skull as one body. The ribs and sternum are the female donor too, so they do not go with this spine.
- The live pilot has none of these bones, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: ribs and sternum, 2026-12-24
- **Bones:** 14, from the **female** donor. The 12 right ribs, the manubrium, and the body of the sternum with the xiphoid, which are fused in her. Left ribs and rib cartilage are not built.
- **Time:** 60 minutes by the clock for all 14, scripting and machine time included. Only the total was timed. Estimated shares: rib 4 7, rib 3 6.5, ribs 1 and 2 5 each, every other bone 4.5 or less.
  An earlier session of about 19 minutes stopped at a usage limit. Its meshes were not used and its time is not counted.
- **Separation:** a watershed as for the spine. Each shaft marks itself on a smoothed copy. Hand-set lines and small balls mark the heads, necks, front ends, spine, collar bone, shoulder blade and calcified cartilage.
- **Faint walls:** many walls are fainter than 250 HU. What lies more than 1.8 mm inside a bone's label counts as solid. The front ends of ribs 2 to 12 are thinner still: there the depth is 0.5 mm.
- **Fixed before the freeze:** the front ends of ribs 2 to 6 and 8 were cut short, by up to about 43 mm along the curve (rib 3), while every mesh check passed. Only finished outlines drawn on the CT showed it. `ribs.py` now also checks how much of each
  label the mesh leaves out, and fails if half of any 5 mm of height is missing. That check failed the short ribs and passes now.
- **Mesh checks:** all pass. Closed, one piece, no self-crossing, no overlap (closest gap 1.75 mm, manubrium to body). 56,400 triangles, 265 KB compressed.
- **Outline check:** the surface sits 0.08 to 0.16 mm (median per bone) from the 250 HU edge, 0.7 mm or less for 95 in 100 points. No such edge within 2 mm: 3 to 11% of points, 16 to 17% on ribs 3 and 4, 18% on the sternal body.
- **Threshold:** 200 or 300 HU instead of 250 moves the surface 0.09 to 0.16 mm (median), 0.4 mm or less for 95 in 100 points, measured along rays.
- **Size:** ribs 137 to 300 mm along the curve, rib 6 the longest. Whole sternum 187 mm tall. Each bone is in the provenance file. No reference used: the repo has no sourced values.

## Known limits: ribs and sternum
- Rib 11: the front end stops at a bright line. The dense tip beyond it, about 10 mm, is read as calcified cartilage and left out, but could be bone. Tier C is proposed and waits for Mathew.
- Front ends of ribs 2 to 6: they stop at the thin bright plate that closes the marrow. The inner wall may sit up to about 1 mm too deep. Rib 3 has a notch of about 3 mm in the lower corner. Rib 4 keeps a stub of calcified cartilage.
- Rib 1 runs into its calcified cartilage with no visible line, so its ragged front end is marked by hand.
- Rib 2: a thin spur about 3 mm long at the tubercle, likely a sliver of the vertebra or noise. Found after the freeze, so not changed.
- Heads of ribs 6 to 9, 11 and 12 are slightly rough. Ribs 9 to 12 lie in streaks from the arms, and part of the head of rib 12 is closed by a local plug.
- Sternal body: thin side walls, and small spurs at the rib notches that may be calcified cartilage. So may the short horn at the upper left of the manubrium.
- Pose: as she lay on the scan table. It is not a standing chest, and it does not follow the frozen pelvis.
- **Still to do after the lanes are merged:** overlap check against the collar bone and shoulder blade of lane A, the same donor.
- The live pilot has none of these bones, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: wrist and hand, 2026-12-24
- **Bones:** 29, right side, female donor: 8 carpals, 5 metacarpals, 14 phalanges, 2 thumb sesamoids. Built by hand in stages with Mathew awake, not by the overnight loop.
- **Time:** 47 minutes by the clock for the four working stages, scripting and machine time included, waits for a decision and the freeze left out. Single bones were not timed.
- **Two sources:** the carpals' shapes come from the photographs, each row moved as one rigid block onto the CT. Everything else comes from the CT, with the photographs used to tell neighbours apart and to check joints.
- **Finger joints:** the watershed took the marrow of these small bones for joint lines, so it only says which finger a voxel belongs to. Each of the 9 joints between phalanges is cut along a surface through hand-set points,
  moved to the dark gap where the CT shows one.
- **Mesh checks:** all pass. Closed, one piece, no self-crossing, no overlap with each other or the frozen radius, ulna, hip bone and upper femur. 70,394 triangles, 362 KB compressed.
- **Size:** lengths are in the provenance file. No reference used.

## Known limits: wrist and hand
- **Tier C, one joint surface each, not the whole bone:** trapezoid to metacarpal 2 (back of the hand), and the little finger's end joint.
- Drawn, not seen on the CT: the ring finger's end joint and both little finger joints, and parts of the other six. The walls of two metacarpals were bridged in one spot each (4, head; 5, base).
- Fingers are missing from the photographs at the very end, so roughly the last 3 to 4 mm of bone at the lowest part of the middle, ring and little fingers is CT only.
- Scaphoid and lunate: back edges sit up to 1.7 and 2.5 mm inside the CT bone in places.
- Metacarpals 1 to 3 may be 0.6 to 0.9 mm thick at the base, finger bones up to about 0.45 mm all round. Not corrected.
- Small notches about 1 mm deep: back of the base of metacarpal 2, edge of the base of the thumb's distal phalanx.
- Sesamoids at the index and little finger are visible on the CT and not built.
- The fingers are bent as the donor's were. This is not a flat hand.
- The live pilot has none of these bones, so there is no side-by-side picture.
- Nobody with anatomy training has looked at these bones yet.

## Result: skull, 2026-12-25
- **Bones:** 25 pieces, female donor, both sides as scanned: 21 skull bones, the jaw with its teeth, and the hyoid in three. Built by hand in stages, with a stop at every checkpoint.
- **Source:** surfaces from the CT. The photographs helped find the vault sutures and check outlines.
- **Mesh checks:** all pass. Closed, no face crossing another, no overlap in 300 pairs, all 23 checked openings open. 120,970 triangles, 564 KB compressed.
- **Its own check:** `skullqa.py`. A skull bone may have tunnels and a temporal may have a separate styloid, but only as many as `skull.json` records. `qa.py` and its rule for other regions are unchanged.
- **Stage 5, crossings:** 23 pairs cleared. In the ethmoid and left maxilla, smoothing had caused 53 more in the full surface; 65 points went back to where the scan has them. `mend.py` then holds those spots still while simplifying.
- **Stage 5, canals:** six are now cut to the CT's own edge: right condylar, right hypoglossal, both foramina spinosa, both infraorbital.
- **Size:** 141.5 mm wide, 160.9 mm tall, 190.4 mm long, as the head lay. No reference used.

- **Frozen:** 2026-12-25 as `own-skull.d5f8e5aac8.glb`, approved by Mathew at 120,970 triangles with no decimation. The app copy of 80,000 triangles is a later task.

| Narrowest width, mm | CT | Before stage 5 | Frozen |
|---|---|---|---|
| Condylar, right | 1.4 | 0.7 | 1.0 |
| Infraorbital, right | 0.6 | closed | 0.6 |
| Infraorbital, left | 0.7 | closed | 0.7 |
| Foramen spinosum, right (400 HU) | 1.4 | 0.5 | 1.7 |
| Foramen spinosum, left (400 HU) | 0.9 | closed | 1.1 |
| Hypoglossal, right | 3.1 | 2.4 | 3.0 |

An earlier check called the two left ones open. It had measured the open space beside them. The new one has to stay inside the canal the CT shows.

## Known limits: skull
- **Donor variant:** one 59-year-old woman. No upper teeth, 7 lower teeth. Both foramina spinosa open sideways into the gap beside the temporal bone; a wall too thin for the scan cannot be ruled out. Each styloid's lower part is a separate piece.
- **Tier C, whole bone:** ethmoid, both lacrimals, both inferior conchae, vomer. **Edges only:** both palatines.
- **Drawn walls:** parts of the orbits, nose and maxillary sinuses are too thin for the scan. Drawn 1 mm thick. Never teach that thickness.
- **Drawn seams:** most seams of the face, and the fused spheno-occipital joint, are drawn, not seen.
- **Holes that are not anatomy:** ethmoid 58 tunnels, sphenoid 31, maxillae 16 and 9. Only the named openings are checked as real.
- **Canal widths:** the infraorbital canals are 0.6 and 0.7 mm at the narrowest, because the scan blurs them. Never teach the width. The left one has no visible wall for about 2 mm where it crosses the sinus.
- **Known flaws, frozen in:** a hole of a few mm in the left orbit's inner wall, slits in both orbit floors, part of the left sphenoid sinus's front wall, a 3 mm flake of the right palatine.
- Mastoid air cells and marrow are filled. The pterygoid canals are not built.
- Nobody with anatomy training has looked at these bones yet.

## Result: patella, 2026-12-25
- **Bones:** 1, the right kneecap, frozen as `own-patella.4584936f09.glb`. Volume, seeds and labels are those of the frozen thigh and knee, where it was already marked as a neighbour. It takes the same rigid move as the femur.
- **Time:** 8 minutes by the clock, scripting and machine time included.
- **Traced, not Tier C.** Two-thirds rule: spread points evenly over the surface and count those where the scan shows the edge. Two-thirds or more is traced, less is drawn and Tier C. Here the CT shows it at 88% of 600 points. Nearly all the rest lie behind the apex.
- **Thin wall:** behind the apex the wall fades to 40 to 250 HU between marrow and fat. Two hand-set boxes take the surface at 130 and 20 HU there (`thinWall` in `patella.json`).
- **Fixed before the freeze:** false pits behind the apex. The mesh checks passed with them: CT overlays and renders showed them.
- **Mesh checks:** all pass, also against the frozen femur, tibia and fibula. Closest gaps 1.64 mm to the femur, 23.1 mm to the tibia, 72.8 mm to the fibula. 4,000 triangles, 20 KB compressed, so no app copy is needed.
- **Place:** centre at 19.8, 384.5, 38.2 mm in the leg frame and -92.9, -908.2, -5.6 mm in the body frame (mean of the mesh corners).
- **Photographs:** a shape check only. Fitted on its own, the outline lies 0.26 to 0.31 mm from the photographed edge at the front, top and outer side.
- **Threshold:** 200 or 300 HU instead of 250 moves the surface 0.12 to 0.13 mm on average, 0.5 mm or less for 99 in 100 points, measured along rays. No 250 HU edge within 2 mm: 9.5% of points.
- **Size:** 46.4 mm high, 45.8 mm wide, 24.0 mm thick along its own axes. No reference used: the repo has no sourced values.
- Pictures: `renders/4584936f09/` and `patella/pics/` in the cache (`seated.png`, `knee.png`).

## Known limits: patella
- Behind the apex the surface is uncertain by about 1 mm. The photographs cannot help: marrow and fat pad have the same colour. Never teach that wall's thickness.
- A pale band, 1.6 mm thick at the median, covers the joint side in the photographs but lies inside the CT bone outline. A reviewer must say what it is. The knee cartilage test has the same open question.
- Small spurs at the upper front edge and a thin forked tip at the medial edge are kept as scanned.
- The knee lay within about 3 degrees of straight, unloaded. Do not teach patellar height or tilt from it.
- Cartilage is not built. The full skeleton and the light body hold it since the rebuild of 2026-12-25.
- Nobody with anatomy training has looked at this bone yet.

## Result: rib cartilage, 2026-12-25
- **Pieces:** right costal cartilages 1 to 10, frozen as `own-rib-cartilage.4452ca82cc.glb`, in the frame of the frozen ribs. 13,998 triangles, 78 KB compressed. For the body view only, so the sternum does not float. Never a question or an answer.
- **Source:** CT slices 1300 to 1650 for the shape, photographs avf1300a to avf1650a as the second source. Photographs 1490 to 1498 cannot be used: 1493 to 1497 are blank files and the rest show ice. They cross cartilages 6, 7 and 8.
- **4, 6 and 7 are treated as Tier C too** (Mathew, 2026-12-25). The frozen record still calls them traced; the tier is set in `light.py` and `tools/anatomy/own.mjs`.
- **Tier, two-thirds rule on both sources:** traced needs two thirds of 600 points on the CT and on the photographs. This is stricter than the patella, which was scored on the CT alone. By the CT alone all ten would be traced (89% or more).

| Cartilage | CT % | Photographs % | Call | Gap to rib, mm | Front end meets | Gap there, mm |
|---|---|---|---|---|---|---|
| 1 | 89 | 40 | drawn, Tier C | 0.18 | manubrium | 0.26 |
| 2 | 91 | 80 | traced | 0.31 | sternal body | 0.43 |
| 3 | 93 | 86 | traced | 0.42 | sternal body | 0.23 |
| 4 | 96 | 73 | traced | 0.26 | sternal body | 0.28 |
| 5 | 96 | 83 | traced | 0.37 | sternal body | 0.46 |
| 6 | 97 | 76 | traced | 0.33 | sternal body | 0.29 |
| 7 | 97 | 72 | traced | 0.35 | sternal body | 0.30 |
| 8 | 98 | 58 | drawn, Tier C | 0.11 | cartilage 7 | 0.45 |
| 9 | 97 | 59 | drawn, Tier C | 0.26 | cartilage 8 | 0.94 |
| 10 | 98 | 48 | drawn, Tier C | 0.32 | cartilage 9 | 0.59 |

- **Gaps** are closest points. Over the facing ends the middle gap is 0.6 to 1.8 mm. They are set by the build (0.5 mm clearance), not seen.
- **Photograph score, read with care:** the detector was corrected while it was being tested. With the version before the last, all ten were drawn (44 to 62%). The last version drops thin fringes, bridges calcified spots up to 1 mm, reads the nearest photograph without blending, and lets each piece move further to fit (0.8 to 4.8 mm). A control edge 12 mm away scores 6 to 16%. Cartilages 4, 6 and 7 pass by 5 to 9 points only.
- **Mesh checks:** all pass. Closed, one piece each, no self-crossing, no overlap with the ribs, sternum or collar bone, or with each other. Read back from the frozen file with the same result. In the body frame the right side cuts into none of her bones.
- **Sternum:** cartilages 1 to 7 are each within 0.5 mm of their rib and of the sternum, so it no longer floats.
- **Light body, estimate only:** 990 triangles a side, 1,980 for both. 37,596 becomes 39,576 of 40,000. About 6 KB on 152 KB, and 2 more draw calls. Shape loss 0.5 mm on average, 2.9 mm at worst. That estimate came true in the rebuild of 2026-12-25: `specs/full-skeleton-view.md` section 16.
- Pictures: `renders/own-rib-cartilage.4452ca82cc/` in the cache (`chest-front.png`, `sternum-close.png`, `body.png`).

## Known limits: rib cartilage
- **The mirrored left side does not fit as it is.** The sternum leans, so left cartilages 1 and 3 to 7 cut into it by 0.7 to 4.5 mm, and left 7 and 8 cross right 7 and 8 at the midline by up to 2.5 mm. `light.py` trims them for the light body (`trim`). Numbers in `rib-cartilage-body.json`.
- Never teach thickness, edges or joints from these pieces, traced ones included.
- The borders 6/7 and 7/8 are partly placed by hand, because the cartilages touch there.
- Cartilage 8 runs up beside the xiphoid, higher than usual. This is the donor, not a rule.
- Calcified spots are counted as cartilage. So is bright bone-like tissue just past the frozen end of rib 10.
- Nobody with anatomy training has looked at these pieces yet.

## Result: lane merge, overlap check, 2026-12-24
- **Tested:** the five lane A bones against the 14 ribs and sternum bones, 70 pairs, same donor. No overlap and no crossing triangles.
- **Closest gaps:** clavicle to manubrium 3.6 mm, clavicle to rib 1 6.4 mm, scapula to rib 2 6.7 mm. Outlines from both lanes lie on their bones in the same six CT slices.
- **Frames differ:** the frozen arm files carry the frozen femur's rigid move (about 31 degrees of turn), the frozen ribs only a shift. Shown together as they are, they do not line up. Undo both moves first, as this check did.
- **Not tested:** the spine against ribs or shoulder. It is the male donor, so a gap or overlap would mean nothing.
- Renders: `renders/merge-girdle/` in the cache.

## Whole skeleton, 2026-12-25
- `step.sh pelvis-hip assemble.py` puts copies of all frozen files into one body frame, checks gaps, overlaps and the fit to the raw scan, and writes `assembly.json`. It needs the thigh's cached femur (`thigh.py`). It stops if a frozen file's hash is wrong.
- `step.sh pelvis-hip assemble.py render body` draws the last run. Also `upper`. Copies and pictures go to `assembly/` in the cache.
- Results and blockers: `specs/full-skeleton-view.md` section 13.
- `step.sh pelvis-hip light.py` then builds the light body: mirrored left side, simplified bones, one packed GLB. All bones are hers, C1 to V6 included: `light-body-next.json` here, the GLB in `assembly/next/` in the cache. Results: section 41 of the same spec. `light.py render` draws the last run.
- `light-body.json` and `assembly/light-body.*` belong to the last body that passed the phone test. The build only reads them, to stop if a region would lose more detail. To rebuild that one, use `light.py` from commit e0db3e0.
- V1 to V6 (`own-lumbar`) were built by scripts in the cache's `lumbar/` folder, not here. Read `lumbar/stage5/REPORT.md` there first.
- Her T12 (`own-t12`, 2026-12-29) was built the same way, in `lumbar/t12/` in the cache. Read `REPORT.md` there.
- Her T11 (`own-t11`, 2026-12-29) was built the same way, in `lumbar/t11/`. Read `REPORT.md` there. Keep `halfWidthMm` at 7 or less: the wider box used for T12 pushes the front of a narrow body past its wall.
- Her T10 (`own-t10`, 2026-12-29) was built the same way, in `lumbar/t10/`. Read `REPORT.md` there.
- Her T9 (`own-t9`, 2026-12-29) was built the same way, in `lumbar/t9/`. Read `REPORT.md` there. For T8, start from `seeds.py` and `t9b.py` there, with new seeds. Its slices 1376 to 1480 already show T8.
- The heads of right ribs 6 to 9 were rebuilt on 2026-12-29 with `ribs.py` and new markers in `ribs-sternum.json`. Frozen file in use since 2026-12-31: `own-ribs-sternum.c0c1826395.glb`, with ribs 1 and 2 corrected (`xfer/scripts/ribscore12.py`). Before it: `own-ribs-sternum.2102888386.glb`. It replaced two files of the same day: `bc25bff32e` left out the back of the neck of ribs 6 and 7, and `341e5e8cc8` still held about 3 mm of T5 in rib 6. `assembly.json` and the light body still use `9816f1b494`: running `assemble.py` now picks up the new one. Pictures and checks: `lumbar/xfer/` in the cache (`heads.sh`, `ribcmp.py`, `ribscore.py`).
- Her T8 (`own-t8`, 2026-12-29) was first stopped, because the old right rib 9 held its lower right corner (`lumbar/t8/REPORT.md`). It was then built against the corrected ribs, in `lumbar/up/t8/` in the cache. `lumbar/up/` holds one script set for T8 and up: `up/<bone>/seeds.py`, `up/mkcfg.py`, then `up/run.sh <bone>` with `build.py`, `check.py`, `score.py`, `shots.py`, `freeze.py` (dry run) and `freeze.py --go`.
- Her T7 (`own-t7`, 2026-12-29): `lumbar/up/t7/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T8 by `lumbar/xfer/scripts/xferup.py`.
- Her T6 (`own-t6`, 2026-12-29): `lumbar/up/t6/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T7 by `lumbar/xfer/scripts/xferup.py`.
- Her T5 (`own-t5`, 2026-12-29): `lumbar/up/t5/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T6 by `lumbar/xfer/scripts/xferup.py`.
- Her T4 (`own-t4`, 2026-12-31): `lumbar/up/t4/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T5 by `lumbar/xfer/scripts/xferup.py`. The first freeze (`9372e93e45`) is superseded, do not use it: the marker spread gave the front wall of the right side process to rib 4. Look at close-ups of both side process tips before each freeze, the score misses this.
- Her T3 (`own-t3`, 2026-12-31): `lumbar/up/t3/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T4 by `lumbar/xfer/scripts/xferup.py`.
- Her T2 (`own-t2`, 2026-12-31): `lumbar/up/t2/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T3 by `lumbar/xfer/scripts/xferup.py`.
- Her T1 (`own-t1`, 2026-12-31): `lumbar/up/t1/`, with `up/all.sh`, `up/addbone.py` and markers carried up from T2 by `lumbar/xfer/scripts/xferup.py`.
- Her neck (`own-c7`, 2026-12-31, and the bones above it): `lumbar/neck/` in the cache, one marker file for all seven, `neck/seeds.py`. Per bone: `neck/go.sh <bone>` (build and mesh checks), `neck/tips.sh` (close-ups of both side processes, look at them), `neck/rate.sh <bone>` (scores and a dry freeze), `neck/freeze.sh <bone>`. Each needs the bone below it frozen first. The artery holes make the Euler number -4, not 0.
- T1, T2, T5 and T8 were frozen again on 2026-12-31 (spec section 33). Do not use the files in the cache's `superseded/`. After any freeze run `up/run.sh t1 pairs.py`: it checks every frozen vertebra against its neighbours above and below and the right ribs.
