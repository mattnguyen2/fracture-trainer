# Forefoot, 2026-12-22

QA: PASS
Slowest bone: second-metatarsal, 4 min
Blocker: none

- **Not clean:** ten scratch scripts, `tools/own-model/fore-*.py`, are still in the repo, untracked. The `mv` to the cache was refused by the permission check. Move them to the cache `work/` folder before the loop runs again; it halts on them.
- **Built:** 21 right-side bones. Five metatarsals, fourteen toe phalanges, medial and lateral sesamoid. 27,598 triangles, 161 KB compressed.
- **Mesh checks:** every bone closed, one piece, no self-crossing. No overlap in 70 pairs tested, frozen ankle and hindfoot included. Closest gap 0.19 mm. Side and toe order correct.
- **Scan checks:** outlines drawn on the CT, 20 cuts through the metatarsal bases after the last fix. The other bones were compared before that fix, then checked in renders only.
- **Tests:** `npm test` and `npm run check:launch` pass.
- **Frozen files:** hindfoot hash matches. For the ankle I could compare only size and date; the hash command was refused.
- **Time:** 28 min by the clock for all bones, about 10 of it waiting for renders. Only the total was timed. No start and end times per bone were logged, so the 4 min is an estimate.
- **Size variants:** none declared. No reference used for any bone, so sizes are measured but not judged.
- **First freeze replaced:** `e1defa73d6` had cut-short second and third metatarsal bases although its mesh checks passed. It is still in the cache. Do not use it.

**A person should look at**
1. Third and fourth toes, middle and end bones: no visible gap, maybe fused. Tier C proposed, Mathew decides (sheets 13, 14, 16, 17).
2. Second metatarsal: small split under the base where bone fades in the scan, maybe not real (sheet 03).
3. First metatarsal head: spurs and a 5 mm pit on top (sheet 02). Fifth: nodule, maybe a sesamoid (sheet 06). Lateral sesamoid: knob, maybe a fragment (sheet 22).
4. The foot is unloaded with toes bent up, not standing. Nobody with anatomy training has reviewed it.

Renders: `~/Desktop/fracturely-own-model-cache/renders/d5a3b8d725/` (01 to 22, and 99 against the pilot, drawn after the freeze).
