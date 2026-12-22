# Own-model thigh and knee, 2026-12-22

QA: PASS
Slowest bone: femur, 12 min
Blocker: none

- **Bones:** whole right femur (425.6 mm) and the upper 90 mm of the tibia, cut from our own frozen leg. Frozen as `own-thigh-knee.804d8005bb.glb`, 17,998 triangles, 80 KB compressed.
- **Checks:** closed, one piece, no self-crossing, right side, no overlap with each other or the frozen tibia and fibula. Closest gaps 1.28 mm, femur to tibia, and 0.57 mm, tibia to fibula.
- **Time:** 13 min by the clock for both (01:54 to 02:07). Shares are estimates: femur 12, proximal tibia 1. They were worked in the same pass, so start and end were not logged per bone.
- **Size variants:** none recorded. No reference used: the repo has no sourced femur sizes, so size was not judged.
- **Scan seam:** the femur crosses two scan series, and the body lay about 7 mm further over in the upper one. One rigid slide and roll joins them. CT overlays show no step.
- **Fixed before the freeze:** a false pit at the head-neck junction, tendon calcium stuck to the greater trochanter, and one dangling triangle.
- **Limits:** up to 1 mm of length may be missing at the seam. A small tilt there cannot be ruled out; 1 degree would move the head about 2.5 mm. The hip end has coarser pixels.
- **Shared scripts:** `render.py` gained two colours. `render-sheet.py` draws the femur taller and skips an empty pilot comparison (the pilot has no femur).
- **Tests:** `npm test` and `npm run check:launch` pass.

**For a person to look at**
1. Head-neck junction, top and back: does it look natural? The wall there is too thin to see fully, so the surface is uncertain by 1 to 2 mm.
2. Rough edges on both trochanters: normal for her age, or should they be smoothed for teaching?
3. The patella is in no queued region. Should it get its own row?
4. Provide sourced female femur sizes, so size can be judged.

Renders: `/Users/mathewnguyen/Desktop/fracturely-own-model-cache/renders/804d8005bb/` (01 together, 01b both, 02 femur, 03 proximal tibia)
