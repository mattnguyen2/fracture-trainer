# Checker pack: the next films to read

2026-12-29. **Record only.** No film was imported, and no case, pin, ATTRIBUTION.md row or app code was changed.

**The checker** must be a radiologist, orthopaedic surgeon or senior resident. Claude looked at these films by eye to write the questions. That is not a reading.

**How to run it**
1. Send films by number (K1, H1 and so on) with the Part 1 questions only. File names, source pages and Part 2 give away the answers.
2. Write down the answers before showing Part 2.
3. Place pins last (Part 3), because the pin positions also give away the answers.
4. "Cannot tell" is a real answer. Treat it as not confirmed.

**Order, if time is short:** K1, C1, B1, H1 and H2, then normals N6 and N7, then pins.

## Where the films are

| ID | Film to show | Crop, source pixels | State |
|---|---|---|---|
| K1 | `knee-059.webp` | PlaTiF `Patient_ID_059` `im0`, 1522x2802. x250-1100, y30-900 (850x870) | Built as `tibial-plateau-schatzker-004`, Reader TBD |
| H1 | `hip-204-ap.webp` | [Source](https://commons.wikimedia.org/wiki/File:Skin_folds_over_a_hip_fracture.jpg), 1509x895. x80-660, y100-895 (580x795) | Built as `hip-intertrochanteric-004`, film 1, Reader TBD |
| H2 | `hip-204-second.webp` | [Source](https://commons.wikimedia.org/wiki/File:Skin_folds_close_to_a_hip_fracture.jpg), 1127x761. x0-580, y0-761 (580x761) | Same case, film 2, Reader TBD |
| H3 | Full, uncropped source of H1 and H2 | None. Needed for the side question | Not in the app |
| C1 | `clavicle-allman-004.webp` | [PMC12890044](https://pmc.ncbi.nlm.nih.gov/articles/PMC12890044/) Fig. 2, 740x358. x3-737, y3-353 (734x350) | Built as `clavicle-allman-004`, Reader TBD |
| B1 | Not saved in the repo | [PMC13817193](https://pmc.ncbi.nlm.nih.gov/articles/PMC13817193/) Fig. 4A and 4B, from the image inside the [article PDF](https://doi.org/10.3389/fsurg.2026.1952305), page 5, 2903x601. AP x66-532, y8-592. Lateral x657-1123, y8-592 (466x584 each) | No case yet |

The built films are in `public/images/`.

---

# Part 1. Questions for the checker

Positions are shares of the crop: x from the left edge, y from the top.

### K1. Left knee, AP, woman, 74
1. Is there a fracture? If yes, where?
2. Look at the lateral joint surface near x .68, y .44. Is the bright step a fracture edge, or the front and back rims overlapping?
3. If the lateral plateau is broken: split only, sunken only, or split with a sunken area? Which Schatzker type?
4. Is one AP film enough to choose between type I and type II here?
5. Is the outline just above the fibular head, near x .82, y .52, a separate piece or normal overlap?
6. Can you see the finding on a phone, before zooming?

### H1 and H2. Hip, two frontal films of one man, 78
1. Is there a fracture on H1? On H2? Where?
2. Does any line go below the lesser trochanter?
3. Is the lesser trochanter, or any other piece, separate? Small densities lie below and medial to it on both films.
4. On H1, which dark line is the fracture and which is a skin fold?
5. Is H1 readable alone at phone size?
6. AO/OTA A1, A2 or A3, or not possible from these films?

**Then show H3**

7. Which side is this hip? The H2 source has a small **"L"** near x593, y423, at the pelvic edge of the front view. Its side view is marked **"Dx"** (right) near x716, y705. Is the L a wrong marker, or does it mean something else?
8. Are H1 and H2 the same hip? The full H1 film shows a hip replacement on the other side.

### C1. Right clavicle, AP, boy, 12
1. Where is the clavicle broken: medial, middle or distal third?
2. Is it **completely displaced**, **partly displaced**, or **bent with one side still joined (greenstick)**? Can this film settle that?
3. Which way has each piece moved?
4. Is anything else broken?
5. Which outline is the inner piece of the clavicle, and which are ribs? Would a student confuse them?
6. Is the film good enough on a phone at 350 px tall?

### B1. Wrist, AP and lateral, man, 27
1. Is there a fracture on the lateral? On the AP?
2. Does it enter the wrist joint?
3. Is the piece volar or dorsal? Is the opposite cortex whole?
4. Has the **carpus moved with the piece**, or is it still lined up with the radial shaft?
5. What would you call it: volar Barton, Smith, an undisplaced volar rim fracture, or something else?
6. On the AP, is the irregular line at the radial styloid, near x .72, y .42, part of the fracture?
7. Left or right wrist? The film has no marker.

### N1 to N8. "Is this film normal?"

Ask all of these for every film:
1. Is there any fracture, on any view?
2. Is there anything else you would report: old injury, joint fluid, tumour, more than mild arthritis?
3. Is the whole search area in the frame, and is the view good enough to call?
4. Is there a normal variant a student might call a fracture?

Then the extra question in this table.

| ID | Film | Crop, source pixels | Extra question |
|---|---|---|---|
| N1 | Ankle, 24M, left. `content/unreleased/ankle-weber/images/ankle-weber-004-mortise.webp` and `-004-ap.webp` | None. 775x1515 and 728x1631 | Is the small overlapping outline beside the inner talus normal overlap? |
| N2 | Ankle, 60F, right AP. Same folder, `ankle-weber-005.webp` | [PMC12585092](https://pmc.ncbi.nlm.nih.gov/articles/PMC12585092/) Fig. 13A. x0-382, y30-508 (382x478) | Are the overlapping lines at the medial malleolus tip normal? |
| N3 | Wrist, 31M, left. [PA](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_wrist_by_dorsoplantar_projection.jpg) and [lateral](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_wrist_by_lateral_projection.jpg) | **New, proposed here:** PA x20-670, y150-1050 (650x900). Lateral x20-540, y150-1050 (520x900) | Is the carpal spacing normal? The lateral is slightly rotated: is it still good enough? |
| N4 | Wrist, 17.1M, right. [GRAZPEDWRI-DX](https://figshare.com/articles/dataset/GRAZPEDWRI-DX/14825193) `4176_0573671673_01_WRI-R1_M017` (PA) and `4176_0573671690_01_WRI-R2_M017` (lateral) | **Not set.** Straighten and crop first. 792x1098 and 774x1206 | Are the growth plates fully closed? |
| N5 | Hip, age 51, right. `public/images/femoral-neck-garden-003.webp` | None. 1263x1071 | Any early avascular necrosis or spurs? The other hip has it. Is the line across the head only the growth plate scar? |
| N6 | Knee, 31M, right AP. [Source](https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_knee_by_anteroposterior_projection.jpg) | None. 1067x1913. "Dx" marker stays | Is the band across the upper tibia, near y1120, only the growth plate scar? |
| N7 | Knee, 55F, left AP. [Source](https://commons.wikimedia.org/wiki/File:Tuberculum_adductorium_femoris_55W_-_CR_ap_-_001.jpg), not the "Annotation" version | None. 886x934 | Is the bump at the adductor tubercle normal, or an old ligament injury? Is the small step at the lateral tibial edge an avulsion? |
| N8 | Shoulder, 31M, right Grashey. [Source](https://commons.wikimedia.org/wiki/File:Anteroposterior_glenoid_(Grashey_view)_X-ray_of_a_normal_shoulder.jpg) | None. 1193x1800 | Is the step beside the greater tuberosity the normal groove, or an old dent from dislocation? Is the glenoid rim whole? |

**Held until a licence is confirmed:** all BTXRD films, including ankle cases 006 and 007, and the FracAtlas films. Their crops and questions are in `content-batch-next.md` section 5. If the checker has spare time, reading them in the same visit saves a second one.

---

# Part 2. What each answer changes

**Do not show this to the checker before the reading.**

### K1. Knee: Schatzker I or II
Now keyed **Schatzker I**, then **CT of the knee**. The dataset label is type 1. Its paper says types were checked with CT, but this patient's file holds no CT.

| Answer | Do this |
|---|---|
| Type I, visible on a phone | Keep the case and both keys. Add the target pin |
| Type I, only visible after zooming | Keep the keys. Mathew decides if it is fair at difficulty 3 |
| **Type II** | **Drop the case,** as already decided. Do not switch the key: it would repeat case 001's grade |
| Type III, or a medial fracture | Drop. Classify is wrong, and a medial fracture also makes Locate wrong |
| Type I or II, cannot tell | Drop. Both options would be defensible, so Classify has no single right answer |
| No fracture visible, or only rim overlap | Drop. Do not reuse it as a normal: the source says it is broken |
| Fibular head piece is real | Rewrite the reveal, and check that Locate still has one answer |

- The CT key would hold for type I or II. Only Classify breaks.
- **Reserve:** PlaTiF `147`, 70F, left. Crop x1650-2400, y1150-1900. It is labelled type II, so it needs its own reading.
- **Not checked:** the full film below the crop. Zenodo refused a partial download today, so extract `im0` from the dataset before asking about the fibula shaft.

### H1 and H2. Hip: side and stray L
Now keyed **Intertrochanteric femur**, then **AO/OTA 31-A**, then **fixation within 24 to 48 hours**. The history says **right**.

| Answer | Do this |
|---|---|
| Right on both, L is a wrong or unrelated marker | Keep. Note it in the reader record. The crop already removes the L |
| **Left** | Change right to left in the history, alt text and anywhere else the case names the side. The three keys stay |
| Side cannot be proven | Take the side out of the history and alt text. The keys stay |
| H1 and H2 are different hips | Remove H2. Keep the case only if H1 is readable alone |
| H1 not readable alone | Show H2 first. H1 becomes the skin fold lesson |
| Line goes below the lesser trochanter | Recheck Classify. Fixation stays, but the reveal must name the extension |
| Neck fracture instead | Drop. All three keys would be wrong |
| A1, A2 or A3 given | Record only. The case does not ask it. For A3, say so on the reveal, because implant choice changes |

- **Evidence for right:** the hip sits on the usual side of the film for a right hip, the side view says "Dx", and the hip replacement is on the other side in H3. The L is the only conflict. The source page does not state a side.
- **For Mathew:** the crop hides the man's other hip replacement, and the history does not mention it. The reveal now says so, in the Locate explanation.
- The source says CT confirmed a pertrochanteric fracture. Show its [CT slice](https://commons.wikimedia.org/wiki/File:CT_of_a_pertrochanteric_fracture.jpg) only after the reading.

### C1. Child clavicle: displaced or greenstick
Now keyed **Middle third**, then **Allman group I**, then **Sling with early follow-up**. The article calls the film "depressed" and midshaft. Its CT report says **greenstick**, tilted, with the angle pointing down.

| Answer | Do this |
|---|---|
| Middle third, completely displaced | Keep everything. Keep the line saying the source's CT called it greenstick |
| **Middle third, greenstick or partly displaced** | **All three keys stay.** Fix the teaching: the Decide text rests on a study of completely displaced fractures, so say it covers worse breaks than this one. Cut "although the film looks more displaced than that" from the science card |
| Cannot tell on this film | Keys stay. Say "angulated" and do not claim displacement |
| Medial or distal third | Drop. Locate and Classify would both be wrong |
| Another fracture is present | Drop, unless Locate still has one clear answer |
| Too confusing, or fails on a phone | Drop. The film is at the 350 px floor, so it cannot be cropped tighter |

### B1. Wrist, 27M: is it a volar Barton?
**No case exists yet.** The article never says "Barton". It says a "simple fracture of the volar aspect", hard to see on the AP. Its CT model shows a large joint step and no dorsal involvement.

Our reference page defines Barton as a rim fracture where **the carpus travels with the fragment**. Question 4 therefore decides the name.

| Answer | Do this |
|---|---|
| **Volar rim piece in the joint, and the carpus moved with it** | Build it as a Barton. Classify: Barton. Decide: likely volar plate fixation, to be sourced when written. It gives the pack a two-view Barton |
| Volar rim piece, carpus still in line | Do not key it Barton. Hold it, because the pack has no answer option for this |
| Smith (above the joint, whole end moved volarly) | Use it as a Smith instead. The Classify key changes, and the source's joint step must be explained first |
| Cannot tell without CT | Hold |
| Side given | Use it in the history. If not, name no side |

- **Backup:** the 33M lateral (Häggström, CC0, 319x612). It is already built as `distal-radius-006`, not merged yet. Its source does say "palmar Barton's fracture". The real phone check is still owed.

### N1 to N8. Normal films
- **Normal on every question:** the film can be keyed "No fracture visible". It still needs a second, separate reader.
- **Any "no" or "not sure":** drop the film. Do not turn it into a "not cleared" case.
- **A harmless variant:** keep it, and name the variant on the reveal.

| Pack | Normals to read now | Needed | What a full pass does |
|---|---|---|---|
| **Knee** | N6, N7 | 2 | **Reaches the floor.** No spare: if one fails, the pack waits |
| Ankle | N1, N2 | 3 | One short. The third is a held BTXRD film |
| Wrist | N3, N4 | 3 | One short. N4 also needs a crop and an age decision |
| Hip | N5 | 3 | Two short. If N5 fails, `femoral-neck-garden-003` also needs a new film |
| Shoulder | N8 | 2 | One short |

- A pass does not release a pack. **Every film in a mixed pack needs two readers, fractures included.** For the knee that means K1 (if kept) and the three live films too.
- N3, N6 and N8 are all from a 31-year-old man, possibly the same one. The checklist wants a different patient for every film, so Mathew must accept this or drop some.

---

# Part 3. Pins

**What "pins" means here:** the markers on the reveal, not surgical pins. No live case has one. A pin is graded only after a checker confirms it.

**Ask for every pin:**
1. Is the dot on the fracture? If not, where should it go?
2. Would a fair tap land inside the circle? The radius is a share of film width.
3. Is there a second break that needs its own pin?

**What the answers do**
- **Confirmed:** add it as `kind: "target"`.
- **Moved:** use the checker's position.
- **"Not visible on this view":** no target there. If no view of the case has one, the whole pack keeps "Begin questions".
- **The tap step turns on for a whole pack at once.** Every case in it needs a target first.

Positions are drafts. Each was drawn on the film and looked at, except those marked "existing", which come from unreleased or unmerged case files.

### Quickest wins: one case turns on the pack

| Film | Draft pin (x, y, radius) | Extra question |
|---|---|---|
| `forearm-202-ap` | .42, .57, .12 | |
| `forearm-202-lateral` | .43, .56, .12 | |
| `arm-201-ap` | .48, .53, .10 | |
| `arm-201-lateral` | .30, .62, .12 | The upper piece is faint. Is this the gap? |
| `foot-201` | .52, .655, .15 | |
| `forearm-201-ap` | .41, .66, .12 | Add a landmark on the dislocated radial head? |
| `forearm-201-lateral` | .57, .64, .12 | Same |
| `elbow-201-ap` | .55, .25, .15 | |
| `elbow-201-lateral` | .47, .38, .15 | |

### Packs of three live cases

| Pack | Film | Draft pin (x, y, radius) | Extra question |
|---|---|---|---|
| Ankle | `ankle-weber-001` | .80, .57, .10 (existing) | |
| | `ankle-weber-002` | .165, .40, .10 (existing) | Is the break also visible on the lateral half? |
| | `ankle-weber-003-leg` | .236, .43, .10 (existing) | The broken stretch seems to run on to .30, .48. Move or widen it? |
| Clavicle | `clavicle-allman-001` | .52, .45, .10 | |
| | `clavicle-allman-002` | .66, .27, .10 | Ask with the open questions on this film in `demographics-audit.md` |
| | `clavicle-allman-003` | **.42, .32, .10, a guess** | We could not find the break with confidence. Please place it. An arrow was edited out of this film |
| Distal radius | `distal-radius-001` | PA .47, .51, .12. Lateral .88, .48, .10 | |
| | `distal-radius-002` | Lateral .22, .57, .10. PA .75, .60, .10 | |
| | `distal-radius-003` | PA .22, .55, .10. Lateral .84, .50, .10 | Skip if the film is replaced. Arrows were edited out |
| Hip | `hip-201` | .42, .73, .12 | Is the lesser trochanter, near .53, .82, a separate piece? Is A1 still right? |
| | `hip-202` | .33, .60, .15 | |
| | `hip-203` | .62, .57, .12 | |
| Open fracture | `forearm-101` | PA radius .28, .32, .06. PA ulna .41, .32, .06. Lateral .79, .34, .08 | |
| | `leg-201` | Tibia .43, .60, .12. Fibula .71, .39, .12 | |
| | `leg-202` | .45, .455, .12 | Should the angiogram, `leg-203`, get a landmark at the artery cutoff? |
| Shoulder | `proximal-humerus-neer-001` | .31, .25, .08 | |
| | `proximal-humerus-neer-002` | .42, .38, .10 | Which outline is the broken piece? Low confidence |
| | `proximal-humerus-neer-003` | AP .22, .36, .08. Axillary .72, .35, .08 | One pin, or one for each part? |
| Knee | `knee-120` | .34, .50, .10 | Pin the split, the sunken area, or both? |
| | `knee-046` | .43, .55, .10 | The line also crosses toward the lateral cortex near .53, .70. Still type IV, or type VI? |
| | `knee-040` | .42, .60, .12 | One pin, or one for each side? |

If `hip-201` is not A1, or `knee-046` is not IV, the Classify key is wrong. Tell Mathew before changing anything, because the grade changes.

### New films, only if Part 1 passes

| Film | Draft pin (x, y, radius) | Note |
|---|---|---|
| K1 | .68, .435, .08 | |
| H1 | .28, .54, .12 | |
| H2 | .41, .52, .12 | |
| C1 | .48, .62, .08 | |
| B1 lateral crop | .57, .45, .10 | Pin the AP only if question 6 is yes |

**If these cases merge without a target pin, the tap step stays off for their whole pack.**

### Packs that cannot use the tap step yet
Garden, scaphoid and Salter-Harris each have a case with no visible fracture or no film. Pins there would show on the reveal only.

| Film | Draft pin (x, y, radius) | Extra question |
|---|---|---|
| `femoral-neck-garden-001` | .45, .32, .12 | Where is the impacted edge? Low confidence |
| `femoral-neck-garden-002` | .795, .54, .06 | |
| `wrist-202` | .65, .52, .10 | |
| `wrist-ct-101` | .66, .57, .12 | An arrow was edited out of this film |
| `wrist-203` | AP .22, .62, .10. Lateral .85, .63, .08 | |
| `ankle-101` | AP .18, .68, .06. Lateral .61, .70, .06 | Is the piece visible on the lateral? |

---

# Problems found while making this

1. **Fixed 2026-12-29:** two sets of cases both used attr-0146 to attr-0148 for different films. The hip, knee and clavicle films are now attr-0149, attr-0150 and attr-0151. The unmerged wrist cases keep attr-0146 to attr-0148.
2. **Fixed 2026-12-29:** `stable-cases-next.md` said nothing was imported. It now says the three cases are built.
3. **B1 and N3 are not saved anywhere in the repo.** Whoever sends the pack must cut them from the crops above.

# Answer record

Copy one row per film. In ATTRIBUTION.md, use the format given at the top of that file.

| Film | Reader and role | Date | Answers | Visible on a phone? | Decision |
|---|---|---|---|---|---|
| | | | | | |
