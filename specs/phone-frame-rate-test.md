# Phone frame rate test: protocol (2026-12-25)

**The light body with her whole spine passed on Mathew's iPhone, 2027-01-01 (section 12). It is the released body.**
**Status of the released body: passed on an iPhone 17 Pro, 2026-12-25 (section 10). Regions released the same day.** No Android was tested: Mathew released on the iPhone alone, which replaces the two-phone rule below.
It was the shipping gate in `full-skeleton-view.md` sections 8 and 13.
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
| 1. Light body | 39,970 | 34 | **Gate.** Opening view with left side, kneecaps, rib cartilage and trimmed ghost |
| 2. Spine | 76,000 | 24 | **Gate.** Heaviest region that exists |
| 3. Skull master | 120,970 | 25 | Information. Heavier than the 80,000 copy, which is not made yet |
| 4. Everything at once | 442,356 | 119 | Information. Her bones in full detail. The design never draws this |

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

## 6. Rebuilds: done 2026-12-25

The page now holds the rebuilt light body, `light-body.1cecb24704.glb`: both kneecaps, rib cartilage on both sides with the left trimmed, ghost trim rerun. **A run today is the real test,** no longer a rehearsal. The app's unreleased preview uses the same file.

- 39,970 triangles of 40,000. The next addition to the body view needs a cut elsewhere, then a new run of model 1 and the swap test.
- **The ribs region in the app grew to 70,398** with its cartilage. It is still lighter than the spine, so it is not a model of its own here.

## 7. What the test settles

| Decision | If both phones pass | If one fails |
|---|---|---|
| **Full skeleton** (light body, then one region at a time) | The frame rate gate opens. The other blockers in `full-skeleton-view.md` section 13 stay | It does not ship. If only the spine fails, a body view with lighter regions is a new decision |
| **Light body as opening view** | Confirmed, once the rebuilt file passes | Make it lighter and test again |
| **Five regions over 40,000** (ankle with foot and leg, pelvis, hand, ribs, spine) | May open in full, up to 76,000. All four others are lighter than the spine | They stay at 40,000. Simplify app copies |
| **Skull copy of 80,000** | Make it. If the 120,970 master also passes, speed is settled. If not, the finished copy must be tested itself | Do not make it at 80,000. Pick a smaller count from the numbers |
| **Ligament and cartilage budgets** | See below | They stay inside 40,000 on opening |

**Ligaments and cartilage.** Today's rule gives 80,000 on opening to **bones only**. A region with any other layer keeps 40,000 on opening and 80,000 with everything on. Rib cartilage is not bone. In the light body that changes nothing, because the total stays under 40,000. In a detailed region it does: the ribs (70,398 with cartilage) cannot open in full under that rule. The test can support a change, but Mathew has to make it.
If he does, 76,000 is the tested ceiling for everything drawn at once. Room left under it:

| Region | Bones now | Room for ligaments and cartilage |
|---|---|---|
| Hand | 70,394 | 5,606 |
| Ankle, foot and leg | 66,598 | 9,402 |
| Ribs and sternum | 56,400 | 19,600, of which rib cartilage now takes 13,998 |
| Pelvis and hip | 52,998 | 23,002 |
| Thigh and knee, with patella | 21,998 | 54,002 |

See-through layers cost more than solid ones, so use the **Auto faded** result for them.

## 8. What it does not settle

- **Loading on 4G** (first body part within 2 seconds). Files come over Wi-Fi here.
- The app's own screens around the model, battery use, and returning to Safari after switching apps.
- The ghost is drawn solid here. Auto faded, with almost everything see-through, is the heavier stand-in.
- The planned swap keeps the light body in memory. This swap test frees and reloads it, so it does not measure peak memory.

## 9. Open for Mathew

**Settled 2026-12-25:** released on the iPhone alone. An Android run is still worth doing: if the skull is slow there, make the 80,000 triangle copy.

**Which mid-range Android?** Access is unknown, and the gate cannot open without one. Borrow one for ten minutes: the same address works. Shipping on the iPhone alone would mean changing the 2026-12-24 decision.

## 10. Results

| Date | Phone | System version | Light body file | Light body | Spine | Swap | Verdict |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | iPhone 17 Pro, Safari | Not recorded | `light-body.1cecb24704.glb` | 39,970 triangles, 60 fps | 76,000 triangles, 60 fps | 10 rounds clean | **Pass** |

- **Skull master:** 120,970 triangles, 60 fps. So the app opens the master, and the 80,000 copy is optional Android insurance.
- **Slowest tap:** 49 ms, limit 50. It passes with 1 ms to spare, so a slower phone may miss it.
- As reported by Mathew. The per-mode figures (solid, faded, turn, pinch), stutter, worst frame and model 4 were not passed on, so they are not recorded here.
- **Release decision:** all regions, the ribs at 70,398 triangles included. See DECISIONS.md 2026-12-25.

