# Phone frame rate test: protocol (2026-12-25)

**Status: ready to run, not run.** Mathew runs it. It is the shipping gate in `full-skeleton-view.md` sections 8 and 13.
The pass marks below were fixed before any phone was measured. Do not change them after seeing a result.

## 1. Start

1. On the Mac: `~/Desktop/fracturely-own-model-cache/phone-test/start.sh`. It rebuilds the page from the current files and prints a web address.
2. On the phone, on the same Wi-Fi: open that address in Safari (Chrome on Android). Guest and campus Wi-Fi often block this. If the page does not load, use home Wi-Fi.
3. Phone setup: **Low Power Mode off**, unplugged, not hot, other tabs closed, upright.
4. When finished, press Ctrl+C on the Mac. Until then anyone on that Wi-Fi can open the page and download the meshes.

The page is marked TEST ONLY. It lives in the cache, not in the repo or the app, so it cannot be deployed or linked by accident.

## 2. What is on the page

| Model | Triangles | Parts | Why |
|---|---|---|---|
| 1. Light body | 37,596 | 30 | **Gate.** Opening view, mirrored left side and trimmed ghost included |
| 2. Spine | 76,000 | 24 | **Gate.** Heaviest region that exists |
| 3. Skull master | 120,970 | 25 | Information. Heavier than the 80,000 copy, which is not made yet |
| 4. Everything at once | 424,358 | 108 | Information. Her bones in full detail. The design never draws this |

- It runs the app's own `src/lib/anatomyScene.ts` and three.js: same lights, materials, tap code and pixel ratio cap of 2. The only difference is the zoom limits, 0.08 to 3.6 m for every model, so the body fits.
- The build stops if a triangle count or a source hash is not the recorded one.
- The 3D area is 60% of screen height. The app uses 46% for regions, and the plan is about 64% for the body.

## 3. What to do (about ten minutes)

**Models 1 and 2, the same steps for each:**

1. Tap **Auto run**. Hands off for about 20 seconds. The model turns solid, then faded.
2. **Turn:** one finger, side to side and up and down, 10 seconds without stopping.
3. **Pinch:** two fingers, in close and back out, 10 seconds without stopping.
4. **Tap** 5 different bones. Each should turn blue.
5. Scroll down. If Turn or Pinch says **more**, repeat it until it says PASS or FAIL.
6. Tap **Next model**.

**Models 3 and 4:** Auto run, then turn for 10 seconds.

**Last:** tap **Swap test, 10 rounds**, hands off. Scroll down and **take screenshots of the whole results table**, down to the small print. Reloading the page clears the results.

## 4. The readout

No developer tools are needed. The page times every frame that drew something and shows the result in the table. A finger held still draws nothing, so it cannot raise the score.

- **fps:** average frames per second.
- **% slow:** share of frames that took over 40 ms.
- **worst:** the longest single frame, in ms.
- **Full draw:** time to draw one frame and wait for the graphics chip. It shows differences that the screen's refresh rate hides, and is not a pass mark.

**By eye:** smooth means the bone stays under the finger. Stuttery means it jumps, trails the finger, or freezes and catches up. If your eye and the table disagree, write it down: the table decides the pass, and the disagreement needs a look before shipping.

## 5. Pass marks

| Check | Pass | Source |
|---|---|---|
| Speed in Auto solid, Auto faded, Turn and Pinch | 30 fps or more | Decided 2026-12-24 |
| Stutter, same four | 5% of frames or fewer over 40 ms, none over 100 ms | Builder's choice, set here |
| Tap | Slowest of at least 5 taps is 50 ms or less | `full-skeleton-view.md` section 8 |
| Swap | 10 rounds, 3D view never dropped, no page reload | Same |

- **A phone passes** when models 1 and 2 pass every check and the swap test passes. Models 3 and 4 cannot fail a phone.
- **Any FAIL:** let the phone cool for 2 minutes, then repeat that model twice. Two fails out of three is a fail.
- **Not a valid run:** the page refuses to start if an empty page draws under 55 per second. The usual cause is Low Power Mode.
- **The gate needs both phones.** An iPhone 17 Pro is far faster than a mid-range Android, so its pass says little about the Android. A fail on the iPhone does settle it: stop there.

