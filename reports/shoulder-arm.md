# shoulder-arm, 2026-12-23

QA: PASS
Slowest bone: humerus, 18 min
Blocker: none

- **Bones built:** right clavicle, scapula and whole humerus. Frozen file `own-shoulder-arm.c317abb76e.glb`, 36,000 triangles, 157 KB compressed.
- **Checks:** closed, one piece, no self-crossing, no overlap, right side. Closest gaps 1.16 mm (scapula to humerus) and 1.73 mm (clavicle to scapula). `npm test` and `check:launch` pass.
- **Still to do after the merge:** overlap against ribs, sternum and spine, which the other lane is building.
- **Time:** 28 min for all three, counting 03:04 to 03:14 on 2026-12-22. Shares are estimates: humerus 18, scapula 7, clavicle 3.
- **Humerus, two sources:** the CT cuts off the outer elbow, so the lower end comes from NLM's photographs, fitted to the CT edge (mean 0.51 and 0.66 mm).
  About 18 mm above the elbow is a blend, because NLM lost slices there. CT not used in the fit agrees to 0.40 mm on average.
- **Size variants:** none recorded. The repo has no sourced sizes for these bones, so no size was judged ("no reference used").
- **Limits:** humerus length could be out by 1 to 2 mm. The outer elbow has no CT check. Scapular blade thickness is not real.
  Small streak bumps remain on the scapula, and a ledge of up to 1 mm above the elbow hollows.
- **Clean room:** a search of specs/ for published sizes also printed the pilot model's humerus length (anatomy-expert-dossier.md). It was not used, and no pilot file was opened before the freeze.
- **Shared scripts:** `ingest.py` and `export.py` gained photograph support, `render.py` three colours. Other regions are unaffected.
- **Hash lists:** the first session's `ct-sha256-1170.json` and `photo-sha256-1440.json` are still in the cache. The new lists hold the same hashes under the lane's names.
- **Renders:** `~/Desktop/fracturely-own-model-cache/renders/c317abb76e/` (01 to 04).
- **A person should look at:** the elbow end of the humerus (04), the knob and flakes at the acromion, and the lower scapular blade (03).
