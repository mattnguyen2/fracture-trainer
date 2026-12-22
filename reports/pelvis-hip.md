# Own-model pelvis, sacrum and proximal femur, 2026-12-22

QA: PASS
Slowest bone: sacrum, 27 min
Blocker: none

- **Bones:** right and left hip bones (both from the scan, neither mirrored), sacrum, coccyx, and the upper 140 mm of our own frozen right femur. Frozen as `own-pelvis-hip.48c58511a6.glb`, 52,998 triangles, 236 KB compressed.
- **Checks:** closed, one piece, no self-crossing, right side, no overlap with each other or the frozen femur and tibia. Closest gap 0.15 mm, right hip bone to sacrum. Sacral canal and nerve holes are open.
- **Time:** 40 min by the clock for all five (02:14 to 02:54). Shares are estimates: sacrum 27, right hip bone 5, left hip bone 4, coccyx 2, proximal femur 2. They were worked in the same passes, not logged per bone.
- **Size variants:** none recorded. No reference used, so size was not judged. Hip bones 223.5 and 225.1 mm tall, socket 52.0 mm, pelvis 266.5 mm wide.
- **Fixed before the freeze:** a hollow sacrum (its wall is too thin for the scan) and a false bone bridge in the canal.
- **Limits:** about 1 in 5 sacrum and 3 in 10 coccyx surface points have no clear bone edge in the scan. The sacrum surface there follows a faint wall between hand-set marks and may sit about 0.5 mm deep.
- **Pose:** the pelvis follows the frozen right leg, so it is turned about 30 degrees and tilted. Pictures turn the camera, not the bones.
- **Shared scripts, additions only:** `export.py` side per bone, `render.py` five colours, `render-sheet.py` camera turn and view labels. The pilot has none of these bones.
- **Clean room note:** after the freeze, `render-sheet.py` briefly loaded the ankle pilot comparison file by mistake, then crashed. No mesh changed after that, and it is now guarded.
- **Tests:** `npm test` and `npm run check:launch` pass.

**For a person to look at**
1. Left sacroiliac joint, back lower corner: a bony spur is given to the hip bone. Its line with the sacrum fades for about 4 mm.
2. Sacrum: the left S4 nerve hole is an open notch. Real, or bone too thin to show?
3. Should the pelvis get a level standing pose before it is taught from? Sourced female pelvis sizes are also needed.

Renders: `/Users/mathewnguyen/Desktop/fracturely-own-model-cache/renders/48c58511a6/` (01 together, 01b all, 02 right hip, 03 left hip, 04 sacrum, 05 coccyx, 06 femur)
