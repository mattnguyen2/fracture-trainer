// Writes the app's own-model regions from the frozen files: content/anatomy/own-*.json and public/models/own-*.glb. See README.md.
// Every number and donor comes from tools/own-model/provenance, light-body.json and light-body-next.json. Only names and learner wording live here.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CACHE = process.env.OWN_MODEL_CACHE ?? join(homedir(), "Desktop/fracturely-own-model-cache");
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const fail = (m) => {
  throw new Error(m);
};

// Donor and tier wording: specs/full-skeleton-view.md sections 4 and 5.
const HER = "Donor: one woman, 59 (Visible Human Female). One person's bones, not an average.";
const HIM = "Donor: one man, 38 (Visible Human Male). Not the same person as the other regions.";
const NOT_CURRENT = "Courtesy of the U.S. National Library of Medicine. This model does not reflect the most current or accurate data available from NLM.";

const FUSED = "The scan shows no gap between the middle and end bone of this toe, so the line between them is drawn. They may be fused.";
const LITTLE = "The joint between the middle and end bone of the little finger hardly shows in the scan.";
const T5T6 = "At the left facet joint, a few millimetres of the upper facet of T6 are given to T5.";
const THIN = "Thinner than the scan can show, so its edges are drawn.";
/** Whole-bone Tier C. `drawn` only where the records say the surface is drawn, not seen. */
const TIER_C = {
  "third-toe-middle-phalanx": [FUSED, true], "third-toe-distal-phalanx": [FUSED, true],
  "fourth-toe-middle-phalanx": [FUSED, true], "fourth-toe-distal-phalanx": [FUSED, true],
  t5: [T5T6, false], t6: [T5T6, false],
  rib11: ["A dense tip about 10 mm long at the front is left out as calcified cartilage. It could be bone.", false],
  ethmoid: [THIN, true], "lacrimal-right": [THIN, true], "lacrimal-left": [THIN, true],
  "concha-right": ["Thin and curled. Its joints with the bones around it are drawn.", true],
  "concha-left": ["Thin and curled. Its joints with the bones around it are drawn.", true],
  vomer: ["A thin plate with drawn edges and an oval hole where the scan shows no bone.", true],
  ...Object.fromEntries([1, 8, 9, 10].map((n) => [`cartilage${n}`, ["Its edge shows in the scan, but at under two thirds of the points checked in the photographs.", true]])),
  ...Object.fromEntries([4, 6, 7].map((n) => [`cartilage${n}`, ["Traced, but its edge clears the two-thirds mark in the photographs by only a few points.", false]])),
};
/** Tier C by Mathew's decision (2026-12-25), after the file was frozen as traced. */
const TIER_C_SINCE = ["cartilage4", "cartilage6", "cartilage7"];
const TIER_C_EDGE = {
  ...Object.fromEntries([[1, "first"], [6, "fifth"], [7, "sixth"], [8, "seventh"], [9, "eighth"]].map(([n, up]) => [`rib${n}`, `Where its head meets the ${up} thoracic vertebra, the border hardly shows in the scan.`])),
  trapezoid: "Its joint with metacarpal 2 fades for about 5 mm at the back of the hand.",
  "metacarpal-2": "Its joint with the trapezoid fades for about 5 mm at the back of the hand.",
  "finger-5-middle-phalanx": LITTLE, "finger-5-distal-phalanx": LITTLE,
  "palatine-right": "Few of its joints show in the scan.", "palatine-left": "Few of its joints show in the scan.",
};
/** Her vertebrae in the Upper spine region, top first. Each is one frozen file. */
const HER_UPPER = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const ORDINAL = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth", 7: "seventh", 8: "eighth", 9: "ninth" };
/** Her vertebrae in the Neck region, top first. Built from C7 up. */
const HER_NECK = [1, 2, 3, 4, 5, 6, 7];
const NECK = HER_NECK.map((n) => `C${n}`).join(", ").replace(/, (C\d)$/, " and $1");
const NECK_LEFT = HER_NECK[0] === 1 ? "" : ` ${HER_NECK[0] === 2 ? "C1 is" : `C1 to C${HER_NECK[0] - 1} are`} not built yet.`;
/** Splits drawn through solid bone: the front edges of T3 and T4 are joined by a bridge. */
const BRIDGE = { 4: " Also the front of its top edge: solid bone joins it to T3, and the split between them is drawn, not seen.", 3: " Also the front of its bottom edge: solid bone joins it to T4, and the split between them is drawn, not seen." };
/** Vertebrae with Tier C zones: a piece of the mesh of its own, drawn paler. The rest of the bone is not Tier C. */
const SIDES = "Both side processes: their walls hardly show in the scan";
const TIER_C_ZONE = {
  "her-c1": "Both upper joint surfaces, facing the skull base, and the back of the front arch, facing the dens: the gaps there are so narrow that the edges show less clearly in the scan than the rest.",
  "her-c2": "Both side processes, with the artery hole in each: marked as in the rest of the neck, though here they show well. Also the left lower joint surface, and the front and tip of the dens: the gaps to C3, C1 and the skull base are so narrow there that the edges follow lines read by eye.",
  "her-c3": "Both side processes, with the artery hole in each: their thin walls show less clearly in the scan than the rest. Also the left upper joint surface and the back of the right lower joint surface: the gaps to C2 and C4 are so narrow there that the edges follow lines read by eye.",
  "her-c4": "Both side processes, with the artery hole in each: their thin walls show less clearly in the scan than the rest. Also the back third of the right upper joint surface: the gap to C3 is so narrow there that its edge follows a line read by eye.",
  "her-c5": "Both side processes, with the artery hole in each: their thin walls show less clearly in the scan than the rest.",
  "her-c6": "Both side processes, with the artery hole in each: their thin walls hardly show in the scan.",
  "her-c7": "Both side processes, with the artery hole in each: their walls hardly show in the scan.",
  ...Object.fromEntries(["v1", "v2"].map((v) => [v, `${SIDES}.`])),
  ...Object.fromEntries(["v4", "v5", "v6"].map((v) => [v, `${SIDES}. Also the surface drawn at the bases of its joints.`])),
  // T1 to T8 meet two ribs on each side, T9 one.
  ...Object.fromEntries(HER_UPPER.map((n) => [`her-t${n}`, `Both side processes, and both sides where the ${ORDINAL[n]} ${n < 9 ? `and ${ORDINAL[n + 1]} ` : ""}ribs meet it: the walls show less clearly in the scan than the rest.${BRIDGE[n] ?? ""}`])),
  "her-t10": "Both side processes, and both sides where the tenth ribs meet it: the walls show less clearly in the scan than the rest.",
  "her-t11": "Both side processes, and both sides where the eleventh ribs meet it: the walls hardly show in the scan.",
  "her-t12": "Both sides, where the twelfth ribs meet it: the border hardly shows in the scan.",
};
/** Bones Mathew recorded as donor size variants (DECISIONS.md 2026-12-21), with the measurements that failed. */
const VARIANT = {
  talus: ["talus length", "talus width", "talus height"],
  calcaneus: ["calcaneus axis length"],
  cuboid: ["cuboid height"],
  "medial-cuneiform": ["medial-cuneiform height"],
};

