# Our own 3D anatomy model: research and plan (2026-12-21)

**Update 2026-12-21:** decisions made (DECISIONS.md) and the section 8 experiment run. Results: `tools/own-model/README.md`.

Research only. No app code, model, dependency or ATTRIBUTION.md row was added. Not legal advice.
Goal (Mathew, 2026-12-21): meshes we own, usable commercially, with no share-alike. Bones first, then soft tissue. Replace the
CC BY-SA Open3DModel base region by region without breaking the shipped 3D Identifier.
Extends `anatomy-3d.md`, `anatomy-3d-accuracy.md` and `anatomy-expert-dossier.md`. Conflicts are in section 9.

**How each claim is backed**
- **[page]** read on the source's own page, licence file or data record this session.
- **[measured]** taken from the actual Visible Human files this session.
- **[abstract]** read in the paper's abstract only.
- **[search]** from a search summary. Open the source before relying on it.
- **[estimate]** our judgement.

## 1. Recommendation

1. **Source: the Visible Human Female, downloaded from NLM itself.** One donor, whole body, commercial use allowed, no share-alike.
   Use her CT for large bones, and her 0.33 mm colour cryosection photographs for the elbow, hand and tight foot joints.
2. **Tools: 3D Slicer, our own scripts, Blender, and the existing `tools/anatomy/build.mjs`.** Optional first pass from TotalSegmentator's
   open `total` task. **Do not use nnInteractive or TotalSegmentator's `appendicular_bones` task** (section 3).
3. **Start with a 10-hour experiment** on tibia, fibula and talus (section 8). Do not commit to a full foot before it passes.
4. **Keep the Open3DModel soft tissue as a separate view while ours is built.** Its ligaments will not fit our bones, and
   merging the two makes the merged file CC BY-SA.

**Two limits on the goal**
- **"No attribution" is not fully reachable.** NLM requires the line "Courtesy of the U.S. National Library of Medicine". That is one
  credit line, with no share-alike and no fee.
