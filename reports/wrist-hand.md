# wrist-hand, 2026-12-24

QA: PASS
Slowest bone: not timed singly; the slowest stage was the 8 carpals, 17 min
Blocker: none

Status: frozen as `own-wrist-hand.f8a9030703.glb`, 70,394 triangles, 362 KB compressed. 29 right bones: 8 carpals, 5 metacarpals, 14 phalanges, 2 thumb sesamoids. Built under supervision; Mathew accepted checkpoints 1 to 3 with the flaws logged below.
Source-checked · Not expert-reviewed. Experiment, not shipped. Courtesy of the U.S. National Library of Medicine. Made from NLM data; does not reflect the most current or accurate data available from NLM.

- **Checks:** all 29 closed, one piece, no self-crossing, no overlap with each other or the frozen radius, ulna, hip bone and proximal femur, right side, fingers in order. Closest to the hip bone: pisiform, 31.3 mm. Finger bones stay at least 28 mm inside the scan circle and 3.5 mm inside the cropped box. The frozen file was read back and matches the accepted meshes. `npm test` 428 passed, 7 skipped (the launch checks, run on their own); `check:launch` 7 passed.
- **Tier C, edge only (decided by Mathew, 2026-12-24):** the trapezoid's edge toward metacarpal 2, and the same edge of metacarpal 2. Neither source shows the whole joint line.
- **Tier C, one joint surface (decided by Mathew, 2026-12-24):** the little finger's end joint, on its middle and distal phalanx. The CT shows a gap over about 5% of it, the photographs only a wide dark patch on their last two slices.
- **Time:** 47 min by the clock before the freeze: data check 5, carpals 17, metacarpals 12, phalanges and sesamoids 13. Waits for a decision are not counted.
- **Drawn, not seen on the CT:**
  - Trapezoid to metacarpal 2: joint line at the back of the hand, and its continuation down the trapezoid's outer wall toward the capitate. Drawn by eye.
  - Metacarpal 4 head, palm side, CT 1786: 0.150 ml bridged. Wall too thin for the CT; photographs 1794 to 1798 show solid bone.
  - Metacarpal 5 base, back, CT 1750: 0.015 ml bridged. Photographs 1756 to 1758 show solid bone.
  - Finger joints: each of the 9 joints between phalanges is cut along a surface through points set by hand on lengthwise CT sections, then moved (0.2 to 0.3 mm on average, at most 1.0) to the dark gap, or to the middle of the bright band where the CT shows no gap. Share of each joint where the CT shows a gap: thumb 61%; index 59% middle joint, 73% end joint; middle finger 52%, 45%; ring 28%, 3%; little 7%, 5%. So the ring end joint and both little finger joints are drawn on the CT. The photographs show a joint at all nine.
- **Joints against the photographs:** outlines shifted only, one shift per joint. They line up at the middle joints of all four fingers and the end joints of index, middle and ring. The thumb was placed partly by eye. The little finger's end joint is the weakest: the photographs show it only on their last two slices, as a wide dark patch, and the outline was placed partly by eye.
- **CT only:** fingers are missing from the photographs below about 1839 (middle, little) and 1844 (ring). That is roughly the last 3 to 4 mm of bone on the back of those fingers' lower ends.
- **Thumb sesamoids:** both built, both sources show them; their borders are soft in the photographs. Seen on the CT and not built: one at the index (CT 1778) and one at the little finger (CT 1792) metacarpal heads.
- **Finger bones may be slightly thick:** their surface sits on the CT's 250 HU edge, which the elbow showed can lie about 0.45 mm outside dense bone. Not corrected.
- **Thumb end phalanx:** a notch about 1 mm deep at the edge of its base (CT 1787), where the joint runs almost flat within one slice.
- **Scaphoid and lunate back edges:** they sit inside the CT bone in places, up to about 1.5 mm by eye at CT 1720. Measured with CT blur taken off: scaphoid mean -0.07, 95th 0.75, max 1.7 mm; lunate mean 0.22, 95th 0.9, max 2.5 mm. About 3% of points are over 1 mm. On 16% of the lunate's points no CT edge was found.
- **Metacarpal 2 base:** a sliver of its back edge, about 1 mm deep, is still missing (CT 1730, photograph 1738). It is inside the Tier C edge.
- **Metacarpals 1 to 3 may be slightly thick:** the photographed base outline sits a median 0.6 to 0.9 mm inside the CT-built surface (95th 2.2 to 3.4 mm). Likely mostly CT blur around dense bone, partly the photo outline leaving out dark cortex; the two were not separated.
- **Lengths, no reference used:** metacarpals 1 to 5: 45.1, 67.9, 65.7, 56.3, 51.8 mm. Phalanges, proximal, middle, end: thumb 31.3, 22.6; index 41.5, 24.8, 18.1; middle 45.6, 30.2, 16.9; ring 42.5, 29.4, 17.4; little 35.8, 21.0, 16.5 mm. Sesamoids 6.6 (ulnar), 8.6 (radial) mm.
- **Renders:** `~/Desktop/fracturely-own-model-cache/renders/wrist-hand-stage2/` and `wrist-hand-stage3/` (outlines on both sources), `renders/f8a9030703/` (every bone from six sides)
- **Shared scripts:** `ingest.py` can fetch extra photographs and checks them against older hash lists. `export.py` lets a region state its own hand-placed counts. `render.py` has colours for the hand.
- **A person should look at:** the little finger's end joint (stage 3, picture 16), the trapezoid and metacarpal 2 edge (07 and 11), the back of the lunate (03), the thumb's distal phalanx base (16).
