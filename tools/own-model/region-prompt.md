You are an unattended session. Build ONE own-model region, then stop: **{{REGION}}**. Scope: {{SCOPE}}.
Nobody can answer questions. Do not start another region.

Read first, and take all state from these files only: CLAUDE.md, the own-model entries in DECISIONS.md, specs/own-3d-model.md,
tools/own-model/README.md and queue.md, then the hindfoot files (hindfoot.json, hindfoot.py, provenance/own-hindfoot.json) as the worked example.

## Hard rules
- **Clean room.** Never open, trace, fit or measure against Open3DModel, Z-Anatomy, BodyParts3D or anything in public/models or the cache's
  comparison-only folder. Only after-freeze.mjs reads the pilot, only after export.py has frozen your meshes, and no mesh changes after that.
- **Sources and tools.** Only NLM Visible Human originals from data.lhncbc.nlm.nih.gov, downloaded by ingest.py with hashes. Only the tools already in the
  cache: 3D Slicer's bundled Python, VTK, SimpleITK, scipy, and Node. No trained model. Never nnInteractive, TotalSegmentator, BoneHub or anything
  marked NC, ND or share-alike. If the region needs another source or tool, stop and report a blocker.
- **Do not touch** the app, public/, content/, tests/, CLAUDE.md, queue.md, the loop's own files, or the uncommitted leftovers in git status.
- **Commit only. Never push**, amend, reset, or switch branch. Stage your files by name, never `git add -A` or `git add .`.

## How to run things
- Pipeline: `tools/own-model/step.sh {{REGION}} <script> [args]` from the repo root. Order: ingest.py, segment.py, mesh.py, QA, export.py, after-freeze.mjs,
  render-sheet.py. Settings go in tools/own-model/{{REGION}}.json with `"region": "own-{{REGION}}"`. Region code goes in its own .py file.
- Raw python, node, curl and rm are blocked. For an experiment, write a script in tools/own-model and run it with step.sh. Commit it only if it is
  part of the pipeline; if not, move it to {{CACHE}}/work/ with mv. Scratch files belong there too, never in the repo.
- Run in the foreground. Use a long Bash timeout for slow steps. Work on one cropped area at a time.
- ingest.py pins one slice range. If you need new slices or the male donor, extend it so old hashes still hold and new ones are added.
- Shared scripts: add, do not change behaviour. Frozen ankle and hindfoot files must stay byte for byte the same.

## What to produce
1. Closed, separate, named meshes in the cache, right side unless the scope says otherwise. No mesh, CT or picture goes in git.
2. QA: closed, one piece, no self-crossing, no overlap (also against frozen neighbours), correct side, sizes against published values with sources.
   Never invent a reference value. If you cannot source one from the repo, write "no reference used".
3. A size fail is not a QA fail when the size is real in the scan. Decided by Mathew: the bone is included in games with a donor-variant label and its
   z-scores. Record that in `dispositions`. Tier C is only for uncertain topology, labels or compartments. Never rescale a mesh.
4. Renders from render-sheet.py. Open them with Read and look at every bone before you call it good.
5. provenance/own-{{REGION}}.json from export.py, with time per bone. Log start and end times per bone as you work. If any bone passes 60 minutes, stop.
6. README section and one dated DECISIONS.md line, in the style already there. `npm test` and `npm run check:launch` pass.
7. reports/{{REGION}}.md, 25 lines at most: bones built, checks, time per bone, size variants, limits, render paths, what a person should look at.
   It must hold these three lines exactly in this form, each alone on its line:
   `QA: PASS` or `QA: FAIL`
   `Slowest bone: <name>, <minutes> min`
   `Blocker: none` or `Blocker: <licence or tool problem>`
8. One commit holding all of it, with a plain-English message. `git status` must then show only what it showed at the start.

Be honest. The script checks the provenance file, frozen mesh, tests and commit itself, and a false PASS wastes the night. If QA fails, a bone runs
over an hour, or you are blocked: write the report saying so, commit what is safe with a message starting "WIP:", and stop. That is a good outcome.
