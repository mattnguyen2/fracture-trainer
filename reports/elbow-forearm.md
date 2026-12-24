# elbow-forearm, 2026-12-23

QA: PASS
Slowest bone: radius, 14 min
Blocker: none

- **Bones built:** whole right radius and ulna. Frozen file `own-elbow-forearm.d3b744cbd4.glb`, 16,000 triangles, 71 KB compressed.
- **Checks:** closed, one piece, no self-crossing, no overlap, right side. Closest gap 0.67 mm (radius to ulna). Also tested against the frozen humerus and hip bone. `npm test` and `check:launch` pass.
- **Still to do after the merge:** overlap against ribs, sternum and spine, which the other lane is building.
- **Time:** 27 min by the clock for both up to the freeze. Only the total was timed. Shares are estimates: radius 14, ulna 13.
- **Two sources:** the CT cuts off the upper outer forearm, so both upper ends come from NLM's photographs. Each bone was fitted on its own as one rigid piece to the CT edge (mean 0.62 and 0.80 mm).
  The humerus's own fit could not be reused: the forearm lay about 5 degrees differently at the elbow in the two sources.
- **Decision for Mathew, elbow gap 1 to 2 mm too wide:** 3.8 mm (ulna) and 5.0 mm (radius) to the humerus, against 2.7 and 2.9 mm in the photographs. The likely cause is the frozen humerus,
  whose lower end fits the CT best about 1 to 1.5 mm further down. It was not touched. Rebuild it before showing elbow and arm together, or accept the gap.
- **Size variants:** none recorded. The repo has no sourced sizes for these bones, so no size was judged ("no reference used"). Radius 217.4 mm, ulna 235.5 mm long.
- **Limits:** the outer side of both upper ends has no CT check. Marks and brightness limits were set by eye. A strip of ligament on the ulna was cut away by hand.
  A 1 mm ridge in the radius notch at the wrist may not be real.
- **Shared scripts:** `render.py` gained two colours. `ingest.py` was not changed. The photo hash list covers 1501 to 1800, more than was used (1522 to 1692).
- **Renders:** `~/Desktop/fracturely-own-model-cache/renders/d3b744cbd4/` (01, 01b, 02, 03).
- **A person should look at:** the elbow gap (01), the coronoid and notch of the ulna (03), the biceps tuberosity and the wrist end of the radius (02).
