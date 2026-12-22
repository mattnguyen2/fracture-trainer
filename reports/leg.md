# Own-model leg, 2026-12-22

QA: PASS
Slowest bone: tibia, 11 min
Blocker: none

- **Bones:** whole right tibia (349.7 mm) and fibula (343.8 mm). Frozen as `own-leg.d1edc9ff15.glb`, 15,000 triangles, 65 KB compressed.
- **Checks:** closed, one piece, no self-crossing, no overlap with each other, the frozen talus or the hindfoot. Right side. Closest gap 0.54 mm.
- **Repeat check:** lower ends match the frozen ankle pieces to 0.53 mm at most. That shows consistency, not accuracy.
- **Time:** 17 min by the clock for both. Shares are estimates: tibia 11, fibula 6. Start and end were not logged per bone, because both were worked in the same passes.
- **Size variants:** none recorded. Three ankle sizes with published values pass. Lengths and upper width: no reference used.
- **Fixed before the freeze:** a strip of tendon on the fibula and a false pit in the plateau. Mesh checks missed both; CT overlays and renders showed them.
- **Limits:** the back outer corner of the lateral plateau is too thin to see fully in this scan. The pose comes from the lower shaft only.
- **Shared scripts:** `ingest.py`, `segment.py`, `export.py` and `render-sheet.py` gained optional settings. Ankle, hindfoot and forefoot checks rerun clean, frozen files unchanged.
- **Tests:** `npm test` and `npm run check:launch` pass.

**For a person to look at**
1. Lateral plateau, back outer corner: does the shape look natural?
2. Fibular head, back inner side: is the 3 mm hook a spur or calcified tendon?
3. Provide a sourced female tibia and fibula length, so size can be judged.

Renders: `/Users/mathewnguyen/Desktop/fracturely-own-model-cache/renders/d1edc9ff15/` (01 together, 01b both, 02 tibia, 03 fibula, 09 beside the pilot)
