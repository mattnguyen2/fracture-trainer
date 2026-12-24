# Own model: spine, 2026-12-23

QA: PASS
Slowest bone: C1, 6 min
Blocker: none

- **Bones:** 24, C1 to L5, from the Visible Human male. His skull, ribs, sacrum and hip bones are only marked as neighbours. Frozen as `own-spine.806fcc3b82.glb`, 76,000 triangles, 386 KB compressed.
- **Checks:** closed, one piece, no self-crossing, no overlap (39 near pairs tested, closest gap 0.17 mm, T8 to T9), correct side by scan header and organs. Mesh outlines were drawn on 20 CT slices, and all 26 render sheets were looked at.
- **Time:** 59 min by the clock for all 24. Only the total was timed, so the time per bone is an estimate: C1 and L5 6, T6 5, C7 and T7 4, T2 to T5, T10 and L2 3 each, the rest 2 or less.
- **Size variants:** none judged, no reference used. C2 to L5 is 618 mm along the scan table.
- **Source faults:** NLM file 1260 is a copy of 1259, so that slice is interpolated (C6, C7). File 1295 is stored 7.5 mm to one side and was moved back (T1, T2).
- **Known flaws, found after the freeze and left alone:** a few mm of T6's left upper facet are given to T5 (Tier C proposed for both). T2 has notched transverse process tips. T6 has a pit in the left pedicle and a split left tip.
- **Limits:** C3's right artery hole is open at the front (wall too thin for the scan). Arm streaks blur T6 to L1. He is a different donor from the female leg and pelvis, so never join them as one body.
- **Shared scripts:** `export.py` takes an optional file name pattern, `render.py` has colours for the vertebrae. Other regions' output does not change.
- **Still to do after the lanes are merged:** overlap check against ribs-sternum and shoulder-arm. The pilot has none of these bones, so there was nothing to compare.

For a person to look at:
1. T5 and T6, left facet joint: is Tier C right, or should they be rebuilt? (`13-t5.png`, `14-t6.png`)
2. C1: the ridges on the right upper joint rim, and the 2 mm gap in the right transverse process (`02-c1.png`).
3. Rough lower facets: L1 and L5 left, T12 right, T9 left (`21-l1.png`, `25-l5.png`, `20-t12.png`, `17-t9.png`).

Renders: /Users/mathewnguyen/Desktop/fracturely-own-model-cache/renders/806fcc3b82/