const NAMES = {
  "own-ankle": { tibia: "Distal tibia", fibula: "Distal fibula" },
  "own-pelvis-hip": { "hip-bone": "Right hip bone", "proximal-femur": "Proximal femur" },
  "own-lumbar": { "her-t10": "T10", "her-t11": "T11", "her-t12": "T12" },
  "own-upper-spine": Object.fromEntries(HER_UPPER.map((n) => [`her-t${n}`, `T${n}`])),
  "own-neck": Object.fromEntries(HER_NECK.map((n) => [`her-c${n}`, `C${n}`])),
  "own-ribs-sternum": { "sternal-body": "Body of sternum with xiphoid" },
};
/** Best views picked by hand, where the bone is hidden or tiny in the one bestView would pick (pixels counted at 390 px wide). */
const VIEW = {
  "own-foot": { "second-toe-proximal-phalanx": "sole", "third-toe-proximal-phalanx": "sole", "fourth-toe-proximal-phalanx": "sole" },
  "own-skull": { "palatine-right": "below", "palatine-left": "below", "hyoid-body": "back", "hyoid-right-horn": "right", "hyoid-left-horn": "left" },
  "own-wrist-hand": { "thumb-sesamoid-ulnar": "front" },
  "own-body": { fibula: "right", neck: "back", "upper-spine": "back" },
};
const FINGER = { 2: "Index finger", 3: "Middle finger", 4: "Ring finger", 5: "Little finger" };
function nameOf(region, id) {
  const fixed = NAMES[region]?.[id];
  if (fixed) return fixed;
  let m;
  if ((m = id.match(/^rib(\d+)$/))) return `Rib ${m[1]}`;
  if ((m = id.match(/^cartilage(\d+)$/))) return `Rib cartilage ${m[1]}`;
  if (/^[ctlv]\d+$/.test(id)) return id.toUpperCase();
  if ((m = id.match(/^finger-(\d)-(.+)$/))) return `${FINGER[m[1]]} ${m[2].replace(/-/g, " ")}`;
  if ((m = id.match(/^thumb-sesamoid-(.+)$/))) return `Thumb sesamoid, ${m[1]}`;
  if ((m = id.match(/^(.+)-(right|left)$/))) return `${m[2] === "right" ? "Right" : "Left"} ${m[1] === "concha" ? "inferior nasal concha" : `${m[1]}${/^(parietal|temporal|zygomatic|nasal|lacrimal|palatine)$/.test(m[1]) ? " bone" : ""}`}`;
  const words = id.replace(/-/g, " ").replace("hyoid right horn", "right horn of the hyoid").replace("hyoid left horn", "left horn of the hyoid").replace("hyoid body", "body of the hyoid");
  return words[0].toUpperCase() + words.slice(1);
}

/** `from`: frozen files that share one frame, joined in this order, each with the bones to keep when not all. Default: the file named like the region.
 * `note` shows in the viewer. `limits` and everything about donors, tiers and review show on the credits page only (Mathew, 2026-12-25). */
