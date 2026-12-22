# 3D anatomy: expert review dossier (2026-12-21)

For the anatomist or surgeon who reviews the flagged parts of our 3D model. It puts what the literature says beside what the model shows,
so you are settling specific questions, not checking the model from scratch. **The questions are in section 7.**
Related: `specs/anatomy-3d-accuracy.md` (gates, decisions) and `specs/anatomy-3d.md` (pilot).

## 1. Result

29 items: **12 consistent, 13 flagged, 4 cannot tell.**

A verdict compares numbers and attachments. It does not certify anything: every nerve, vessel and small ligament below stays hidden or
marked "unreviewed" until an expert signs it off.

The most important findings:
1. **The Lisfranc ligament is not in the model.** Only the weaker dorsal band between the medial cuneiform and second metatarsal is there.
   The interosseous and plantar bands are missing.
2. **The interosseous tibiofibular ligament is missing too,** and the anterior and posterior tibiofibular ligaments spread wider than published.
3. **The femoral neck vessels are six loose pieces.** Three run partly inside the bone, and none joins its parent artery.
4. **The popliteal artery sits too close to the tibia,** under 1 mm at a level where MRI found about 10 mm.

## 2. How to read this

**Model:** Open3DModel upper and lower limb files, right side, one adult body. Humerus 317 mm, fibula 360 mm. Distances are surface to surface
unless stated. "Inside bone" gives the share of the structure's mesh points inside the bone, and the greatest depth. Depths under 1 mm may be modelling noise.
Our measurements are script output. No person has yet checked them on screen.

**Verdicts**
- **Consistent:** inside the published range, or the attachment matches.
- **Flagged:** outside the range, inside bone, or missing.
- **Cannot tell:** no source we could open gives a comparable number.

**Evidence labels**
- **[full]** full text opened. Numbers come only from these.
- **[cited]** a number from another study, as reported in a paper we opened. The original was not opened.
- **[abstract]** only the abstract was available, so its measurements are not quoted. At most we give its sample size.
- **[inference]** our reasoning, not a source.

"±" is one standard deviation. Papers were found through PubMed. Links are DOIs.

## 3. Findings

### A. Six nerves and arteries that run through bone

