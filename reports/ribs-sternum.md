# Own model: ribs and sternum, 2026-12-24

QA: PASS
Slowest bone: rib 4, 7 min
Blocker: none

- **Bones:** 14 from the Visible Human female: 12 right ribs, manubrium, and sternal body with the xiphoid fused to it. Left ribs and rib cartilage are not built. Frozen as `own-ribs-sternum.9816f1b494.glb`, 56,400 triangles, 265 KB compressed.
- **Checks:** closed, one piece, no self-crossing, no overlap (closest gap 1.75 mm), correct side. Outlines were drawn on the CT, and all 16 render sheets were looked at.
- **Caught late:** ribs 2 to 6 and 8 had lost up to about 43 mm of their front ends (rib 3) while every mesh check passed. Rebuilt before the freeze. A new check in `ribs.py` now fails on such a loss.
- **Time:** 60 min by the clock for all 14. Only the total was timed, so the time per bone is an estimate: rib 4 7, rib 3 6.5, ribs 1 and 2 5, the rest 4.5 or less. An earlier session (about 19 min) hit a usage limit; its meshes were not used and its time is not counted.
- **Size variants:** none judged, no reference used. Ribs are 137 to 300 mm along the curve, the sternum 187 mm tall.
- **Limits:** front walls of ribs 2 to 6 are fainter than the threshold and may sit up to 1 mm too deep. Rib 3 has a 3 mm notch at its front end. Rib 1's front end is marked by hand. Heads of ribs 6 to 9, 11 and 12 are rough. 18% of the sternal body has no clear edge in the scan.
- **Found after the freeze and left alone:** a thin 3 mm spur at the tubercle of rib 2.
- **Shared scripts:** `render.py` has colours for the new bones. Nothing else changed.
- **Still to do after the lanes are merged:** overlap check against lane A's collar bone and shoulder blade (same donor). The spine is the male donor, so never join it to these ribs. The pilot has none of these bones.

For a person to look at:
1. Rib 11, front end: is the dense 10 mm tip cartilage (left out) or bone? Tier C proposed (`12-rib11.png`).
2. Front ends of ribs 1, 3 and 4 (`02-rib1.png`, `04-rib3.png`, `05-rib4.png`).
3. Sternum: side spurs and the horn at the upper left of the manubrium (`14-manubrium.png`, `15-sternal-body.png`).

Renders: /Users/mathewnguyen/Desktop/fracturely-own-model-cache/renders/9816f1b494/