const REGIONS = [
  { id: "own-ankle", title: "Ankle", limb: true, credit: 2, note: "Right ankle as scanned, set to standing at the ankle. Only the lower ends of the tibia and fibula." },
  { id: "own-foot", title: "Foot", from: [["own-hindfoot"], ["own-forefoot"], ["own-ankle", ["talus"]]], limb: true, foot: true, credit: 3, note: "Right foot, from the talus to the toes, scanned lying down with the toes bent up. Not a standing foot or arch." },
  { id: "own-leg", title: "Leg", limb: true, credit: 5, note: "Whole right tibia and fibula." },
  { id: "own-thigh-knee", title: "Thigh and knee", from: [["own-thigh-knee"], ["own-patella"]], limb: true, credit: 7, note: "Whole right femur and kneecap, with the upper end of the tibia.", closeUp: ["knee", "Knee joint", [0.004, 0.354, -0.008], [0, 0.1, 1], 0.2], limits: "The wall behind the tip of the kneecap is uncertain by about 1 mm." },
  { id: "own-pelvis-hip", title: "Pelvis and hip", turned: true, credit: 8, note: "Both hip bones are from the scan. Turned and tilted as she lay, not a level standing pelvis.", limits: "Where the wall of the sacrum is too thin to see, its surface is a best estimate." },
  { id: "own-shoulder-arm", title: "Shoulder and arm", turned: true, credit: 9, note: "Right side, as she lay.", limits: "The blade of the scapula is too thin for the scan, so its thickness is not real." },
  { id: "own-elbow-forearm", title: "Elbow and forearm", turned: true, credit: 10, note: "Right side, bent and turned palm inward as she lay. Not a standing arm." },
  { id: "own-wrist-hand", title: "Wrist and hand", turned: true, credit: 11, note: "Right hand with the fingers bent, as she lay. Not a flat hand." },
  { id: "own-ribs-sternum", title: "Ribs and sternum", credit: 12, from: [["own-ribs-sternum"], ["own-rib-cartilage"]], note: "Right side only, with rib cartilage 1 to 10. Do not judge the shape or thickness of the cartilage.", limits: "The gaps between rib, cartilage and sternum are set by us, not seen. Calcified spots are counted as cartilage. Cartilage 8 runs higher than usual in this donor. The Cartilage switch says coming soon, but the rib cartilage already shows with the bones. The heads of ribs 6 to 9 were corrected on 2026-12-29, and those of ribs 1 and 2 on 2026-12-31." },
  { id: "own-spine", title: "Spine", credit: 13, note: "All 24 vertebrae, as he lay on the scan table. The curves are not those of a standing spine." },
  { id: "own-neck", title: "Neck", from: HER_NECK.map((n) => [`own-c${n}`]), credit: 22, zones: true, note: `Her own ${NECK}, as she lay in the scanner. Not the curve of a standing neck.${NECK_LEFT} T1 and below are in Upper spine.`,
    exploreOnly: "C1 to C7 are counted up from T1, the vertebra that carries the first rib.",
    own: Object.fromEntries(HER_NECK.map((n) => [`her-c${n}`, `C${n} because ${n === 7 ? "it sits right above T1, which carries the first rib" : `it is number ${8 - n} above T1, which carries the first rib`}.`])),
    limits: "Nothing here is in a game." },
  { id: "own-upper-spine", title: "Upper spine", from: HER_UPPER.map((n) => [`own-t${n}`]), credit: 21, zones: true, note: "Her own T1, T2, T3, T4, T5, T6, T7, T8 and T9, as she lay in the scanner. The neck is in Neck. T10 and below are in Lower spine.",
    exploreOnly: "T1 to T9 are named by the rib they carry.",
    own: Object.fromEntries(HER_UPPER.map((n) => [`her-t${n}`, `T${n} because it carries the ${ORDINAL[n]} rib.`])),
    limits: "Nothing here is in a game. The left ribs that meet these bones are not built. A bony spur at the lower right front corner of T8 is in the scan and is kept. So are the spurs on the front edges of T5 and T6, which nearly touch. The top spur of T5 meets a spur of T4, and the split between them was set by hand. Solid bone joins the front edges of T3 and T4, so the split there is drawn, not seen. A pit on the right side of T9, where rib 9 meets it, may not be real." },
  { id: "own-lumbar", title: "Lower spine", from: [["own-t10"], ["own-t11"], ["own-t12"], ["own-lumbar"]], credit: 19, zones: true, note: "Her own T10, T11 and T12 and the six vertebrae below them, V1 to V6, as she lay in the scanner. Not the curve of a standing spine.",
    exploreOnly: "V1 to V6 are places, counted down from the one below T12. They are not level names: do not read them as L1 to L6.",
    own: { "her-t10": "T10 because it carries the tenth rib.", "her-t11": "T11 because it carries the eleventh rib.", "her-t12": "T12 because it carries the twelfth rib." },
    limits: "This scan does not settle which level V1 to V6 are, so none is named as one. Nothing here is in a game. The left ribs that meet T10, T11 and T12 are not built. The front of the right side process of T10 is rough where rib 10 meets it, which may not be real. A pit on the right side of T11, where rib 11 meets it, may not be real. One small spot at the front right of T12 sits up to about 2 mm outside its wall. A little more surface drawn on V4, V5 and V6, mostly on the spinous process of V6, is not marked." },
  { id: "own-skull", title: "Skull", below: true, credit: 15, note: "Skull, jaw and hyoid as scanned, with the jaw open." },
];