## 6. Rebuilds owed before the real test

A run today is a **rehearsal** for the light body. The spine, skull and everything-at-once numbers are useful now.

| Owed | State | What it needs |
|---|---|---|
| **Patella in the light body** | Frozen, 4,000 triangles, not included | Add it to `assemble.py` (leg frame) and `light.py` (mirrored on the hip plane), and to the mirrored list in `tests/lightBody.test.ts` |
| **Rib cartilage in the light body** | Frozen 2026-12-25, 13,998 triangles, right side, not included | Add it to the same places (chest frame, mirrored on the chest plane). The mirrored left side cuts into the sternum, so trim it first |
| **Ghost trim** | In today's file: 8 vertebrae left | Runs again inside `light.py`. It must test the patella and cartilage as hers too |
| **Assembly totals** | 424,358 | Rerun `assemble.py` first. With the patella and the right cartilage it becomes 442,356 |

- **It is a tight fit.** The light body must stay under 40,000, so 2,403 triangles are left. The cartilage is estimated at 1,980 for both sides (`tools/own-model/README.md`), which leaves 423 for two kneecaps, about 210 each. If they do not fit, simplify other light bones. Do not raise the limit.
- Order: trim the left cartilage, then `assemble.py`, `light.py`, tests, `start.sh`. The page picks up the new files by itself.
- After the rebuild, only model 1 and the swap test must be repeated, as long as the spine file and the app's scene code have not changed.
- **In the app too:** the unreleased preview being built in the app uses today's light body, so its body file must be replaced as well.
- **Not owed for this test:** the thigh and knee region with its patella (21,998). The rib cartilage is for the body view only, so the ribs region stays at 56,400.

## 7. What the test settles

| Decision | If both phones pass | If one fails |
|---|---|---|
| **Full skeleton** (light body, then one region at a time) | The frame rate gate opens. The other blockers in `full-skeleton-view.md` section 13 stay | It does not ship. If only the spine fails, a body view with lighter regions is a new decision |
| **Light body as opening view** | Confirmed, once the rebuilt file passes | Make it lighter and test again |
| **Five regions over 40,000** (ankle with foot and leg, pelvis, hand, ribs, spine) | May open in full, up to 76,000. All four others are lighter than the spine | They stay at 40,000. Simplify app copies |
| **Skull copy of 80,000** | Make it. If the 120,970 master also passes, speed is settled. If not, the finished copy must be tested itself | Do not make it at 80,000. Pick a smaller count from the numbers |
| **Ligament and cartilage budgets** | See below | They stay inside 40,000 on opening |

**Ligaments and cartilage.** Today's rule gives 80,000 on opening to **bones only**. A region with any other layer keeps 40,000 on opening and 80,000 with everything on. Rib cartilage is not bone. In the light body that changes nothing, because the total stays under 40,000. In a detailed region it would: the ribs (56,400) could not open in full with cartilage showing. The test can support a change, but Mathew has to make it.
If he does, 76,000 is the tested ceiling for everything drawn at once. Room left under it:

| Region | Bones now | Room for ligaments and cartilage |
|---|---|---|
| Hand | 70,394 | 5,606 |
| Ankle, foot and leg | 66,598 | 9,402 |
| Ribs and sternum | 56,400 | 19,600 |
| Pelvis and hip | 52,998 | 23,002 |
| Thigh and knee, with patella | 21,998 | 54,002 |

See-through layers cost more than solid ones, so use the **Auto faded** result for them.

## 8. What it does not settle

- **Loading on 4G** (first body part within 2 seconds). Files come over Wi-Fi here.
- The app's own screens around the model, battery use, and returning to Safari after switching apps.
- The ghost is drawn solid here. Auto faded, with almost everything see-through, is the heavier stand-in.
- The planned swap keeps the light body in memory. This swap test frees and reloads it, so it does not measure peak memory.

## 9. Open for Mathew

**Which mid-range Android?** Access is unknown, and the gate cannot open without one. Borrow one for ten minutes: the same address works. Shipping on the iPhone alone would mean changing the 2026-12-24 decision.

## 10. Results

| Date | Phone | System version | Light body file | Light body | Spine | Swap | Verdict |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