- **"Own outright" has two halves.** Nobody else will hold rights in our meshes. Whether we can stop others copying them is
  less certain: a US appeals court held that faithful digital models of real objects lacked the originality copyright needs (Meshwerks v. Toyota, 10th Cir. 2008)
  [[search](https://law.justia.com/cases/federal/appellate-courts/ca10/06-4222/06-4222-2011-03-14.html)]. Hand-modelled soft tissue is probably on firmer ground than
  scan-faithful bone. Ask a lawyer before the model's exclusivity matters to a business plan.

## 2. Bone sources

### Ranked

| # | Source | Terms | Coverage and resolution | Verdict |
|---|---|---|---|---|
| 1 | **Visible Human Female**, NLM originals | NLM Terms and Conditions: credit line, no implied endorsement [page] | Head to toe. CT 1 mm slices. Photographs 0.33 mm in all directions | **Use** |
| 2 | **Visible Human Male**, NLM originals | Same | Frozen CT 1 mm slices, 0.94 mm pixels at the feet. Photographs every 1 mm. His unfrozen CT is only 521 slices | Outside check, and fallback for the spine |
| 3 | **201 healthy elbows**, [Zenodo 20305534](https://doi.org/10.5281/zenodo.20305534) | CC BY 4.0 [page]. Adds a second credit line | Raw CT. Different people | Fallback if the elbow photographs fail |
| 4 | **ENHANCE.PET 1.6k** | CC BY 4.0 on its data page, but an earlier version said CC BY-NC [search] | Living patients, slices 1 to 5 mm [page] | Not needed. Too coarse for small bones |
| 5 | **PCIR** | Contributors release scans to the public domain [page] | We found knees listed, no hand, wrist, foot or elbow | Not needed |
| 6 | **Commissioned scan** of a donated specimen or dry bones, through a university | Whatever the written contract says | Could be far finer than any of the above | Best quality route. Cost not researched. Hold in reserve for the hand |

Never scan a healthy volunteer, Mathew included, just to make a model. The radiation has no medical purpose, and it breaks CLAUDE.md rule 2.

### NLM terms, exactly [page]

From the [terms page](https://www.nlm.nih.gov/databases/download/terms_and_conditions.html), last reviewed 2019-05-21. Both donors' README files point to it.
- "No charges, usage fees or royalties are paid to NLM for this data."
- Users agree to "acknowledge NLM as the source of the data by including the phrase 'Courtesy of the U.S. National Library of Medicine' in a clear and conspicuous manner".
- Users agree to "not indicate or imply that NLM has endorsed its products/services/applications."
- Anyone who redistributes the data must keep the most current version, or say clearly that the product does not reflect the most current data.
- There is no non-commercial clause and no share-alike clause. NLM calls the set "a public-domain library" and says that since 2019 a licence is no longer
  required ([overview](https://www.nlm.nih.gov/research/visible/visible_human.html), [getting the data](https://www.nlm.nih.gov/research/visible/getting_data.html)).

We treat the credit and "not current" lines as applying to meshes made from the data, because that is the safe reading. Save a dated copy of these pages with the download.

### What the female data really looks like [measured]

Read from 15 of her CT headers, 230 foot slices and a sample of torso slices and photographs.

| Region | CT pixel, 1 mm slices | Finding |
|---|---|---|
| Head | 0.49 mm (one slice read) | Good |
| Torso, hip, shoulder, **hands** | 0.94 mm | Fine for large bones. Weak for carpals and finger joints |
| Lower leg, ankle, foot | 0.72 mm | Tarsal joint gaps are visible by eye |
| **Elbow** | Cut off at the edge of the scan | Unusable in CT, as BoneHub also reports |
| **Elbow, hand and foot in the photographs** | 0.33 mm (NLM's figure) | The bones of both elbows are whole at the three levels viewed. Hand and foot bones are visible |

- **This closes the elbow gap** that `anatomy-3d-accuracy.md` lists for Visible Human. The gap is in the CT, not in the donor.
- **Simple thresholding does not separate the foot.** We tried 12 settings on the two feet. Low thresholds left each foot as one lump. The best setting gave
  26 pieces for two feet and lower legs that hold about 60 bones, with the bone already thinned. Joints need hand work or watershed cuts with hand-placed seeds.

**Problems with this donor**
- She was 59, 157 cm and 88 kg [page, BoneHub]. Expect age changes such as spurs, and small bones. The current pilot is a young man's body.
- Her feet are not in a neutral standing position. Each bone must be moved as a rigid piece into a neutral pose.
- BoneHub counts **six lumbar vertebrae** in her [page]. Do not teach her spine as standard. Use the male for the spine, or leave the extra level out and disclose it.
- The photographs were cut in blocks. Check for lost slices at the block edges, and align photographs to CT ourselves.

### Sources that would contaminate ownership

| Source | Looks like | Problem |
|---|---|---|
| **BoneHub Visible Human meshes** | CC BY 4.0, 142 to 143 labelled bones | Made with **nnInteractive, whose model is CC BY-NC-SA** [page]. Whether that reaches the output is unsettled. Also fuses each digit's phalanges and omits sesamoids |
| **Lower-body bone set, Fischer 2023** ([paper](https://www.nature.com/articles/s41597-023-02669-z)) | Paper is CC BY 4.0 | Made from VSD scans shared as **CC BY-NC-SA** [page] |
| **OpenSkeleton** ([record](https://doi.org/10.5281/zenodo.22833546)) | CC BY 4.0, 182 structures, 102 people | Made from **NMDID** scans [page] |
| **NMDID** ([agreement](https://nmdid.unm.edu/resources/data-use)) | Free, 15,000 whole bodies | Bars "commercially using or exploiting" the data and derivative works, and access lasts one year [page] |
| Tibia and fibula shape set, [Figshare 20454462](https://doi.org/10.6084/m9.figshare.20454462.v4) | CC BY 4.0 | Also from NMDID [page, BoneHub list] |
| BoneHub VSD feet and legs | Foot bones labelled one by one | CC BY-NC-SA |
| KU Leuven cadaver wrists ([record](https://doi.org/10.48804/DWF4RG)) | Superb carpal scans | **CC BY-SA 4.0** [page]. Share-alike is what we are leaving |
| Brown carpal database | MIT on SimTK per BoneHub's list | The same group's collection is CC BY-NC elsewhere [search]. Get it in writing first |
| Denver Visible Human models and aligned CT | CC BY 4.0 | Usable, but adds a credit. Take NLM originals instead |
| Open3DModel, Z-Anatomy, BodyParts3D | Our current base | Tracing, shrink-wrapping, retopologising or fitting to them makes an adaptation |

**The lesson:** a CC BY label on a mesh does not prove its scans or tools were clean. Check the scan, the labels and the tool each time.

### Are meshes made from NLM data clean for commercial use?

**Yes, if we make them ourselves from the NLM originals with the tools in section 3,** and carry the credit line. The result is ours to sell and to license as we choose.

## 3. Segmentation pipeline

### Tool licences

| Tool | Licence | Use it? |
|---|---|---|
| **3D Slicer** | BSD-style, own agreement. Commercial use is at the user's own risk, and clinical use is not recommended [[page](https://raw.githubusercontent.com/Slicer/Slicer/main/License.txt)] | **Yes.** Check each extension separately |
| **Blender** | GPL covers the program. Its site says what you create is your "sole property" [[search](https://www.blender.org/support/faq/)] | **Yes.** Published Blender Python scripts must be GPL, so keep them in their own folder with their own licence |
| **TotalSegmentator, `total` task** | Apache-2.0 [page]. Covers femur, hip, humerus, scapula, clavicle, spine, ribs, sacrum | **Yes**, as a rough first pass. Works at 1.5 mm |
| **TotalSegmentator, `appendicular_bones`** | Free licence is **non-commercial only**. Commercial licence by request [[page](https://github.com/wasserth/TotalSegmentator)] | **No.** It also lumps all tarsals into one label |
| **FennecSeg limbs28** | Code and weights Apache-2.0 since 2026-12-16 [[page](https://pycad.co/blog/fennecseg-limbs28-free-limb-bone-segmentation-ct/)] | Optional. 1.5 mm, lumps tarsals, carpals and toes. Very new. Partly trained on ENHANCE.PET, so note that |
| **nnInteractive** and its Slicer extension | Code Apache-2.0, **model CC BY-NC-SA 4.0** [[page](https://github.com/MIC-DKFZ/nnInteractive)] | **No.** The easiest mistake to make, because Slicer guides recommend it |
| **MONAI** | Framework and its whole-body bundle are Apache-2.0 [page] | Not needed. Other bundles carry their own terms |
| MeshLab, Netter, Gray, Prometheus | | Tools and atlases are fine for checking facts. Never trace a plate |

### Steps

| # | Step | How | Who |
|---|---|---|---|
| 1 | Download slices, record SHA-256, build the volume from header spacing | Script | Claude |
| 2 | Align photographs to CT and crop one side | Script, then a check by eye | Both |
| 3 | First pass: threshold for limbs, `total` for trunk and long bones | Script | Claude |
| 4 | Split touching bones: place one seed per bone, watershed, then correct slice by slice | Slicer | **Mathew. This is most of the work** |
| 5 | Sesamoids and middle toe bones: paint by hand from the photographs | Slicer | Mathew |
| 6 | Fill marrow, close holes, light smoothing, one watertight shell per bone | Script | Claude |
| 7 | Remove spurs or scan artefacts, move bones to a neutral pose, log each change | Blender | Mathew |
| 8 | Export one GLB: metres, Y up, one named node per bone, no textures | Script | Claude |
| 9 | Simplify, compress and hash with the existing `build.mjs` | Script | Claude |
| 10 | Measure landmarks, gaps and overlaps | Script | Claude |

- **Match the viewer.** `build.mjs` picks meshes by name, checks the source SHA-256 and writes our structure ids. A source GLB in the same units and
  axes needs only new `nodes`, `sourceSha256` and `copyright` values. The app code should not change.
- **Do not reuse the Open3DModel node names** such as `Tibia.r`. Use our own ids, so provenance is obvious.
- **Budget.** Pilot: 316 KB, up to 52,000 triangles. Keep 400 KB a region, 600 KB for hand or foot, about 5 MB in all. Scan meshes start with far more
  triangles, so smooth before simplifying. Error limit 0.5 mm in hand and foot, 1 mm elsewhere.
- **Mac.** This machine is an Apple M5 with 24 GB memory and 209 GB free. That is enough: thresholding, labelling and eroding the foot CT under 12 settings took
  13 seconds. The photographs of the lower legs alone are about 5 GB, so work on one cropped region at a time. No NVIDIA card is needed. Slicer and Blender are not installed yet.

## 4. Effort

**Mathew's hands-on hours [estimate].** No source we found gives clean minutes per foot bone, so the experiment in section 8 replaces these numbers.
Claude's scripting is extra but small: well under an hour a region, plus machine time. Reviewer time is separate.

| # | Region | New bones | Hours | What dominates |
|---|---|---|---|---|
| 1 | **Leg, ankle and foot** (pilot replacement) | Tibia, fibula, 7 tarsals, 5 metatarsals, 14 phalanges, 2 sesamoids | **41 to 70** | Tarsal joints, toes. Includes 10 to 14 hours of learning and setup |
| 2 | Wrist and hand | Radius, ulna, 8 carpals, 5 metacarpals, 14 phalanges, sesamoids | 36 to 65 | Carpals from photographs |
| 3 | Hip | Femur (upper), hip bone | 8 to 14 | Joint space |
| 4 | Shoulder | Scapula, clavicle, humerus (upper) | 8 to 15 | Thin scapular blade |
| 5 | Knee | Femur (lower), patella | 5 to 9 | Cleanup |
| 6 | Elbow and forearm | Lower humerus, upper radius and ulna | 10 to 18 | Photographs only, no CT to lean on |
| 7 | Arm | Humeral shaft | 2 to 4 | Joining two sources |
| 8 | Thigh | Femoral shaft | 2 to 4 | Mostly automatic |
| 9 | Pelvis | Sacrum, coccyx, mirrored hip bone | 6 to 12 | Sacroiliac joint |
| 10 | Spine | 24 vertebrae | 22 to 44 | Facet joints, 24 times over |
| 11 | Ribs and sternum (needed for the overview) | 12 ribs, mirrored, and sternum | 8 to 16 | Rib ends |
| 12 | Skull as 2 pieces (cranium, mandible) | 2 | 10 to 20 | Thin facial bone |
| | **Whole skeleton** | | **158 to 291** | |
| | Skull split into separate bones | about 20 more | add 30 to 60 | Sutures barely show |

At 6 hours a week, the first region takes about 7 to 12 weeks and the whole skeleton about 26 to 49 weeks.

- **Automation helps most** with long bones, hip bone, ribs and vertebral bodies, and with all meshing, export and measuring.
- **Hand work dominates** in tarsals, carpals, phalanges, sesamoids, facets and the elbow. Regions 1 and 2 are nearly half the total.
- **Cheapest useful stop:** regions 1 to 6. That covers every condition in the app now for 108 to 191 hours.

## 5. Proving the bones are right

The claim stays **"reviewed teaching model"**. We may add "built from CT and photographs of one donor". Never "anatomically exact".

1. **Script checks.** Every bone watertight, one piece, correct side, no overlap with a neighbour. Simplification error inside the limits above.
2. **Fidelity to the scan.** Draw the mesh outline back onto the CT and photographs at fixed slices, and look. Segment one bone in ten twice, a week apart: mean
   difference 0.5 mm or less [estimate].
   For scale, one CT method matched laser scans of 13 dry fibulae to a mean of 0.42 mm, range 0.35 to 0.56 ([Pietrobelli 2022](https://doi.org/10.1111/joa.13714)) [abstract]. That scan was finer than ours, so expect to do worse.
3. **Landmarks against published ranges.** Write the rule first, then compute it. First set for the ankle:

| Measurement | Published | Source |
|---|---|---|
| Talar dome width, front / middle / back | 29.9 ± 2.6 / 27.9 ± 3.0 / 25.2 ± 3.7 mm | 21 normal ankles on CT, 2006, PMID 16789441 [abstract] |
| Talar dome radius | 20.7 ± 2.6 mm | Same |
| Talus length, women | 44.7 mm mean | Preprint, South-East Asian adults, [2025](https://doi.org/10.21203/rs.3.rs-6265150/v1) [abstract] |
| Joint line above medial malleolus tip | 10.0 ± 2.0 mm | Dossier item 27 |

   Pass means within 2 standard deviations. She is small, so prefer female ranges. Outside the range means recheck the outline, then ask a reviewer. It is not an automatic fail.
4. **The pilot as a reference only.** Compare lists of numbers: lengths, widths, angles. **Never load an Open3DModel mesh in the same Slicer or Blender scene as ours**, never
   snap to it, and never fix our shape to match it. Mathew works from the scan and an atlas. The script prints the comparison after our mesh is frozen.
5. **Outside check changes.** The accuracy spec uses Visible Human as the independent check. Once it is our source it cannot check itself. Use the male donor and published ranges instead.
6. **People.** The gates in `anatomy-3d-accuracy.md` section 5 still apply. A med student checks names, sides and large bones from fixed screenshots with an atlas. Two
   check carpals and tarsals. An expert is asked about bones only if something looks diseased or a measurement fails.

**Review points:** after the 3-bone experiment, after the hindfoot, after the full foot, then once per region. A changed file hash reopens the review.

## 6. Soft tissue, after bones

**Better than freehand:** the same photographs show muscles, large arteries, some large nerves and ligaments in colour, in the same donor as our bones. Trace the large ones from the
photographs. Hand-model only what cannot be followed. That gives us paths from real data, which `anatomy-3d-accuracy.md` says no source it reviewed offers.
We have seen that vessels and muscle are visible, but have not tested how far a nerve can be followed.

| Layer | Method | Hours each [estimate] | Risk |
|---|---|---|---|
| Large ligaments (talofibular, calcaneofibular, deltoid, collaterals, cruciates) | Mark both attachments from published measurements, then build the band in Blender | 1 to 2 | Medium. Attachments off by a few mm |
| Main arteries | Trace the centreline in the photographs, then sweep a tube | 1.5 to 3 | Medium. One person's pattern, empty vessels collapse |
| Main nerves | Same where visible, otherwise from cadaver distances | 1.5 to 3 | High. Easily confused with tendon or fascia |
| Small ligaments (Lisfranc, syndesmosis, carpal) | Hand-model from the dossier's measurements | 2 to 4 | High. The lesson depends on the exact attachment |
| Retinacular vessels, digital nerves, scaphoid supply | Hand-model, labelled "drawn for teaching" | 2 to 4 | Highest |

- **Ankle layer to match the pilot** (7 ligaments, 6 nerves, 4 arteries): about 22 to 44 hours.
- **Whole body, teaching shortlist only** (about 60 ligaments and 60 nerves and arteries): about 150 to 300 hours, plus expert time.
- **Sources of fact:** published distances and attachment sizes, already gathered in the dossier. Facts are free to use. Drawings are not, so no tracing atlas plates.
- **Stays "Unreviewed" longest:** retinacular vessels, scaphoid blood supply, small nerve branches, the Lisfranc ligament and the syndesmosis. Every nerve and vessel keeps the
  mark until an expert certifies it, even if we traced it from a photograph.

## 7. Migration

**The catch:** our bones come from a different body. The Open3DModel ligaments, nerves and arteries will float or sink into them. Bending those meshes to fit is an
adaptation, so the result would be CC BY-SA. The pilot teaches three ligament groups, so a straight bone swap would break the shipped mode.

| Option | Effect | Rank |
|---|---|---|
| **A. Two views per region.** Bones and bone games use our file. "Ligaments and nerves" opens the old complete file until ours is ready | Nothing is lost. Licences stay in separate files. Adds up to about 300 KB a region, and the body changes between views, so label it | **1** |
| B. Wait until our bones and taught ligaments are both ready, then swap at once | Cleanest for learners. Delays the first swap by weeks | 2 |
| C. Swap bones and hide ligaments | Simple. Removes content that is live now | 3 |

**Per region**
1. Build our file beside the old one. Structure ids stay the same (`talus`, `calcaneus`), so quizzes, text and saved progress do not change.
2. Pass the section 5 checks. Redo camera views, landmark dots and the fallback picture, which is itself rendered from the old model.
3. Switch the region's JSON to the new file. Going back is a one-line change.
4. After one stable release, remove the old file from the app.

**Provenance record, one per bone,** in `content/anatomy/provenance/<region>.json`, checked by tests:

```jsonc
{
  "id": "talus", "side": "right",
  "source": { "dataset": "NLM Visible Human Female", "files": "normal CT 2505-2734", "sha256": "...", "downloaded": "2026-12-28", "termsCopy": "..." },
  "tools": [{ "name": "3D Slicer", "version": "...", "licence": "BSD-style" }],
  "automation": "none",              // or the model name, version and weights licence
  "handEdits": ["joint cut with seeds", "moved to neutral pose"],
  "madeBy": "...", "date": "...", "meshSha256": "...",
  "referencesViewed": ["atlas, edition, page"],
  "openModelUsed": false             // must be false to ship as ours
}
```

**Licence file.** Add `public/models/LICENSE-fracturely-model.md` naming each file it covers, the owner and the NLM credit line, and update `LICENSE-SCOPE.md`. The repo is public, so
anyone can download the meshes. "All rights reserved" is allowed there, but it will not stop copying. Keep the working Slicer and Blender files out of the public repo.

**When CC BY-SA credit can drop:** only when no shipped file contains Open3DModel material. That means every region's bones **and** soft tissue, the fallback pictures, and the
overview skeleton. Region by region, its credit row goes when its last old file goes. Copies already released stay CC BY-SA forever, and git history keeps them.
Keep a "past versions" note in ATTRIBUTION.md. **The NLM line never drops.**

## 8. First experiment

**Question:** can we make a talus, tibia and fibula from NLM data that are clean, accurate and phone-sized, in a tolerable number of hours?

**Time box: 10 hours of Mathew's time,** including installing and learning Slicer. Stop at 10 hours, finished or not. Nothing ships.

1. Claude: script the download of the right leg CT and photographs, with hashes and a saved copy of the terms. Build the volume.
2. Mathew: segment the three bones from CT in Slicer. **Log minutes per bone.**
3. Mathew: segment the talus a second time, from the photographs.
4. Claude: mesh, export and run `build.mjs`. Load the file in the viewer on a local branch.
5. Claude: freeze our meshes, then print our measurements beside the pilot's and the published ranges.
6. One med student looks at four fixed screenshots per bone.

| Check | Pass | Fail |
|---|---|---|
| Ownership | Provenance complete, no tool or source from the "No" lists | Any gap |
| Shape | Watertight, separate, no overlap, visible ankle joint gap | Bones fused or holes at a joint |
| Fidelity | CT talus and photograph talus differ by 0.7 mm or less on average | Over 1 mm |
| Landmarks | At least 3 of the 4 rows in the section 5 table within range, any miss explained | 2 or more unexplained |
| Size | 80 KB or less, 12,000 triangles or fewer, simplification error 0.5 mm or less | Over 120 KB |
| Tap | All three selected on first tap at 390 px, 10 of 10 tries each | Any miss that the pilot does not also have |
| Look | The student names all three bones and sides, and marks none "wrong" | Any "wrong" |
| **Time** | Talus done in 2.5 hours or less | **Over 4 hours** |

Between pass and fail means fix that one item, with up to 3 more hours.
- **All pass:** continue to the hindfoot, then the full foot.
- **Time fails, quality passes:** multiply out the real hours before deciding. Consider a commercial TotalSegmentator licence only for long bones. It would not split tarsals.
- **Fidelity or shape fails:** use photographs for the whole foot, or price a commissioned scan.
- **Ownership fails:** discard the meshes. Do not repair them.

## 9. Conflicts and open points

**Conflicts with existing files (not edited)**
- CLAUDE.md rule 3 says the app is free and non-commercial. This plan keeps commercial use open but does not change that rule.
- CLAUDE.md rule 4 allows only public-domain or openly licensed models. A model we own under "all rights reserved" needs that rule amended.
- `anatomy-3d-accuracy.md` says "do not build a mixed-source body" and ranks Open3DModel as the base. Option A shows two bodies during the move, in separate views.
- The same spec plans Visible Human as the outside check, and reports the elbow as incomplete. Sections 2 and 5 update both.
- The pilot's label "adult male reference model" would be wrong for our bones.

**Not verified**
- Blender's licence page refused automated reading, so its terms come from a search summary.
- Whether an NC-licensed tool passes its terms to its output. We avoid the question by not using one.
- Photograph quality for every carpal, toe and block edge. Only 8 photographs were viewed.
- Two of the four landmark measurements rest on one 2006 abstract, and one rests on a preprint. Find a second source for each before using them as a gate.
- Cost of a commissioned scan or a commercial TotalSegmentator licence.
- Nothing was built or tested on a phone.

## 10. Decisions needed (Mathew)

1. Accept the permanent NLM credit line? The plan depends on it.
2. Accept a 59-year-old female donor as the base body, with the male for the spine?
3. Approve the 10-hour experiment?
4. Migration option A, B or C? Not needed until the experiment passes.
5. Licence for our meshes: all rights reserved, or open? This also decides whether CLAUDE.md rules 3 and 4 change.