**1. Lower subscapular nerve: FLAGGED**
- **Literature:** runs from the posterior cord to subscapularis. Length 50.5 ± 14 mm, 20 shoulders from 10 cadavers ([Sager 2019](https://doi.org/10.1016/j.jses.2019.02.001)) [full].
  It lies 30.0 mm from the medial glenoid rim in neutral rotation, 12 shoulders ([Farias 2025](https://doi.org/10.1055/s-0044-1800921)) [full]. No source gives a distance to the ribs.
- **Model:** inside rib 5, 6.1% of points, 2.6 mm deep, and 1.3 mm from rib 6. The mesh spans about 150 mm corner to corner, about three times the published nerve length, so it may include other branches.
- **Why flagged:** the nerve supplies a muscle in front of the scapula and should not enter the chest wall [inference].

**2. Deep branch of the lateral plantar nerve: FLAGGED**
- **Literature:** no full text gives this nerve's distance to bone. The nearest stand-in is the deep plantar arch, the artery it runs beside. The arch lies 0.5 ± 0.7, 2.2 ± 1.5 and
  2.8 ± 1.8 mm from metatarsals 2, 3 and 4, 20 feet ([Tonogai 2018](https://doi.org/10.1186/s13047-018-0300-3)) [full]. A dissection of the nerve exists ([Arakawa 2005](https://doi.org/10.1016/j.aanat.2005.02.009)) [abstract].
- **Model:** inside the second metatarsal, 2.3% of points, 2.4 mm deep. Clear of the others: third 1.4 mm, fourth 2.0 mm, fifth 0.4 mm.
- **Note:** lying very close to the second metatarsal is normal. Going into it is not. The model's plantar arch also touches metatarsals 2 and 4.

**3. Nerve to quadratus femoris: FLAGGED**
- **Literature:** gives a branch to the back of the hip capsule in 99% (95% CI 97 to 100), 2 studies, 73 hips ([Tomlinson 2021](https://doi.org/10.1038/s41598-021-84345-z)) [full]. Reported deep to gluteus maximus
  with the other nerves of the posterior capsule ([Vermeylen 2023](https://doi.org/10.1016/j.bjao.2023.100127), dye study in one cadaver) [full]. No distance to the ischium found.
- **Model:** inside the hip bone, 4.3% of points, 2.0 mm deep, about 1 cm along its height. 4.8 mm from the femur.

**4. Axillary artery: FLAGGED**
- **Literature:** begins at the outer border of the first rib and ends at the lower border of teres major ([Brilakis 2023 review](https://doi.org/10.7759/cureus.47809)) [full]. The gap between clavicle and first rib beside the
  subclavian artery is 10.1 ± 3.1 mm, 51 limbs, in thoracic outlet patients with arms raised, which narrows it ([Ko 2026](https://doi.org/10.4055/cios25406)) [full].
  A clavicle plating study measured screw tips to vessels ([Chuaychoosakoon 2019](https://doi.org/10.1097/CORR.0000000000000902)) [abstract].
- **Model:** inside the clavicle near its midpoint, 2.5% of points, 2.0 mm deep. 0.4 mm from ribs 1 and 2.

**5. Lateral thoracic artery: FLAGGED**
- **Literature:** usually arises from the second part of the axillary artery, but often from the subscapular artery ([Brilakis 2023 review](https://doi.org/10.7759/cureus.47809)) [full]. Seen in only 55 of 100 axillary operations,
  always close to the lateral thoracic vein ([Soares 2014](https://doi.org/10.1186/2193-1801-3-306)) [full]. No distance to the ribs found.
- **Model:** inside rib 7 at its lower end, 1.6 mm deep, and inside rib 6, 0.2 mm deep.
- **Note:** because it varies so much, consider leaving it out.

**6. Radial nerve at the humerus: FLAGGED (depth only)**
- **Literature:** the studies disagree, partly because they measure to different points on the nerve.

| Study | Limbs | Lateral epicondyle to nerve | Measured to |
|---|---|---|---|
| [Rubio 2021](https://doi.org/10.5704/MOJ.2111.007) [full] | **60, largest** | 10.6 ± 1.1 cm | lateral septum |
| [Suwannaphisit 2021](https://doi.org/10.1038/s41598-021-96458-6) [full] | 20 | 11.9 to 12.5 cm, by elbow position | lateral septum |
| [Patra 2020](https://doi.org/10.5115/acb.20.075) [full] | 40 | 17.14 ± 1.29 cm | nerve in the spiral groove |
| Carlan 2007 [cited in Rubio] | 27 | 10.9 ± 1.5 cm | lateral septum |
| Gerwin 1996 [cited in Rubio] | 10 | 14.2 ± 0.6 cm | lateral septum |

- **Model:** touches the humerus from about 9 to 16 cm above the lateral epicondyle, and passes from back to front at about 9 to 10 cm. Course fits the lower end of the range.
  But 5.2% of points are inside the humerus, up to 1.3 mm deep.
- **Note:** contact with bone is expected here. Only the penetration is wrong.

### B. Axillary nerve and femoral neck vessels

**7. Axillary nerve, level and front distance: CONSISTENT**

| Study | Shoulders | Acromion to nerve | From |
|---|---|---|---|
| [Hachadorian 2020](https://doi.org/10.1016/j.jseint.2020.06.011) [full] | **257 MRIs, largest** | 7.1 cm (5.2 to 9.0) | lateral tip |
| [Patra 2018](https://doi.org/10.5115/acb.2018.51.2.93) [full] | 60 | 5.22 cm (4.10 to 6.30) front; 4.17 cm (3.50 to 4.90) back | front and back edges |
| [Gurushantappa 2015](https://doi.org/10.7860/JCDR/2015/12349.5680) [full] | 50 | 7.4 ± 0.99 cm | back outer corner |
| [Ikemoto 2015](https://doi.org/10.1590/1413-78522015230100960) [full] | 22 | 5.32 cm (4.3 to 6.4) | front outer edge |

- **Disagreement:** for the back of the acromion, 4.17 cm (60 shoulders, more recent) against 7.4 cm (50 shoulders).
- **Model:** the trunk passes behind the humerus about 5 cm below the top of the head and 6 cm below the acromion. Nearest branch to the front outer acromion is 46 mm.

**8. Axillary nerve, back distance and gap to bone: CANNOT TELL**
- **Literature:** nerve to surgical neck 1.7 cm (0.7 to 3.1), 257 MRIs ([Hachadorian 2020](https://doi.org/10.1016/j.jseint.2020.06.011)) [full]. Smallest nerve to acromion distance we found: 3.10 cm
  (Burkhead, 56 specimens) [cited in Patra 2018].
- **Model:** nerve surface 0.8 mm from the humerus at the closest point, centerline about 5 mm. Nearest branch to the back outer acromion is 29 mm, slightly under the published minimums above.
- **Why unclear:** the MRI study used a fixed point on the neck, not the closest bone. The model merges trunk, muscle branches and skin branch in one mesh, so the 29 mm may be a small branch.
- **Also seen:** both circumflex humeral arteries dip into the humerus (0.7 and 0.6 mm).

**9. Femoral neck vessels: FLAGGED**
- **Literature:** the deep branch of the medial circumflex femoral artery enters the capsule and runs up the **back and top** of the neck as the superior retinacular vessels, the main supply to the head.
  A smaller inferior retinacular artery runs along the medial retinaculum ([Wininger 2020 review](https://doi.org/10.1093/jhps/hnaa027)) [full]. 80% of the superior vessels lie behind the lateral synovial fold (Lazaro 2015) [cited in Wininger].
- **Disagreement:** number of superior branches: 2 to 4 (Gautier 2000, 24 hips); mean 4, range 2 to 6 (another study); mean 6, range 4 to 9
  ([Lazaro 2015](https://doi.org/10.1302/0301-620X.97B9.34704), 14 hips, more recent). All [cited in Wininger]; hip counts from the abstracts.
  Position of the inferior artery: 7:00 to 8:00 on the neck [cited in [Kubik 2021](https://doi.org/10.1302/2633-1462.28.BJO-2021-0099.R1)].
- **Model:** one unnamed bundle of six separate pieces. Three (top, front and lower front) enter the femur; 19.7% of all points are inside, up to 4.0 mm deep. The three at the back are outside bone.
  The nearest piece stops 5.8 mm short of the medial circumflex femoral artery, so the blood supply looks cut off from its source.
- **Why it matters:** this is the whole Garden lesson. Do not show it as is.

### C. Lisfranc and syndesmosis ligaments

**10. Lisfranc ligament (interosseous, medial cuneiform to second metatarsal base): FLAGGED, MISSING**
- **Literature:** runs from the outer face of the medial cuneiform to the inner face of the second metatarsal base. The strongest of the three bands ([Liu 2026 review](https://doi.org/10.1002/ksa.70260)) [full]. Studies disagree on size:

| Study | Feet | Length | Width | Thickness |
|---|---|---|---|---|
| [Suzuki 2020](https://doi.org/10.1186/s13047-020-00412-0) [full] | 40 | 5.9 ± 1.5 mm | 5.9 ± 3.2 mm | 4.2 ± 1.3 mm |
| Liu's reference 1 [cited] | not given | 8.02 ± 1.5 mm | 2.53 ± 0.61 mm | 6.96 ± 1.01 mm |
| Liu's reference 7 [cited] | not given | 9.70 ± 2.11 mm | 1.66 ± 1.08 mm | 13.74 ± 3.08 mm |

  Bundles: one to three in Suzuki; up to four in [Hirano 2013](https://doi.org/10.1007/s00776-013-0416-z), a larger study [cited in Suzuki, 78 specimens]. Suzuki is the largest study here whose sizes we could check.
- **Model:** the "Cuneometatarsal interosseus ligaments" mesh has three pieces: medial cuneiform to **first** metatarsal, middle to second, lateral to third. None joins the medial cuneiform to the second metatarsal.

**11. Dorsal Lisfranc band: CONSISTENT**
- **Literature:** medial cuneiform to second metatarsal, about 10.8 mm long and 8.3 mm wide. The thinnest and weakest band [cited in Liu].
- **Model:** present. Attachments centered 8.4 mm apart on the right two bones.

**12. Plantar Lisfranc band: FLAGGED, MISSING**
- **Literature:** medial cuneiform to metatarsals 2 and 3 ([Suzuki 2020](https://doi.org/10.1186/s13047-020-00412-0), [Liu 2026](https://doi.org/10.1002/ksa.70260)) [full].
- **Model:** five plantar pieces, each joining a metatarsal to the bone directly behind it. No oblique band.

For items 13 to 16, "Hermans" is the syndesmosis chapter of [J. Hermans' thesis](https://repub.eur.nl/pub/23645) [full], which carries the text of [Hermans 2010](https://doi.org/10.1111/j.1469-7580.2010.01302.x).
It compiles earlier dissections and does not give their sample sizes with the numbers.

**13. Anterior tibiofibular ligament: FLAGGED (attachments too tall)**
- **Literature:** from the anterior tibial tubercle, on average 5 mm above the joint, down and out to the anterior fibular tubercle. Fiber length 6.0 to 8.9 mm (upper), 12.0 to 15.5 (middle), 17.0 to 20.6 (lower) (Hermans).
  The fibular attachment is about 18 mm above the fibular tip, adding two distances from a surgical study of 60 ankles ([Xie 2023](https://doi.org/10.1186/s12891-023-06876-y)) [full, our sum].
  The anterior talofibular ligament is centered 10 mm above the tip ([Golanó 2010](https://doi.org/10.1007/s00167-010-1100-x)) [full].
- **Model:** span between bones 6.5 to 15.6 mm, which fits. But the fibular attachment runs from 7 to 42 mm above the tip, into talofibular ligament territory, and the tibial one reaches about 25 mm above the joint.

**14. Posterior tibiofibular ligament: FLAGGED (too wide)**
- **Literature:** width 17.4 ± 3.5 mm (11.1 to 21.5); lower fibers 21.8 ± 7.5 mm long (6.4 to 32.5) (Hermans). Tibial attachment 5.0 mm wide (3.2 to 9.3) for the superficial part and 19.5 mm (15.4 to 23.3) for the deep part,
  7 ankles from 5 women aged 86 to 93 ([Fujimoto 2020](https://doi.org/10.1177/2473011420945689)) [full].
- **Disagreement:** one width for the whole ligament against two for its parts. Fujimoto is more recent but small.
- **Model:** tibial attachment 32.7 mm wide, more than the whole back edge of the joint in Fujimoto (25.1 mm). Lowest fibers span about 44 mm. It also touches the talus.
- **Possible cause:** fibers of the transverse or intermalleolar ligament merged into this mesh [inference].

**15. Transverse tibiofibular ligament: CONSISTENT**
- **Literature:** nearly horizontal, from the fibular malleolar fossa to the back lower rim of the tibia. Length 22 to 43 mm (Hermans). Some authors call it the deep part of the posterior ligament (Golanó, Fujimoto).
- **Model:** present, 35 mm across, nearly horizontal, on the correct rim. Clean up one stray fragment on the fibula.

**16. Interosseous tibiofibular ligament: FLAGGED, MISSING**
- **Literature:** a thickening at the bottom of the interosseous membrane. Fibers 6.6 ± 1.3 mm long at the top and 10.4 ± 3.1 mm at the bottom, 4.7 ± 1.1 mm thick (Hermans).
- **Disagreement:** Nikolopoulos 2004 gives 3 to 6 mm long and 2 to 4 mm thick [cited in Hermans]. Hermans also notes it is absent in some people.
- **Share of syndesmosis stability:** anterior 35%, transverse 33%, interosseous 22%, posterior 9% [cited in Hermans and [Yuen 2017](https://doi.org/10.2174/1874325001711010670)].
- **Model:** the membrane stops about 28 mm above the fibular tip with no separate ligament.

### D. Main artery trunks

**17. Subclavian artery: CANNOT TELL**
- **Literature:** becomes the axillary artery at the outer border of rib 1 ([Brilakis 2023 review](https://doi.org/10.7759/cureus.47809)) [full]. No distance to rib 1 found in full text.
- **Model:** touches rib 1 (0.4 mm inside), 6.6 mm from the clavicle. Contact with rib 1 may be normal; the depth is within noise.

**18. Brachial artery, where it divides: CONSISTENT**
- **Literature:** at the neck of the radius in 52 of 58 limbs (89.7%), higher in 3, lower in 3 ([Khatun 2021](https://doi.org/10.31729/jnma.6483)) [full].
- **Disagreement:** high division in 7 of 61 limbs (11.5%) in a newer, slightly larger US study ([Naseem 2025](https://doi.org/10.7759/cureus.99285)) [full].
- **Model:** divides 5 to 9 mm below the top of the radial head. Trunk 8.0 mm from the humerus, with no published figure to compare.

**19. Radial and ulnar arteries, course: CANNOT TELL**
- **Literature:** no full text with distances to bone along the forearm.
- **Model:** both start at the correct level. Radial artery 0.5 mm from the radius and 5.6 mm from the scaphoid; ulnar 1.7 mm from the ulna and 6.6 mm from the pisiform.

**20. Femoral artery, where the deep artery leaves: CONSISTENT**
- **Literature:** 5.19 ± 0.7 cm (left) and 4.74 ± 0.9 cm (right) below the mid-inguinal point, range 3.2 to 6.2, 41 limbs ([Dhaminirithika 2025](https://doi.org/10.47717/turkjsurg.2025.6571)) [full].
- **Disagreement:** Nasr about 5.0 to 5.2 cm; Chauhan mean 3.01 cm [both cited in Dhaminirithika].
- **Model:** about 5.3 cm, using a mid-inguinal point estimated from the hip bone.

**21. Deep artery of the thigh: CONSISTENT**
- **Literature:** 11.3 ± 4.1 mm from the femur at 140 mm below the tip of the greater trochanter, CT angiograms of 88 patients ([Kaneoka 2022](https://doi.org/10.5152/j.aott.2022.22061)) [full].
  The medial circumflex femoral artery arises from it in 64.6% and from the common femoral in 32.2%, 38 studies, 4,351 limbs ([Tomaszewski 2016 meta-analysis](https://doi.org/10.7717/peerj.1726)) [full].
- **Model:** 10.5 mm at that level. The medial circumflex arises from it, the common pattern. Its lowest end comes within 0.5 mm of the femur.

**22. Popliteal artery, distance to bone: FLAGGED**
- **Literature**, back of tibia to front of artery, on MRI:

| Study | Knees | Level | Distance |
|---|---|---|---|
| [Hamahashi 2022](https://doi.org/10.1016/j.asmart.2022.07.001) [full] | 105 | 5 to 10 mm below plateau | 5.5 ± 1.9 mm |
| same | 105 | 15 to 20 mm | 10.4 ± 2.4 mm |
| same | 105 | 25 to 30 mm | 12.5 ± 2.3 mm |
| [Kimura 2022](https://doi.org/10.1177/21514593221082785) [full] | **123, largest** | knee replacement cut | 6.1 ± 2.6 mm |

- **Disagreement:** MRI shows the artery moving **away** from the tibia as it descends. A more recent cadaver study of 102 knees reports it moving **closer** ([Imai 2026](https://doi.org/10.1016/j.arth.2026.01.030)) [abstract].
- **Model:** 2.9, 0.6 and 3.6 mm at those three levels, counted from the top of the tibia, and 8.9 mm at 35 to 40 mm. Also enters the back of the femur, 15.5% of points but only 0.7 mm deep.
- **Why it matters:** it is the key danger in knee dislocation and proximal tibia fractures, and there is too little room for the popliteus muscle in front of it [inference].

**23. Anterior tibial artery, where it starts: CONSISTENT**
- **Literature:** 47.6 mm below the medial tibial plateau (5.4 to 74.6), CT angiograms of 495 limbs ([Öztekin 2015](https://doi.org/10.1515/med-2015-0056)) [full]. More than 40 mm below the joint in 87.6% of 105 knees (Hamahashi 2022) [full].
- **Model:** 48 mm below the top of the tibia. 2.3 mm from the tibia along its course.

**24. Posterior tibial and fibular arteries: CANNOT TELL**
- **Literature:** the shared trunk is 29.6 mm long (8.2 to 67.1), 495 limbs (Öztekin 2015) [full]. The usual pattern (anterior tibial first, then the shared trunk) was found in 72% of 100 limbs
  ([Olewnik 2019](https://doi.org/10.1007/s00276-019-02262-3)) and 87.5% of 495 (Öztekin 2015, larger) [full]. No distance to talus, calcaneus or fibula found.
- **Model:** usual pattern, shared trunk about 20 mm, so the origin fits. At the ankle the posterior tibial artery is 0.3 mm inside the talus and 0.2 mm from the calcaneus. The fibular artery is 0.2 mm from the fibula.

**25. Dorsalis pedis artery: CONSISTENT**
- **Literature:** textbook pattern in 27 of 40 limbs ([Hemamalini 2021](https://doi.org/10.1038/s41598-020-80555-z)) [full]. Its deep plantar branch leaves 11.0 ± 3.5 mm beyond the first tarsometatarsal joint, 19 feet ([Fujimaki 2026](https://doi.org/10.1177/24730114261461267)) [full].
- **Model:** continues from the anterior tibial artery and ends about 16 mm beyond that joint, 1.4 standard deviations from the mean. Touches the navicular.

### E. Pilot landmark dots

These need a written rule more than an expert (accuracy spec, section 5, gate 2). All four sit within 2.5 mm of the bone surface.

| # | Dot | Literature | Model | Verdict |
|---|---|---|---|---|
| 26 | Lateral malleolus | Talofibular ligament centered 10 mm above the tip (Golanó 2010) [full]; anterior tibiofibular attachment about 18 mm above (item 13) | 15 mm from the fibular tip, between the two | **Consistent** |
| 27 | Medial malleolus | Joint line 10.0 ± 2.0 mm (7.6 to 14.2) above the tip of the posterior colliculus, 13 patients, healthy side ([Zielli 2024](https://doi.org/10.3390/jcm13154451)) [full] | 11 mm from the tip, level with the joint line. The top edge of the malleolus, not its center | **Consistent** |
| 28 | Posterior malleolus | Where the posterior tibiofibular ligament attaches (Hermans; Fujimoto 2020) [full]. Listed in Terminologia Anatomica, second edition | On the rearmost point of the distal tibia, 12 mm above the lowest rim, 7 mm from the center of the ligament attachment | **Consistent** |
| 29 | Fibular neck | Common fibular nerve crosses 34.8 mm (21.5 to 44.3) below the styloid tip, 10 knees ([Dearden 2015](https://doi.org/10.1007/s11751-015-0225-3)); 29.4 ± 4.5 mm below the fibular tip, 30 limbs, larger and more recent ([Fongsri 2026](https://doi.org/10.1097/GOX.0000000000007589)) [full] | 32 mm below the top of the fibula | **Consistent** |

**Extra finding at the fibular neck:** the model's common fibular nerve divides only 12 mm below the top of the fibula, and it is the **deep** branch that touches the dot. If the lesson is "the common fibular nerve wraps the neck",
the model does not show it there.

## 4. Names

Checked against [Terminologia Anatomica, second edition](https://libraries.dal.ca/Fipat/ta2.html) (TA2).

| Model name | TA2 English | TA2 no. | Action |
|---|---|---|---|
| Lower subscapular nerve | Inferior subscapular nerve | 6429 | Show "Lower (inferior)" |
| Axillary nerve - superior lateral br cutaneous nerve | Axillary nerve | 6440 | Rename |
| Femoral neck vessels | Not found as a term | none | Use "retinacular arteries" with a note |
| Cuneometatarsal interosseus ligaments | Cuneometatarsal interosseous ligaments | 1958 | Fix spelling. TA2 lists "Lisfranc's ligament (medial)" as a synonym |
| Anterior, posterior, transverse tibiofibular ligament | Same | 1869, 1870, 1871 | Keep. Clinicians add "inferior" (AITFL, PITFL) |
| Interosseous tibiofibular ligament (missing) | Not in the syndesmosis list | none | Use the clinical name |
| Deep artery of the thigh | Deep femoral artery | 4685 | Either; "deep artery of thigh" is a listed synonym |
| Dorsal pedis artery | Dorsalis pedis artery | 4714 | Rename |
| Fibular artery | Fibular artery (synonym: peroneal) | 4727 | Keep |
| Lateral, medial, posterior malleolus | Same | 1442, 1421, 1424 | Keep |

The other names match: nerve to quadratus femoris 6551, deep branch of lateral plantar nerve 6597, radial nerve 6431, lateral thoracic artery 4625, and the axillary, brachial, radial, ulnar,
femoral, popliteal and tibial arteries.

## 5. StatPearls cross-check

Read in the full StatPearls archive that NCBI publishes (November 2026 file). It is a secondary source. It changed no verdict.

| Items | StatPearls says | Effect |
|---|---|---|
| 1 | The lower subscapular nerve supplies the lower half of subscapularis ([Subscapularis](https://pubmed.ncbi.nlm.nih.gov/30020716/)) | Supports the flag. Nothing about the ribs |
| 5 | The lateral thoracic artery follows the lower border of pectoralis minor ([Axillary Artery](https://pubmed.ncbi.nlm.nih.gov/29489298/)) | Gives the expert a landmark |
| 6 | The radial nerve lies in the radial groove, then pierces the lateral intermuscular septum ([Radial Nerve](https://pubmed.ncbi.nlm.nih.gov/30521261/)) | Agrees with the course |
| 7, 8 | The axillary nerve is about 5 to 7 cm below the lateral acromion; individual values 3.4 to 7.8 cm; closer at the back (about 4.9 cm) than the front (about 6.1 cm) ([Axillary Nerve Injury](https://pubmed.ncbi.nlm.nih.gov/30969717/)) | Agrees with 7. Our 29 mm at the back is also under this range |
| 9 | The medial and lateral circumflex arteries form a ring around the neck that feeds the head ([Femoral Head Avascular Necrosis](https://pubmed.ncbi.nlm.nih.gov/31536264/)) | Supports the flag: our pieces join no ring |
| 10 to 12 | The Lisfranc ligament has three parts joining the medial cuneiform to the second metatarsal, and is the main stabilizer of the midfoot ([Lisfranc Dislocation](https://pubmed.ncbi.nlm.nih.gov/28846306/)) | Supports the flag: the model has one part of three |
| 13 to 16 | Four syndesmosis ligaments. The interosseous one continues the membrane downward ([Tibiofibular Syndesmosis](https://pubmed.ncbi.nlm.nih.gov/31613435/)) | Supports 16: the model has three of four |
| 18 | The brachial artery divides at about the radial neck or radial tuberosity ([Forearm Arteries](https://pubmed.ncbi.nlm.nih.gov/31424739/)) | Agrees |
| 22 | Below the knee the popliteal artery is held tightly against the bone by the soleus arch ([Popliteal Artery](https://pubmed.ncbi.nlm.nih.gov/30725810/)) | **Disagrees with the MRI distances**, which are primary data. Kept as flagged, and asked in question 22 |
| 24 | The posterior tibial artery passes behind the medial malleolus through the tarsal tunnel ([Posterior Tibial Artery](https://pubmed.ncbi.nlm.nih.gov/30725666/)) | No distances. Still cannot tell |
| 29 | The common fibular nerve divides at the fibular neck ([Common Peroneal Nerve](https://pubmed.ncbi.nlm.nih.gov/30422563/)) | Supports the extra finding: the model divides it too high |

## 6. License of the archived skeleton, hand and skull files

**The current license could not be verified.**
- anatomytool.org returned error 503 on every page tried on 2026-12-21.
- The official file host (caskanatomy.info) and the viewer's official code page state only the license of the **viewer** software (GPL-3.0). For the models they point back to anatomytool.org. The model files carry no license field.
- **Best evidence:** the [Internet Archive copy of the download page, 2026-07-28](http://web.archive.org/web/20260728014822/https://anatomytool.org/open3dmodel-create), shows CC BY-SA 4.0 beside the skeleton, vertebrae, skulls, upper limb and hand.
- **Gap:** the host dates the skeleton, skull and vertebra files to July 2025, before that copy. The **hand** and **upper limb** files are dated 14 October 2026 and the **lower limb** 20 October 2026, after it.
  The saved page therefore cannot prove the license of the current hand and limb files. This includes the ankle pilot's source file.
- **To close it:** reload the page when the site is back, save a copy, and ask the Open3D team to confirm in writing when we ask them about review.

## 7. Questions for the expert

Ready to send, with a screenshot of each item. Numbers match section 3. Distances are in our model unless stated. Please answer **correct**, **acceptable simplification**, **wrong**, or **cannot tell**, and add a fix where you can.

**Flagged: is it wrong, and what should it look like?**

1. Lower subscapular nerve: our model takes it 2.6 mm into rib 5. Where should it run between the posterior cord and subscapularis, and does it ever touch the chest wall?
2. Deep branch of the lateral plantar nerve: it enters the base of the second metatarsal by 2.4 mm. How far below the metatarsals should it lie?
3. Nerve to quadratus femoris: it enters the hip bone by 2.0 mm near the ischium. Should it lie on the surface there, and at what level?
4. Axillary artery: it enters the clavicle near its midpoint by 2.0 mm and nearly touches ribs 1 and 2. What gap should there be with the arm at the side?
5. Lateral thoracic artery: it enters ribs 6 and 7. Should we move it outward, or leave it out because it varies so much?
6. Radial nerve: it touches the humerus from 9 to 16 cm above the lateral epicondyle and crosses to the front at 9 to 10 cm. Is that course right once we lift it out of the bone (1.3 mm)?
9. Femoral neck vessels: six loose pieces, three partly inside the neck, none joined to the medial circumflex femoral artery. Which pieces match the superior, inferior and anterior retinacular vessels, and should this be redrawn?
10. Lisfranc ligament: the interosseous band from the medial cuneiform to the second metatarsal base is missing. If we draw one, are 6 to 10 mm long and one or two bundles right, and where exactly does each end attach?
12. Plantar Lisfranc band: missing. Should we draw it to both the second and third metatarsals?
13. Anterior tibiofibular ligament: its fibular attachment runs from 7 to 42 mm above the fibular tip. How low and how high should it go?
14. Posterior tibiofibular ligament: its tibial attachment is 33 mm wide and it touches the talus. Has another ligament been merged into it, and where should it end?
16. Interosseous tibiofibular ligament: missing. Should we add it, or is it enough to describe it as the thickened end of the membrane?
22. Popliteal artery: it lies 0.6 to 3.6 mm behind the upper tibia, where MRI studies found about 5 to 12 mm. Is it too close, and does it move toward or away from the bone as it descends?

**Cannot tell: we found no usable number**

8. Axillary nerve: it passes 0.8 mm from the humerus, and one branch is 29 mm from the back corner of the acromion. Are both acceptable, and is that branch the trunk or a muscle branch?
17. Subclavian artery: it touches the first rib. Is direct contact correct?
19. Radial and ulnar arteries: they run 0.5 mm from the radius and 1.7 mm from the ulna. Are the courses right along the whole forearm and at the wrist?
24. Posterior tibial and fibular arteries: the first touches the talus and calcaneus, the second touches the fibula. How much soft tissue should separate them from bone?

**Matches the literature: please confirm**

7. Axillary nerve: the trunk passes behind the humerus about 6 cm below the acromion. Is the overall course right?
11. Dorsal Lisfranc band: medial cuneiform to second metatarsal, attachments 8 mm apart. Is it right?
15. Transverse tibiofibular ligament: nearly horizontal, 35 mm across. Is it right, and should we label it separately from the posterior ligament?
18. Brachial artery: it divides 5 to 9 mm below the top of the radial head. Is that a good typical example?
20. Femoral artery: the deep artery leaves about 5 cm below the mid-inguinal point. Is that a good typical example?
21. Deep artery of the thigh: it gives off the medial circumflex femoral artery and lies about 10 mm from the femur 14 cm below the greater trochanter. Is the course right?
23. Anterior tibial artery: it starts 48 mm below the top of the tibia. Is that a good typical example?
25. Dorsalis pedis artery: it touches the navicular and ends about 16 mm beyond the first tarsometatarsal joint. Is the course right?

**Landmark dots**

26. Lateral malleolus: our dot is now on the tip of the fibula (it was 15 mm above it until 2026-12-21). Is the tip right, or would you put it higher?
27. Medial malleolus: our dot is 11 mm above the tip, level with the joint. Should it move down to the middle of the malleolus?
28. Posterior malleolus: our dot is on the rearmost point of the distal tibia, 12 mm above its lower rim. Where would you put it?
29. Fibular neck: our dot is 32 mm below the top of the fibula, but the model's common fibular nerve divides higher, 12 mm below the top. Is the dot right, and is the nerve too high?

**General**

30. Is there anything else on these screenshots that you would not want a medical student to learn from?

## 8. Could not verify

- **Abstract only, so not quoted:** Arakawa 2005 (lateral plantar nerve), Chuaychoosakoon 2019 (clavicle plating), Imai 2026 (popliteal artery),
  [Yammine 2022](https://doi.org/10.1016/j.morpho.2021.10.004) (syndesmosis meta-analysis, 265 ankles), [Tomaszewski 2017](https://doi.org/10.1016/j.jvs.2016.01.043) (popliteal meta-analysis, 12,757 limbs).
  The last two are the largest studies on their topics. Get them through a library.
- **Originals not opened:** Gautier 2000, Lazaro 2015, Hirano 2013, Carlan 2007, Gerwin 1996, Burkhead, Nikolopoulos 2004, and Liu's references 1 and 7. Their numbers are marked [cited].
- **No published distance found:** lower subscapular nerve and lateral thoracic artery to ribs, nerve to quadratus femoris to ischium, subclavian artery to rib 1, forearm arteries to bone, ankle arteries to talus and calcaneus.
- **Body position:** cadaver and scan positions differ from the model's, which shifts nerve and artery distances by several millimeters.
- **On-screen check:** these are script measurements. Take screenshots of each flagged item before sending section 7.
