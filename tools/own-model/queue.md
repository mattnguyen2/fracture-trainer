# Own-model region queue

Read and updated by `run-regions.sh`. Runs top to bottom, one fresh session per `pending` row. Only the script changes a status, and only after its checks pass.
Status is `done`, `pending` or `gated`. The loop stops at the first gated row. `wrist-hand` and `skull` are also refused by name in the script, so
changing their status here does not let them run unattended.

| # | Region | Status | Scope | Commit |
|---|---|---|---|---|
| 0 | ankle | done | Right distal tibia, distal fibula, talus | d141c21 |
| 0 | hindfoot | done | Right calcaneus, navicular, cuboid, three cuneiforms | 5841b0a |
| 1 | forefoot | done | Right metatarsals, toe phalanges and sesamoids. Completes the foot | 8dc6df7 |
| 2 | leg | done | Right tibia and fibula, full shafts | 190758f |
| 3 | thigh-knee | done | Right femur, with the proximal tibia plateau region | e9fb75b |
| 4 | pelvis-hip | done | Pelvis, sacrum and proximal femur | 2fcb778 |
| 5 | shoulder-arm | done | Right clavicle, scapula and humerus | c46efbc |
| 6 | elbow-forearm | done | Right radius and ulna. The female CT is cut off at the elbow, so this may need her photographs | e784895 |
| 7 | spine | done | Use the Visible Human MALE: the female donor has six lumbar vertebrae | 84ca844 |
| 8 | ribs-sternum | done | Ribs and sternum | 468547b |
| 9 | wrist-hand | done | Right carpals, metacarpals, phalanges and thumb sesamoids. Built supervised, not by the loop | 9fac845 |
| 10 | skull | done | 21 skull bones, jaw and hyoid. Most face seams are drawn, not seen. Built supervised, not by the loop | freeze `d5f8e5aac8` |

Already recorded, not redone: content license and own-model defaults (9ebcece), size variants in games (ddd7849).

Decided by Mathew, 2026-12-24:
- **Tier C accepted:** T5, T6 (`spine`) and rib 11 (`ribs-sternum`). Explore only, not rebuilt.
- **Elbow gap accepted:** 1 to 2 mm too wide (`shoulder-arm` to `elbow-forearm`). The humerus is not rebuilt.
- **Lanes:** keep both worktrees, `queue-lane-a.md` and `queue-lane-b.md` until preview-own-ankle is pushed to main.

Supervised build, approved by Mathew, 2026-12-24:
- **`wrist-hand`:** built by hand in stages, with Mathew awake and a stop at every checkpoint. Frozen 2026-12-24 as `own-wrist-hand.f8a9030703.glb`. Checkpoint 4 accepted by Mathew the same day. `run-regions.sh` still refuses it by name. Do not build it again.
- **`skull`:** supervised build, plan approved by Mathew 2026-12-24, with a stop at every checkpoint. Frozen 2026-12-25 as `own-skull.d5f8e5aac8.glb`, approved by Mathew. `run-regions.sh` still refuses it by name. Do not build it again.