/** Our ankle ligaments: one frozen file, in the frame of the ankle and hindfoot files, that both regions load when their switch is turned on.
 * [name, best view in Ankle, best view in Foot or null when it touches no foot bone, why it is Tier C]. */
const LIGAMENTS = {
  AITFL: ["Anterior inferior tibiofibular ligament (AITFL)", "front", null],
  "superficial-PITFL": ["Posterior inferior tibiofibular ligament (PITFL), superficial part", "back", null, "The fill between the bones may take in tissue that is not ligament."],
  "deep-PITFL": ["Posterior inferior tibiofibular ligament (PITFL), deep part", "back", null],
  "interosseous-ligament": ["Interosseous tibiofibular ligament", "front", null, "The bone outlines touch in the photographs here, so they cannot confirm its shape."],
  "interosseous-membrane": ["Interosseous membrane, lowest part", "front", null, "Only its lower third is here, cut flat at the top."],
  "deep-deltoid": ["Deltoid ligament, deep part", "back", "back"],
  "superficial-deltoid": ["Deltoid ligament, superficial part", "left", "left", "Its depth is a smooth fill between the points that could be read. The spring ligament at its lower edge is not modeled."],
  ATFL: ["Anterior talofibular ligament (ATFL)", "right", "right"],
  CFL: ["Calcaneofibular ligament (CFL)", "right", "right"],
  PTFL: ["Posterior talofibular ligament (PTFL)", "back", "back"],
};
const LIGAMENT_REGIONS = {
  "own-ankle": { view: 1, note: "Two of these end on the heel bone or navicular, which are shown in Foot." },
  "own-foot": { view: 2, note: "These run up to the tibia and fibula, which are shown in Ankle." },
};
const PHOTO_SOURCE = "NLM Visible Human Female, color photographs";
const LIGAMENT_LIMITS =
  "Ligaments: thickness is not real. Borders were read by eye, by one reader, on color photographs of the same donor. Open questions for a reviewer: the PTFL meets the fibula higher than published; the borders between the ATFL and CFL, and between the two deltoid layers, are a choice; the AITFL may be missing its upper fibers.";

/** Joint cartilage shells: one frozen file per region, loaded when the Cartilage switch is turned on. All drawn, all Tier C. `why`: per shell. */
const CARTILAGE = {
  "own-ankle": {
    file: "own-ankle-cartilage", credit: 17, view: { "talar-dome-cartilage": "front", "tibial-roof-cartilage": "front" }, card: "Thickness is not accurate.",
    note: "Cartilage continues down the sides of the ankle joint. Only the top of the talus and the roof above it are shown.",
    why: {
      "talar-dome-cartilage": "Where it ends at the inner front edge is a placeholder.",
      "tibial-roof-cartilage": "Where it ends at the back outer corner is a placeholder.",
    },
    limits: "Cartilage: thickness is not accurate. It is 0.6 mm all over, less where the joint is tight, not a measurement. Borders were read by eye, by one reader, on color photographs of the same donor. Open questions for a reviewer: where the dome ends at its inner front edge, where the roof ends at its back outer corner, and whether the roof border or the deep deltoid border is wrong where they overlapped. The roof was cut back there.",
  },
  "own-thigh-knee": {
    file: "own-knee-cartilage", credit: 18, view: { "medial-plateau-cartilage": "knee", "lateral-plateau-cartilage": "knee" }, card: "Thickness is not accurate. Condyle cartilage is not shown.",
    why: {
      "medial-plateau-cartilage": "A strip beside the tibial spine, where the bone turns steeply, is left out.",
      "lateral-plateau-cartilage": "A white layer under it in the photographs is not explained.",
    },
    limits: "Cartilage: thickness is not accurate. It is 0.6 mm all over, less where the joint is tight, not a measurement. Borders were read by eye, by one reader, on color photographs of the same donor. Condyle cartilage is left out because the lowest part of both condyles is missing from the photographs. The menisci are not shown. Open question for a reviewer: what the white layer between bone and cartilage on both plateaus is, and whether it moves their borders.",
  },
};

/** GLB header JSON, and each mesh node's triangles and box in metres. Handles the quantized app copies. */
function readGlb(bytes) {
  const g = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
  const nodes = g.nodes.filter((n) => n.mesh !== undefined).map((n) => {
    const prims = g.meshes[n.mesh].primitives;
    const box = [0, 1, 2].map((k) => {
      const ends = prims.flatMap((p) => {
        const a = g.accessors[p.attributes.POSITION];
        const unit = a.normalized ? { 5120: 127, 5122: 32767 }[a.componentType] ?? fail(`unexpected component type ${a.componentType}`) : 1;
        return [a.min[k], a.max[k]].map((v) => (v / unit) * (n.scale?.[k] ?? 1) + (n.translation?.[k] ?? 0));
      });
      return [Math.min(...ends), Math.max(...ends)];
    });
    return { name: n.name, extras: n.extras, triangles: prims.reduce((s, p) => s + g.accessors[p.indices].count / 3, 0), box, matrix: n.matrix };
  });
  return { nodes };
}
const round = (v) => v.map((x) => +x.toFixed(4));
const union = (boxes) => [0, 1, 2].map((k) => [Math.min(...boxes.map((b) => b[k][0])), Math.max(...boxes.map((b) => b[k][1]))]);
const middle = (box) => box.map(([a, b]) => (a + b) / 2);