## 11. Retest: the next light body (passed 2026-12-26)

**Why:** `light-body.2991f5296d.glb` (`full-skeleton-view.md` section 17; it replaces `c296250ff9`, same shape, wider Tier C zones on V4 and V5) has 39,988 triangles in 35 draw calls. The one that passed had 39,970 in 34. A small change, but it is a different file and must pass itself.

**The app's 3D scene also changed since the last run** (2026-12-25, the polish merge: lighting, glide, fades), so the old pass does not cover it. Run model 2 again too.
**The page was broken by that change** and is fixed: it loads, turns and swaps in a phone-sized WebKit window on the Mac. That run says nothing about a phone's speed. The page now stops with an error if the full triangle count is not on screen, so an empty view cannot pass.

The page now holds the new file as model 1, "Light body, candidate". Models 2 to 4 are unchanged. To test the released body again: `LIGHT=released ./start.sh`.

1. Start as in section 1.
2. Models 1 and 2: Auto run, Turn, Pinch, 5 taps (section 3). On model 1, tap the lower spine once: all six bones should turn blue together, with no line between the pieces.
3. Swap test, 10 rounds.
4. Screenshot the whole table, and note the iPhone's system version. The last run did not record it.

Pass marks are those of section 5. The slowest tap was 49 ms against a limit of 50 last time, so watch that one.

| Date | Phone | System version | File | Result |
|---|---|---|---|---|
| 2026-12-26 | iPhone, model not given | iOS 18.7 | `light-body.2991f5296d.glb` | **Pass:** 60 fps, slowest tap 32 ms. Male spine 60 fps, tap 35 ms. Swap 10 rounds clean |

As reported by Mathew. Per-mode figures and stutter were not passed on. The gate is open in `content/anatomy/index.json`.

On model 1 the side processes of the lower spine are now paler than the rest. That is the Tier C color, not a fault.

**After a pass: open the gate.** In `content/anatomy/index.json`, `phoneGate`, replace `"passed": null` with
`"passed": { "date": "2026-12-..", "phone": "iPhone 17 Pro", "system": "iOS .." }`, fill in the table above, run `npm test`, `npm run check:launch` and `npm run build`, and commit. Nothing else changes by hand.
**After a fail:** leave `passed` at null. The app keeps the released body.

## 12. Retest: the skeleton with her whole spine (passed 2027-01-01)

**Why:** `light-body.2ee139c3a3.glb` has 39,746 triangles in 39 draw calls. The last pass had 39,988 in 35. It is a new file, so it must pass itself.
Checked on the Mac only: the page loads, shows the full count and swaps 10 rounds in a phone-sized WebKit window. That says nothing about a phone's speed.

1. Mac and iPhone on the same home Wi-Fi. iPhone: Low Power Mode off, unplugged, not hot, other tabs closed.
2. On the Mac, in Terminal: `REPO=~/Desktop/fracture-trainer-skeleton-finish ~/Desktop/fracturely-own-model-cache/phone-test/start.sh`. Without `REPO` it looks at main and stops with an error.
3. On the iPhone, open the address it prints, in Safari. The line under the model must read **39,746 triangles, 39 parts**. If not, stop.
4. Tap **Auto run**, hands off for about 20 seconds.
5. Turn with one finger for 10 seconds, then pinch in and out for 10 seconds.
6. Tap 5 bones. Include the neck, the upper back and the lower back: each should turn blue as one block, with no line between its pieces.
7. Tap **Next model** and repeat steps 4 to 6 on the spine.
8. Tap **Swap test, 10 rounds**, hands off.
9. Scroll down, screenshot the whole table, and note the iPhone model and iOS version. Press Ctrl+C on the Mac.

Pass marks are those of section 5: 30 fps or more, 5% slow frames or fewer, none over 100 ms, slowest tap 50 ms or less, 10 clean swaps.

**After a pass:** fill in `passed` in `content/anatomy/index.json` as in section 11, and the table below.
**After a fail:** leave it at null. The app keeps `light-body.2991f5296d.glb`.

| Date | Phone | System | File | Result |
|---|---|---|---|---|
| 2027-01-01 | iPhone, model not given | iOS, version not given | `light-body.2ee139c3a3.glb` | **Pass**, as reported by Mathew. No figures passed on |

The gate is open in `content/anatomy/index.json`. The test page built that day held this exact file (its build record names `2ee139c3a3`, 39,746 triangles).
