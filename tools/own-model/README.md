# Own bone models from NLM Visible Human data

Builds our own bone meshes from the original CT slices (specs/own-3d-model.md). Experiment: right distal tibia, distal fibula and talus.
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

- **Data, not code:** thresholds, seed points, cut surfaces, node names and pose are in `ankle.json`.
- **Cache:** `~/Desktop/fracturely-own-model-cache` (or `OWN_MODEL_CACHE`). Steps are stored by a hash of code, settings and input, so only
  what changed is rebuilt. CT, masks, meshes and renders stay there, never in git.
- **Tools:** Python, VTK, SimpleITK and scipy as bundled in 3D Slicer 5.12.4. No trained model. Blender was downloaded but not needed.
- **Clean room:** nothing before `after-freeze.mjs` opens an Open3DModel or Z-Anatomy file. Do not change a mesh to match the comparison picture.

## How separation works
Joint gaps are thin dark sheets, so a Hessian filter finds and removes them. What is left is eroded to one core per bone, each core is
named by a seed point, and a watershed grows it back to its joint line. Where two bones truly touch, a cut surface is placed by hand:
one was needed, a sphere through 21 joint-line points between talus and navicular.

## Result, 2026-12-21
- **Time, separation and cleanup:** 12 minutes for all three bones together, about 2 of them unattended machine time. By share of the
  problems met, roughly 9 for the talus and 1 to 2 each for tibia and fibula (split estimated, only the total was timed).
- **Mesh checks:** all pass. Closed, one piece, no self-crossing, no overlap, right side. 12,000 triangles, 57 KB compressed.
- **Size check: 3 of 8 miss.** Talus length 57.3, width 43.7 and height 34.6 mm are 2.5 to 4 SD above the female means, but near the male ones
  (56.1, 43.3, 32.3; Gualdi-Russo 2007). Scale is not the cause: CT outlines match NLM's photographs, and her heel bone is large too.
- **Threshold:** 200 or 300 HU instead of 250 moves the talus surface 0.13 to 0.19 mm on average, 0.9 mm at most.

## Known limits
- Under the talar head the bones touch and CT shows no gap. That edge follows the fitted sphere, not a visible surface.
- Tibia and fibula come within 0.04 mm in the notch, as scanned.
- Standing pose rests on one figure (neck 21 degrees below horizontal) known only from a search summary. Get a second source.
- Not done from section 8 of the spec: a second talus from the photographs, the tap test, and a look by a med student.