/** Cameras that just fit the region. `turned` regions share the frozen leg's frame, about 30 degrees off her front (assembly.json legToBody). */
function viewsFor(box, r) {
  const target = middle(box);
  const distance = (Math.hypot(...box.map(([a, b]) => b - a)) / 2) * 1.05 / Math.sin((17.5 * Math.PI) / 180);
  const m = r.turned ? json(join(ROOT, "tools/own-model/assembly.json")).legToBody.flat() : null;
  const row = (k) => (m ? [m[k], m[4 + k], m[8 + k]] : [0, 1, 2].map((i) => +(i === k)));
  const front = row(2), right = row(0).map((v) => -v), back = front.map((v) => -v), left = right.map((v) => -v);
  const dirs = [["front", "Front", front], ["right", r.limb ? "Outer side" : "Right side", right], ["back", "Back", back], ["left", r.limb ? "Inner side" : "Left side", left]];
  if (r.foot) dirs.push(["top", "Top", [0, 0.985, 0.17]], ["sole", "Sole", [0, -0.985, 0.17]]);
  const views = dirs.map(([id, label, d]) => ({ id, label, position: round(target.map((t, k) => t + d[k] * distance)), target: round(target), d }));
  // The rest are never picked by bestView (no `d`).
  if (r.below) views.push({ id: "below", label: "From below", position: round(target.map((t, k) => t + [0, -0.94, 0.342][k] * distance)), target: round(target) });
  if (r.closeUp) {
    const [id, label, at, d, far] = r.closeUp;
    views.push({ id, label, position: round(at.map((t, k) => t + d[k] * far)), target: at });
  }
  return views;
}
const bestView = (views, center, box) => {
  const at = middle(box);
  const score = (v) => v.d.reduce((s, x, k) => s + x * (center[k] - at[k]), 0);
  return views.filter((v) => v.d).sort((a, b) => score(b) - score(a))[0].id;
};

/** Every whole bone a game may ask, found and named, in a fixed mixed order. The same rule as `inGames` in src/lib/anatomy.ts; tests compare them. */
const quizOf = (region, parts) =>
  parts
    .filter((s) => s.layer === "bone" && !s.tier && !s.drawn && !s.mirrored && !s.exploreOnly)
    .flatMap((s) => ["find", "name"].map((type) => ({ type, target: s.id, order: sha(`${region} ${type} ${s.id}`) })))
    .sort((a, b) => (a.order < b.order ? -1 : 1))
    .map(({ type, target }) => ({ type, target }));

function writeModel(region, bytes) {
  const file = `${region}.${sha(bytes).slice(0, 10)}.glb`;
  const dir = join(ROOT, "public/models");
  for (const f of readdirSync(dir)) if (f.startsWith(`${region}.`) && f !== file) unlinkSync(join(dir, f));
  writeFileSync(join(dir, file), bytes);
  return `/models/${file}`;
}
/** Shown without WebGL: the viewer's canvas on opening, 390 x 430 px at 2x. Take it again when the model or its first view changes. */
const still = (id, title) => ({ src: `/images/anatomy/${id}.webp`, alt: `${title} model, seen from the front.` });
const save = (region) => writeFileSync(join(ROOT, "content/anatomy", `${region.region}.json`), JSON.stringify(region, null, 2) + "\n");

function variantOf(id, size) {
  if (!VARIANT[id]) return undefined;
  const parts = VARIANT[id].map((k) => {
    const s = size[k] ?? fail(`no size "${k}"`);
    const what = k.split(" ").slice(1).join(" ");
    return `${what[0].toUpperCase()}${what.slice(1)} ${s.mm} mm, ${s.sd} SD above the published mean of ${s.published} mm (${s.source})`;
  });
  return { label: "Donor variant: larger than published averages", note: `${parts.join(". ")}.` };
}

/** Tier C zones are triangle ranges in the frozen file, and compression reorders triangles: they become a second piece of the mesh, marked tier C. */
function splitZones(doc, node) {
  const { zones, ...extras } = node.getExtras();
  if (!zones) return;
  node.setExtras(extras); // the ranges mean nothing in the app copy
  const ranges = Object.values(zones).filter((z) => z.tier === "C");
  if (!ranges.length) return;
  const mesh = node.getMesh();
  const [whole] = mesh.listPrimitives();
  const f = [...whole.getIndices().getArray()];
  const inZone = (i) => ranges.some((z) => Math.floor(i / 3) >= z.first && Math.floor(i / 3) < z.first + z.count);
  for (const tier of [null, "C"]) {
    const part = f.filter((_, i) => inZone(i) === Boolean(tier));
    const used = [...new Set(part)];
    const at = new Map(used.map((x, i) => [x, i]));
    const piece = doc.createPrimitive().setExtras(tier ? { tier } : {});
    for (const name of whole.listSemantics()) {
      const a = whole.getAttribute(name);
      piece.setAttribute(name, a.clone().setArray(new Float32Array(used.flatMap((x) => a.getElement(x, [])))));
    }
    mesh.addPrimitive(piece.setIndices(whole.getIndices().clone().setArray(new Uint16Array(part.map((x) => at.get(x))))));
  }
  whole.dispose();
}

