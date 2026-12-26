# 3D anatomy identifier: research and spec (2026-12-21)

Research only. No app code, dependency, model file or ATTRIBUTION.md row was added.
Status: **in the app as the fifth mode, 3D Identifier (/anatomy), on branch anatomy-ankle-pilot.** Release is bones-first
(Mathew, 2026-12-21): bones and large named ligaments are taught and quizzed. Nerves, vessels and syndesmosis ligaments show in
Explore only, marked "Unreviewed". No review has been recorded. `npm run check:launch` enforces this and replaces the
review-before-release rule in sections 8 and 9. **Since 2026-12-25 the mark is on the credits page only,** not in the viewer (DECISIONS.md). Still open: the reviews, and measurements on one iPhone and one Android
(section 6). No compartments layer: the ankle pack has no muscles.
Corrected 2026-12-21 after a mesh-by-mesh check. Whole-body scope and evidence: `specs/anatomy-3d-accuracy.md`.

## 1. Recommendation

1. **Model: Open3DModel** (AnatomyTOOL / Leiden UMC), upper and lower limb GLB files.
   Limb bones, nerves, arteries, ligaments, muscles and septa are already separate,
   named meshes. License CC BY-SA 4.0, but strip the textures (section 2).
2. **Scope: fracture anatomy only.** One small region per pack, not a whole-body atlas.
3. **Growth plates: draw our own.** No openly licensed model with a labeled physis was found.
4. **Viewer: plain three.js**, loaded only when a learner opens a model.
5. **Pilot: ankle**, then wrist and hip. Stop and review after the pilot.

## 2. Model sources

| Source | License | Limb nerves | Limb arteries | Ligaments | Verdict |
|---|---|---|---|---|---|
| **Open3DModel** upper-limb.glb, lower-limb.glb | CC BY-SA 4.0, linked beside both GLB downloads | Yes | Yes | Yes | **Use** |
| **Z-Anatomy** (Blender file) | CC BY-SA 4.0 now; **CC BY-NC-SA 4.0 for material shared from 2027** | Yes | Yes | Yes | Backup. Needs Blender to export |
| **BodyParts3D 4.0** (DBCLS) | CC BY 4.0 since 2025-02-27 | **None** (cranial and orbital only) | Most; no fibular or medial circumflex femoral artery | Very few | Fallback for bones if ShareAlike is refused |
| Imperial College femur/tibia meshes (Zenodo 167808) | CC BY 4.0 | No | No | No | Not needed |
| Human Atlas, Somakine (GitHub) | Code MIT, BodyParts3D data | No | As BodyParts3D | Few | Pipeline examples only |
| Open3DModel's own viewer | GPL-3.0 | | | | Do not copy its code |

BodyParts3D, Z-Anatomy and Open3DModel coverage was checked in the downloaded files, not
taken from descriptions. Lineage: BodyParts3D -> Z-Anatomy -> Open3DModel, all from one
adult male.

**License points**
- **Strip every texture (required).** The download page credits several muscle textures to
  a CC BY-NC-SA 4.0 source, and the GLBs include textures. We use plain colors instead.
- License read from an Internet Archive copy of the download page (live site returned 503).
  Recheck the live page before shipping.