/** Several frozen files in one app file, without the bones not in `keep`, compressed with the settings of the other app copies (tools/own-model/after-freeze.mjs). */
async function joined(files, keep) {
  const need = createRequire(join(CACHE, "apps/gltf/package.json"));
  const { NodeIO } = need("@gltf-transform/core");
  const { ALL_EXTENSIONS, EXTMeshoptCompression } = need("@gltf-transform/extensions");
  const { mergeDocuments, prune, quantize, reorder, unpartition } = need("@gltf-transform/functions");
  const { MeshoptEncoder } = need("meshoptimizer");
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  const doc = await io.readBinary(files[0]);
  for (const f of files.slice(1)) mergeDocuments(doc, await io.readBinary(f));
  const [scene, ...others] = doc.getRoot().listScenes();
  for (const s of others) {
    for (const n of s.listChildren()) scene.addChild(n);
    s.dispose();
  }
  for (const n of doc.getRoot().listNodes()) if (!keep.has(n.getName())) n.dispose();
  for (const n of doc.getRoot().listNodes()) splitZones(doc, n);
  await doc.transform(prune(), unpartition(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  return Buffer.from(await io.writeBinary(doc));
}

/** Stops when an app copy differs from the frozen meshes. */
function checkCopy(nodes, frozen) {
  for (const n of nodes) {
    const f = frozen.find((x) => x.name === n.name) ?? fail(`${n.name} is not in the frozen file`);
    const mm = Math.max(...n.box.flatMap((e, k) => e.map((v, i) => Math.abs(v - f.box[k][i]) * 1000)));
    if (n.triangles !== f.triangles || mm > 0.1) fail(`${n.name}: the compressed copy differs from the frozen mesh (${mm} mm)`);
  }
}

/** A frozen file and its record. Stops when they do not match. */
function frozenFile([id, only]) {
  const provenance = `tools/own-model/provenance/${id}.json`;
  const p = json(join(ROOT, provenance));
  const bytes = readFileSync(join(CACHE, "frozen", p.file));
  if (sha(bytes) !== p.sha256) fail(`${p.file}: frozen file does not match its provenance hash`);
  const bones = p.bones.filter((b) => !only || only.includes(b.id));
  if (only && bones.length !== only.length) fail(`${id}: a bone to keep is not in it`);
  return { p, provenance, only, bones, bytes, layer: id === "own-rib-cartilage" ? "cartilage" : "bone" };
}

const ligamentFile = (() => {
  const p = json(join(ROOT, "tools/own-model/provenance/own-ankle-ligaments.json"));
  const bytes = readFileSync(join(CACHE, "frozen", p.file));
  if (sha(bytes) !== p.sha256) fail(`${p.file}: frozen file does not match its provenance hash`);
  const app = readFileSync(join(CACHE, "frozen", p.file.replace(".glb", ".meshopt.glb")));
  checkCopy(readGlb(app).nodes, readGlb(bytes).nodes);
  for (const s of p.structures) if (Boolean(p.tierC[s.id]) !== Boolean((LIGAMENTS[s.id] ?? fail(`${s.id} has no name`))[3])) fail(`${s.id}: Tier C here and in provenance disagree`);
  const src = writeModel("own-ankle-ligaments", app);
  return { p, model: { src, attributionId: "attr-3d-16", bytes: app.length, triangles: p.triangles } };
})();
/** Cartilage for a region: its file and structures, or nothing. */
function cartilageOf(id) {
  const c = CARTILAGE[id];
  if (!c) return { structures: [], sources: [] };
  const provenance = `tools/own-model/provenance/${c.file}.json`;
  const p = json(join(ROOT, provenance));
  const bytes = readFileSync(join(CACHE, "frozen", p.file));
  const app = readFileSync(join(CACHE, "frozen", p.compressed.file));
  if (sha(bytes) !== p.sha256 || sha(app) !== p.compressed.sha256) fail(`${p.file}: frozen file does not match its provenance hash`);
  const frozen = readGlb(bytes).nodes;
  checkCopy(readGlb(app).nodes, frozen);
  const structures = p.structures.map((s) => {
    const node = `own_${s.id.replace(/-/g, "_")}_right`;
    const mesh = frozen.find((n) => n.name === node) ?? fail(`${node} is not in ${p.file}`);
    if (s.tier !== "C" || !s.drawn) fail(`${s.id}: not recorded as drawn, Tier C`);
    return {
      id: s.id, name: s.name, layer: "joint-cartilage", view: c.view[s.id], nodes: [node], side: "right", triangles: mesh.triangles,
      shapeNote: c.card, tier: "C", tierReason: c.why[s.id] ?? fail(`${s.id} has no reason`), drawn: true, sources: [PHOTO_SOURCE], expertGate: true,
    };
  });
  return {
    file: { src: writeModel(c.file, app), attributionId: `attr-3d-${c.credit}`, bytes: app.length, triangles: p.triangles, ...(c.note && { note: c.note }), limits: c.limits, frozen: { file: p.file, sha256: p.sha256, provenance } },
    structures,
    sources: [{ label: PHOTO_SOURCE, url: ligamentFile.p.source.from }],
  };
}
/** Ligaments for a region: the shared file and its structures, or nothing. */
function ligamentsOf(id) {
  const at = LIGAMENT_REGIONS[id];
  if (!at) return { structures: [], sources: [] };
  const { p, model } = ligamentFile;
  return {
    file: { ...model, note: at.note, limits: LIGAMENT_LIMITS, frozen: { file: p.file, sha256: p.sha256, provenance: "tools/own-model/provenance/own-ankle-ligaments.json" } },
    structures: p.structures.filter((s) => LIGAMENTS[s.id][at.view]).map((s) => {
      const [name, , , why] = LIGAMENTS[s.id];
      return {
        id: s.id.toLowerCase(), name, layer: "ligament", view: LIGAMENTS[s.id][at.view], nodes: [s.node], side: "right", triangles: s.triangles,
        shapeNote: "Its thickness is not real.", ...(why && { tier: "C", tierReason: why, drawn: true }), sources: [PHOTO_SOURCE], expertGate: true,
      };
    }),
    sources: [{ label: PHOTO_SOURCE, url: p.source.from }],
  };
}

const built = {};
for (const r of REGIONS) {
  const files = (r.from ?? [[r.id]]).map(frozenFile);
  const { p } = files[0];
  const frozen = files.flatMap((f) => readGlb(f.bytes).nodes);
  const male = /Visible Human Male/.test(p.source.donor);
  const structures = files.flatMap(({ p, bones, layer }) => bones.map((b) => {
    const recordedC = [...Object.keys(p.tierC ?? {}).flatMap((k) => k.split(", ")), ...TIER_C_SINCE];
    const triangles = p.qa.bones[b.id].triangles;
    if (frozen.find((n) => n.name === b.node)?.triangles !== triangles) fail(`${b.node}: triangle count differs from provenance`);
    const c = TIER_C[b.id], edge = TIER_C_EDGE[b.id], zone = TIER_C_ZONE[b.id];
    if (recordedC.includes(b.id) !== Boolean(c || edge || zone)) fail(`${b.id}: Tier C here and in provenance disagree`);
    return {
      id: b.id, name: nameOf(r.id, b.id), layer, view: "front", nodes: [b.node], side: b.side, triangles,
      ...(c && { tier: "C", tierReason: c[0], ...(c[1] && { drawn: true }) }),
      ...(edge && { tierCEdge: edge }),
      ...(zone && { tierCZone: zone }),
      ...(r.exploreOnly && { exploreOnly: true, shapeNote: r.own?.[b.id] ?? r.exploreOnly }),
      ...(variantOf(b.id, p.qa.size) && { variant: variantOf(b.id, p.qa.size) }),
      sources: [files[0].p.source.dataset], expertGate: true,
    };
  }));
  const untiered = structures.filter((s) => !s.tier).map((s) => s.id);
  const region = {
    region: r.id, title: r.title, packs: [], note: `${r.note} ${NOT_CURRENT}`, ...(r.limits && { limits: r.limits }), reviewStatus: "pending",
    donor: { id: male ? "Visible Human Male" : "Visible Human Female", label: male ? HIM : HER, ...(p.donorVariant && { variant: { label: p.donorVariant.label, note: p.donorVariant.short } }) },
    frozen: { file: p.file, sha256: p.sha256, triangles: structures.reduce((n, s) => n + s.triangles, 0), provenance: files[0].provenance,
      ...(files[1] && { with: files.slice(1).map((f) => ({ file: f.p.file, sha256: f.p.sha256, provenance: f.provenance, ...(f.only && { only: f.only }) })) }) },
    unsourced: [`Tier A or B: not recorded for any bone here (${untiered.length} without a tier).`, "Teaching lines and a source for each bone's name: none recorded."],
  };
  const lig = ligamentsOf(r.id), cart = cartilageOf(r.id);
  const layerFiles = { ...(lig.file && { ligaments: lig.file }), ...(cart.file && { cartilage: cart.file }) };
  const tail = { context: [], structures: [...structures, ...lig.structures, ...cart.structures], quiz: quizOf(r.id, structures), sources: [{ label: p.source.dataset, url: p.source.from }, ...(lig.file ? lig : cart).sources] };
  const app = files[1] || r.zones ? await joined(files.map((f) => f.bytes), new Set(structures.map((s) => s.nodes[0]))) : readFileSync(join(CACHE, "frozen", p.file.replace(".glb", ".meshopt.glb")));
  const nodes = readGlb(app).nodes;
  checkCopy(nodes, frozen);
  const box = union(nodes.map((n) => n.box));
  const views = viewsFor(box, r);
  for (const s of structures) s.view = VIEW[r.id]?.[s.id] ?? bestView(views, middle(nodes.find((n) => n.name === s.nodes[0]).box), box);
  const model = { src: writeModel(r.id, app), attributionId: `attr-3d-${String(r.credit).padStart(2, "0")}`, bytes: app.length, triangles: region.frozen.triangles };
  save({ ...region, model, ...(Object.keys(layerFiles).length && { layerFiles }), fallbackImage: still(r.id, r.title), views: views.map(({ id, label, position, target }) => ({ id, label, position, target })), ...tail });
  built[r.id] = { model, structures };
}

// The bodies: the light model and its parts. Each part opens the detailed regions that hold its bones.
// own-body passed its phone test. own-body-next passed on 2027-01-01: content/anatomy/index.json, "phoneGate".
const FOOT = ["own-foot", "own-ankle"];
/** The spine is three parts, one per region that holds it. Its names are in the regions' own words. */
const SPINE = { neck: "own-neck", "upper-spine": "own-upper-spine", lumbar: "own-lumbar" };
const cam = (id, label, x, z) => ({ id, label, position: [x, -0.542, z], target: [0, -0.542, 0] });
function body({ id, record, folder, credit, missing, limits = "" }) {
  const light = json(join(ROOT, "tools/own-model", record));
  const lightBytes = readFileSync(join(CACHE, "assembly", folder, light.file.name));
  if (sha(lightBytes) !== light.file.sha256) fail(`the light body does not match ${record}`);
  const structures = light.nodes.filter((n) => n.tappable).map((n) => {
    const opens = (n.target === "foot" ? FOOT : [n.opens === "patella" ? "own-thigh-knee" : `own-${n.opens}`]).map((region) => {
      const held = built[region].structures.map((s) => s.id);
      if (!n.bones.some((b) => held.includes(b))) fail(`${n.name}: none of its bones are in ${region}`);
      const r = REGIONS.find((x) => x.id === region);
      return { region, title: r.title, bytes: built[region].model.bytes };
    });
    const uncertain = [...n.tierC.map((b) => built[opens.map((o) => o.region).find((o) => built[o].structures.some((s) => s.id === b))].structures.find((s) => s.id === b).name)];
    return {
      id: n.name, name: n.label.split(". ")[0], layer: n.target === "rib-cartilage" ? "cartilage" : "bone", view: n.mirrored ? "left" : (VIEW["own-body"][n.name] ?? "front"), nodes: [n.name], triangles: n.triangles,
      ...(n.side && { side: n.side }),
      ...(n.mirrored && { mirrored: "Mirrored from the right. This is not her real left side, and detail is shown on the right side." }),
      ...(uncertain.length && { holdsTierC: `Holds parts that are Explore only: ${uncertain.join(", ")}.` }),
      ...(SPINE[n.target] && {
        exploreOnly: true,
        shapeNote: `${n.target === "lumbar" && n.bones.includes("her-t10") ? "T10 to T12 are named by the rib they carry. " : ""}${REGIONS.find((r) => r.id === SPINE[n.target]).exploreOnly}`,
        tierCZone: n.bones.filter((b) => TIER_C_ZONE[b]).map((b) => `${nameOf(SPINE[n.target], b)}: ${TIER_C_ZONE[b]}`).join(" "),
      }),
      opens, sources: ["NLM Visible Human Female"], expertGate: true,
    };
  });
  save({
    region: id, title: "Skeleton", packs: [], reviewStatus: "pending",
    note: `Lying in a scanner, not standing. A light model for finding your way, not for judging a bone's shape. The left arm, leg, ribs and rib cartilage are mirrored. Rib cartilage is simplified: do not judge its shape or thickness. ${missing ? `Not here: ${missing}. ` : ""}${NOT_CURRENT}`,
    limits: `The mirrored left rib cartilage is trimmed where it met the sternum or the right side.${limits}`,
    donor: { id: "Visible Human Female", label: HER },
    frozen: { file: light.file.name, sha256: light.file.sha256, triangles: light.triangles.drawn, provenance: `tools/own-model/${record}` },
    unsourced: ["Teaching lines and a source for each bone's name: none recorded."],
    model: { src: writeModel(id, lightBytes), attributionId: `attr-3d-${credit}`, bytes: lightBytes.length, triangles: light.triangles.drawn },
    fallbackImage: still(id, "Skeleton"),
    zoom: [0.3, 3.6],
    views: [cam("front", "Front", 0, 3), cam("right", "Right side", -3, 0), cam("back", "Back", 0, -3), cam("left", "Left side", 3, 0)],
    context: light.nodes.filter((n) => !n.tappable).map((n) => n.name),
    structures, quiz: quizOf(id, structures),
    sources: [{ label: "NLM Visible Human Female", url: "https://data.lhncbc.nlm.nih.gov/public/Visible-Human/Female-Images/" }],
  });
}
body({ id: "own-body", record: "light-body.json", folder: "", credit: 14, missing: "the vertebrae of her neck and chest", limits: " The heads of ribs 1, 2 and 6 to 9 are from before they were corrected in December 2026." });
body({ id: "own-body-next", record: "light-body-next.json", folder: "next", credit: 20 });
for (const [id, b] of Object.entries(built)) console.log(id, b.structures.length, "parts", `${b.model.triangles} triangles, ${b.model.bytes} bytes, ${b.model.src}`);