- **2027 change.** Z-Anatomy's license document splits its terms at 2027. CC licenses cannot
  be revoked for copies already received. Dated copies of the files and license pages were
  saved outside the repo on 2026-12-21 (Mathew's Desktop, fracturely-3d-model-archive-2026-12-21).
  Whether Open3DModel will follow is unknown.
- **ShareAlike.** Our edited GLBs must be published under CC BY-SA 4.0. Z-Anatomy's FAQ goes
  further and says an app that integrates the model must share its code. That is their
  reading, not settled here. The GitHub repo is public and the code is MIT (section 9).
- **NC parts.** Z-Anatomy credits an inner ear (CC BY-NC-SA) and a kidney (CC BY-NC). Our
  limb regions contain neither.
- **Attribution.** One ATTRIBUTION.md row per GLB, crediting all three projects, with changes
  listed (cropped, simplified, recolored, textures removed). Label screens "adult male
  reference model".

**Files inspected** (from caskanatomy.info/open3dmodelfiles/)
- upper-limb.glb, 6.8 MB, 532 meshes. SHA-256 `9a8b824935a399aef750c7b78bacdccfb54ae7104c3065147de0f37f69d82dfe`
- lower-limb.glb, 6.6 MB, 472 meshes. SHA-256 `5ecb1ef4c07a2f6aa17021ee6f6d0bb0587595821467ec8c6a14f24ee1091173`

Both are right side only. Mirror them for a left-sided case.

## 3. Structures per pack

"In file" means a mesh with that name exists. It does not mean its shape or path was checked.

| Region | Packs | In file | Missing or to check |
|---|---|---|---|
| Ankle (pilot) | ankle-weber | Tibia, fibula, talus, calcaneus; anterior, posterior and transverse tibiofibular; ATFL, PTFL, CFL; deltoid parts; interosseous membrane; tibial, sural, saphenous, deep and superficial fibular nerves; anterior and posterior tibial, fibular, dorsalis pedis arteries | No separate interosseous tibiofibular ligament |
| Wrist | distal-radius, scaphoid | Radius, ulna, 8 carpals; scapholunate, lunotriquetral, radiocarpal ligaments; TFC disc; flexor retinaculum; median, ulnar, superficial radial nerves; radial and ulnar arteries | No separate scaphoid branches of the radial artery seen |
| Hip | femoral-neck-garden, hip-intertrochanteric | Femur, hip bone, capsule, iliofemoral and pubofemoral ligaments, ligament of the head; medial and lateral circumflex femoral arteries; sciatic, femoral, obturator nerves | Ischiofemoral ligament is present, spelled `Ishciofemoral ligament.r`. **Retinacular arteries are not named**, but `Femoral neck vessels.r` lies along the neck; an expert must say what it shows. Trochanters are not separate meshes |
| Shoulder | proximal-humerus-neer | Humerus, rotator cuff, glenohumeral ligaments, both circumflex humeral arteries | Axillary nerve is one mesh, `Axillary nerve - superior lateral br cutaneous nerve.r`. It starts by the plexus and passes the humerus, so it seems to include the main nerve; needs review. Tuberosities are not separate meshes |
| Clavicle | clavicle-allman | Clavicle; conoid, trapezoid, AC, costoclavicular, SC ligaments; subclavian vessels; brachial plexus | No supraclavicular nerves |
| Knee | tibial-plateau-schatzker | Menisci, cruciates, fibular collateral, popliteal artery, common fibular and tibial nerves | Tibial (medial) collateral ligament is present, spelled `Medial collatertal ligament.r` |
| Leg | open-fracture-gustilo, compartment teaching | Muscles, 3 intermuscular septa, crural fascia, nerves, arteries | Compartments are not meshes, see below |
| Growth plate | salter-harris | None | See below |

Z-Anatomy lists a main axillary nerve, a backup if review finds the Open3DModel one incomplete.

**Small bones.** Every phalanx, metacarpal, metatarsal, carpal and tarsal is its own named mesh. Only the sesamoids are merged,
one mesh per hand and one per foot. The build script splits them (`build.split`), so all 28 foot bones in the ankle pack are named and tappable.

**Points on a bone** (tuberosities, trochanters, scaphoid waist, Weber level) are pins placed
in JSON, not meshes.

**Compartments.** Color muscles by group and show the septa. The grouping lives in JSON.
Start with the four leg compartments. Never show pressures or a decision tool.

**Blood supply to the femoral head.** The deep branch of the medial femoral circumflex artery
is the primary supply and ends in 2 to 4 retinacular vessels (24 cadaver hips, Gautier 2000,
PMID 10963165, [DOI](https://doi.org/10.1302/0301-620x.82b5.10426)). Those vessels are the
teaching point for Garden. Have an expert check `Femoral neck vessels.r` first. If it does not show them, draw them and
label them "drawn for teaching".

**Growth plates.** A CC BY paper built a shape model from children aged 4 to 18
([10.1038/s41598-022-07267-4](https://doi.org/10.1038/s41598-022-07267-4)). It covers pelvis,
femur and tibia/fibula, has no distal radius, and I found no license stated for the model on
its [SimTK page](https://simtk.org/projects/paed_ssm). Instead, draw an original 2D distal
radius: epiphysis, physis and metaphysis, with a fracture line for each Salter-Harris type.
Mark it "schematic, not to scale". Teach no closure ages until sourced. Physeal zones and
vessels: StatPearls, PMID 32809381 (abstract read only).

## 4. What the learner does

- **Explore:** rotate, tap a structure, see its name and one line on why it matters in this
  fracture. Layer chips: Bones, Ligaments, Nerves, Arteries, Compartments.
- **Find it:** "Tap the superficial fibular nerve." Thin nerves need a forgiving touch area.
- **Name it:** one structure is highlighted, pick from 4 names.

Entry points: a "See it in 3D" button on the reveal and the Browse page. Never shown before
the learner answers. The pilot does not touch scoring, spaced repetition or streaks.

**Evidence is mixed, so do not claim 3D teaches better** (PubMed abstracts read only):
- Yammine 2015, 36 studies: spatial knowledge d = 0.50 (0.20 to 0.80), factual d = 0.30
  (0.02 to 0.62). PMID 25557582, [DOI](https://doi.org/10.1002/ase.1510)
- Wang 2024, 39 RCTs: moderate gain overall, but test scores were not significantly better
  once studies from China were excluded. PMID 38671399, [DOI](https://doi.org/10.1186/s12909-024-05403-4)
- Bogomolova 2021, 13 RCTs: stereoscopic beat ordinary on-screen 3D (0.53). A phone shows
  the ordinary kind. PMID 32790885, [DOI](https://doi.org/10.1111/medu.14352)

## 5. Content format

`content/anatomy/<region>.json`, validated in Vitest like cases. No names in components.

```jsonc
{
  "region": "ankle",
  "packs": ["ankle-weber"],
  "model": { "src": "/models/ankle.<hash>.glb", "attributionId": "attr-3d-01", "bytes": 0 },
  "fallbackImage": "/images/anatomy/ankle.webp",
  "camera": { "position": [0, 0, 0], "target": [0, 0, 0] },
  "structures": [{
    "id": "superficial-fibular-nerve",
    "nodes": ["Superficial fibular nerve.r"],   // exact mesh names
    "name": "Superficial fibular nerve",
    "layer": "nerve",                           // bone|ligament|nerve|artery|muscle|physis
    "compartment": "lateral",                   // optional
    "whyItMatters": "one sentence",
    "sources": ["label"],
    "drawn": false                              // true = made by us, shown to the learner
  }],
  "pins": [],
  "quiz": [{ "type": "find", "target": "superficial-fibular-nerve" }],
  "sources": []
}
```

Tests: every node exists in the GLB, every structure has a source, every model has an
attribution row, no GLB contains a texture, file size is under budget, quiz distractors share the target's layer.

## 6. Performance

**Trial packs built this session** (textures removed, simplified, meshopt compressed):

| Region | Structures | Triangles kept | File | Gzipped |
|---|---|---|---|---|
| Ankle, lighter | 42 | 31,700 of 129,974 | 207 KB | 138 KB |
| Ankle, finer | 42 | 66,845 | 359 KB | 252 KB |
| Wrist, lighter | 41 | 23,905 of 86,100 | 169 KB | 107 KB |
| Hip, lighter | 27 | 23,159 of 93,604 | 149 KB | 102 KB |

Rendered at 390 px wide, the lighter ankle and wrist kept recognizable bone shapes, nerves and
ligaments; the two ankle versions looked nearly the same. The hip was not rendered. Counts
include some muscles matched by name, so final packs will differ. **No frame rate, memory or
battery test was run on a phone.**

**Viewer code**, minified and gzipped, excluding React: plain three.js 0.188 with loader,
controls and decoder **172 KB**; the same with react-three-fiber 9.8 **280 KB**. Use plain
three.js. Log it in DECISIONS.md when added.

**Budgets**
- Region pack: 400 KB or less. All regions: about 5 MB or less (approved 2026-12-21, was 3 MB).
- No 3D code or model in the first load of any page. Import it on tap.
- 40,000 triangles or fewer visible by default, 80,000 with every layer on; pixel ratio capped at 2.
  Five regions of our own bones were released over these limits by name on 2026-12-25 (DECISIONS.md). The skull is also over 400 KB.
- Draw only on change (no constant animation loop). Free GPU memory on close.
- Target, to be measured on a mid-range Android and an iPhone: 30 fps while rotating.

**Build step:** a script outside the app selects meshes by name, strips textures, simplifies,
compresses with meshopt and writes a hashed filename. Use meshopt, not Draco: Draco needs
separate decoder files, and our service worker skips .js files outside the build folder.

## 7. Offline

- **Models need their own cache.** The worker deletes every older `ft-` cache on each deploy
  (`src/lib/serviceWorker.ts`), so models stored there would download again every time.
  Use a name outside that prefix, such as `models-v1`, and remove unlisted files.
- `swStrategy` needs a `/models/` cache-first rule. Today a .glb would be network-first.
- **Do not precache models on install.** Install is all-or-nothing, so one failed model would
  block offline cases. Save a model when opened, plus a "Save 3D for offline" button in
  Settings that shows the size.
- The viewer's code chunk must be saved with the model, or the model opens to nothing.
- iPhone: Safari can clear a site's storage after 7 days of use without a visit. WebKit says
  it does not expect that for Home Screen apps
  ([WebKit 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/),
  [WebKit 2023](https://webkit.org/blog/14403/updates-to-storage-policy/)). Handle a missing
  model by offering the download again.

## 8. Accuracy, access and pilot acceptance

- AnatomyTOOL marks the upper limb and median nerve models "to be reviewed". A med
  student reviewer (section 9) checks the bones and large named ligaments of each pack against a named atlas before release.
  **Nerves, vessels and small ligaments (Lisfranc, syndesmosis) have their own gate:** hidden or clearly marked "unreviewed" until an expert certifies them.
  In this pilot that covers the anterior, posterior and transverse tibiofibular ligaments and the interosseous membrane where it forms the syndesmosis.
  A med student may flag problems there but does not certify. Ask the Open3D team first.
- Every "why it matters" line follows the usual 2/3-pass source check. Leg compartments:
  StatPearls lateral compartment, PMID 31335074, is a start; the other three need sources.
- Show the standard disclaimer. Note that anatomy varies and one model shows one version.
- Provide a text list of structures that selects them without dragging. Use labels as well as
  color. Show the fallback image without WebGL. Respect reduced motion.

**Pilot (ankle) is done when:** all three modes work at 390 px and offline after one open; size
budgets pass in tests; it has been measured on one iPhone and one Android; attribution is
live; a reviewer has checked the bones and large named ligaments; every nerve, vessel and syndesmosis ligament is expert-certified, hidden or marked "unreviewed".

**Out of scope for the ankle pilot:** spine, skull, full hand and foot. The whole-body rollout in
`specs/anatomy-3d-accuracy.md` now covers spine, hand and foot.
**Out of scope for v1:** organs, fracture simulation,
surgical approaches, AR, left/right anatomical variants, uploads.

## 9. Decisions (Mathew, 2026-12-21)

1. **Model files: CC BY-SA 4.0 accepted.** Our edited GLBs are published under it.
2. **App code: MIT** (`LICENSE`, scope in `LICENSE-SCOPE.md`). CC BY-SA still applies to the
   models themselves. Z-Anatomy asks that the app's code be shared; the repo is public.
3. **Growth plate: original 2D drawing.**
4. **Reviewer: a med student, to be named later.** Does not block building the pilot. Does
   block releasing it (section 8). Covers bones and large named ligaments only; an expert certifies nerves, vessels and small ligaments (Lisfranc, syndesmosis).
5. **Archive:** saved on Mathew's Desktop. Google Drive backup still to do, by Mathew, later.

## 10. Conflicts with existing files

- CLAUDE.md rule 4 and ATTRIBUTION.md cover images only. Extend both to 3D models.
- CLAUDE.md's stack list has no 3D library. Adding three.js needs a DECISIONS.md entry.

## Sources

[Open3DModel files](https://anatomytool.org/open3dmodel-create) (read via the Internet Archive) ·
[Open3DModel upper limb](https://anatomytool.org/node/63906) (same) ·
[Z-Anatomy repository](https://github.com/Z-Anatomy/Models-of-human-anatomy) ·
[Z-Anatomy license document](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/) ·
[BodyParts3D license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) ·
[Imperial meshes](https://zenodo.org/records/167808) ·
[Human Atlas](https://github.com/ashemag/human-atlas) ·
[Somakine](https://github.com/ivershuo/somakine) ·
[Open3D viewer](https://github.com/djansma/open3dviewer)
