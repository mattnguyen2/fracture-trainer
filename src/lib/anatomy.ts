// 3D anatomy (specs/anatomy-3d.md): types, quiz logic and content checks. Pure, no three.js,
// so the reveal can ask "does this pack have a model?" without loading the viewer.

import packIndex from "../../content/anatomy/index.json";

export type AnatomyLayer = "bone" | "cartilage" | "joint-cartilage" | "landmark" | "ligament" | "nerve" | "artery";

/** List order and labels. Only layers a region uses are shown. */
export const LAYERS: { id: AnatomyLayer; label: string }[] = [
  { id: "bone", label: "Bones" },
  { id: "cartilage", label: "Rib cartilage" },
  { id: "joint-cartilage", label: "Cartilage" },
  { id: "landmark", label: "Landmarks" },
  { id: "ligament", label: "Ligaments" },
  { id: "nerve", label: "Nerves" },
  { id: "artery", label: "Arteries" },
];

/** The show/hide switches in Explore. Landmarks are parts of bones and rib cartilage holds the sternum, so both go with them. */
export type LayerGroup = "bones" | "ligaments" | "cartilage" | "nerves-vessels";
export const LAYER_GROUPS: { id: LayerGroup; label: string; layers: AnatomyLayer[] }[] = [
  { id: "bones", label: "Bones", layers: ["bone", "cartilage", "landmark"] },
  { id: "ligaments", label: "Ligaments", layers: ["ligament"] },
  { id: "cartilage", label: "Cartilage", layers: ["joint-cartilage"] },
  { id: "nerves-vessels", label: "Nerves & vessels", layers: ["nerve", "artery"] },
];
const DEFAULT_GROUPS: ReadonlySet<LayerGroup> = new Set<LayerGroup>(["bones", "ligaments"]);
/** Switches that are on when a region opens. A layer with a file of its own starts off, so only the bones load. */
export const openingGroups = (r: AnatomyRegion): ReadonlySet<LayerGroup> => new Set([...DEFAULT_GROUPS].filter((g) => !r.layerFiles?.[g]));
/** "soon" is a disabled switch beside Bones, for what our own regions do not have yet. Null: no switch. */
export const switchFor = (r: AnatomyRegion, group: LayerGroup): "live" | "soon" | null =>
  r.structures.some((s) => groupOf(s.layer) === group) ? "live" : r.donor && (group === "ligaments" || group === "cartilage") ? "soon" : null;
export const groupOf = (layer: AnatomyLayer): LayerGroup => LAYER_GROUPS.find((g) => g.layers.includes(layer))!.id;

type Vec3 = [number, number, number];

export interface AnatomyStructure {
  id: string;
  name: string;
  layer: AnatomyLayer;
  /** Camera view that shows it best. */
  view: string;
  /** Exact mesh names in the source model. A landmark has `position` instead. */
  nodes?: string[];
  /** A point placed by us on the model, for parts of a bone that are not separate meshes. */
  position?: Vec3;
  /** How a landmark's point was chosen, in words that can be checked against the mesh. */
  rule?: string;
  /** One sourced teaching sentence. Left out when no source has been found yet: the learner then sees the name only. */
  whyItMatters?: string;
  /** Each matches a sources[].label. */
  sources: string[];
  /** A small ligament (syndesmosis, Lisfranc): needs an expert, like every nerve and vessel. */
  expertGate?: boolean;
  /** Filled in only when an expert has certified this structure. Lets it into the games. */
  certified?: { by: string; date: string };
  /** C = the whole bone is uncertain: paler, never in a game. Other tiers are left out until one is recorded. */
  tier?: "C";
  tierReason?: string;
  /** Tier C because its surface is drawn, not seen in the scan. */
  drawn?: boolean;
  /** One joint edge is uncertain, the rest of the bone is not. */
  tierCEdge?: string;
  /** Part of the bone is Tier C: a piece of the mesh marked tier C in the file, drawn paler. */
  tierCZone?: string;
  /** Never in a game, because its name is not certain. */
  exploreOnly?: true;
  variant?: Variant;
  /** What not to read from the shape. On the card, unlike tiers and review status. */
  shapeNote?: string;
  /** Body view only. */
  mirrored?: string;
  holdsTierC?: string;
  /** From another donor: see-through, off until its switch is on, and `label` stays on screen while it is. */
  ghost?: { toggle: string; label: string; off: string; card: string };
  /** Detailed regions this part opens. */
  opens?: { region: string; title: string; bytes: number }[];
}

export interface Variant {
  label: string;
  note: string;
}

/** Source meshes that are small ligaments, so a new region cannot forget the gate. */
const SMALL_LIGAMENT_MESH = /tibiofibular ligament|interosseous membrane of leg|metatarsal.*ligament|lisfranc/i;

/** Our own meshes. Skull and spine meshes have no own_ prefix, which is why a region's `donor` counts too. */
const OWN_MESH = /^own[_-]/i;

export const needsExpert = (s: AnatomyStructure): boolean => s.layer === "nerve" || s.layer === "artery" || s.expertGate === true;

/** No named expert has checked it. Said on the credits page only (Mathew, 2026-12-25). */
export const isUnreviewed = (s: AnatomyStructure): boolean => needsExpert(s) && !s.certified;

/** Kept off the screen in games until an expert has checked it. Naming a whole bone does not need one (Mathew, 2026-12-26). */
export const isGated = (s: AnatomyStructure): boolean => isUnreviewed(s) && s.layer !== "bone";

/** May be asked, or offered as an answer. Tier C, drawn parts and cartilage stay out even after an expert certifies them. */
export const inGames = (s: AnatomyStructure): boolean =>
  !isGated(s) && s.tier !== "C" && !s.drawn && s.layer !== "cartilage" && s.layer !== "joint-cartilage" && !s.ghost && !s.mirrored && !s.exploreOnly;

/** "the talus", but "L2" and "rib 3": numbered bones take no article, and vertebrae keep their capital. */
export const inSentence = (name: string): string => {
  const lower = /^[A-Z]\d/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);
  return /\d$/.test(name) ? lower : `the ${lower}`;
};

/** Ids on screen. A game hides gated parts, whatever the switches say in Explore. Tier C bones stay, or levels would be
 * miscounted, and so do mirrored ones, or half a skeleton would show.
 * The ghost has its own switch. */
export function shownIds(r: AnatomyRegion, groups: ReadonlySet<LayerGroup>, game: boolean, ghost = false): Set<string> {
  return new Set(
    r.structures.filter((s) => (game ? !isGated(s) && !s.ghost : groups.has(groupOf(s.layer)) && (ghost || !s.ghost))).map((s) => s.id),
  );
}

export interface AnatomyView {
  id: string;
  label: string;
  position: Vec3;
  target: Vec3;
  /** Zoomed in on small parts. Find it starts here for them, because they are too small to tap from the front. */
  closeUp?: boolean;
}

export interface AnatomyQuizItem {
  type: "find" | "name";
  target: string;
}

export interface ModelFile {
  src: string;
  attributionId: string;
  bytes: number;
  triangles: number;
}

export interface AnatomyRegion {
  region: string;
  title: string;
  packs: string[];
  note: string;
  /** Where the shape is uncertain. Credits page only, like donor, tiers and variants. */
  limits?: string;
  /** "pending" until a reviewer has checked the bones and large ligaments. */
  reviewStatus: "pending" | "reviewed";
  /** Set on every region made of our own meshes. Requires expertGate on all of its parts. */
  donor?: { id: string; label: string; variant?: Variant };
  model: ModelFile;
  /** Files of our own for one switch each, loaded when it is first turned on. Regions may share a file, so it can hold meshes a region does not name.
   * `note` shows while the switch is on. `limits` is for the credits page only. */
  layerFiles?: Partial<Record<LayerGroup, ModelFile & { note?: string; limits: string }>>;
  /** Shown without WebGL. */
  fallbackImage: { src: string; alt: string };
  /** Camera distance limits in metres, when the usual ones do not fit. */
  zoom?: [min: number, max: number];
  views: AnatomyView[];
  /** Meshes shown for orientation only: dimmed, not selectable. */
  context: string[];
  structures: AnatomyStructure[];
  quiz: AnatomyQuizItem[];
  sources: { label: string; url: string }[];
}

/** Budgets from the spec, section 6. */
export const MAX_MODEL_BYTES = 400 * 1024;
export const MAX_ALL_MODELS_BYTES = 5 * 1024 * 1024;
/**
 * On opening, and with every layer on (specs/anatomy-3d-accuracy.md section 6). The regions of our own bones over these limits
 * were released by name after the phone test (specs/phone-frame-rate-test.md section 10); tests/anatomy.test.ts lists them.
 */
export const MAX_TRIANGLES_DEFAULT = 40_000;
export const MAX_TRIANGLES = 80_000;

const INDEX: Record<string, string> = packIndex.packs;

/** A row on the 3D Identifier page. */
export interface HubEntry {
  title: string;
  region: string;
  blurb: string;
}
interface HubIndex {
  packs: Record<string, string>;
  /** The region Name it and Find it run on. */
  games: { title: string; region: string };
  /** The skeleton: first on the page. */
  hero: HubEntry;
  groups: { title: string; regions: HubEntry[] }[];
}

/** `phoneGate` in content/anatomy/index.json: the light body that waits for its phone test (specs/phone-frame-rate-test.md section 11). */
export interface PhoneGate {
  file: string;
  sha256: string;
  /** Filled in once that exact file has passed. Opens the hub in `next`. */
  passed: { date: string; phone: string; system: string } | null;
}
export const PHONE_GATE = packIndex.phoneGate as PhoneGate;
/** The hub before the phone test has passed, and after. */
export const hubFor = (passed: boolean): HubIndex => (passed ? { ...packIndex, ...packIndex.next } : packIndex);
export const HUB: HubIndex = hubFor(PHONE_GATE.passed !== null);

/** The region a case pack opens in 3D, or null when it has no model. */
export function regionForPack(pack: string): string | null {
  return Object.hasOwn(INDEX, pack) ? INDEX[pack] : null;
}

/** Every released region. From the hub as well as the packs: a region with no case pack is still a region. */
export const allRegions = (index: HubIndex = HUB): string[] => [
  ...new Set([index.hero.region, ...index.groups.flatMap((g) => g.regions.map((h) => h.region)), index.games.region, ...Object.values(index.packs)]),
];

/** Every model file these regions load, once each. */
export const modelFiles = (regions: AnatomyRegion[]): ModelFile[] => [
  ...new Map(regions.flatMap((r) => [r.model, ...Object.values(r.layerFiles ?? {})]).map((m) => [m.src, m])).values(),
];

export const formatSize = (bytes: number): string =>
  bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** What a tap touched: structure ids first hit at points around the finger, with the distance in CSS pixels (0 = dead center). */
export type Tap = { id: string; px: number }[];

const THIN: AnatomyLayer[] = ["nerve", "artery", "landmark"];
/** A nerve this close to the finger beats the bone under it. Any wider, and bones next to a nerve cannot be tapped. */
const EXPLORE_GRAB_PX = 8;
/** Find it: how near counts. Wider than Explore, because only one structure is being looked for. */
const FIND_GRAB_PX = { thin: 22, ligament: 8 };

const closest = (tap: Tap) => [...tap].sort((a, b) => a.px - b.px)[0]?.id ?? null;

/** The structure a tap selects, or null for empty space. */
export function resolveTap(tap: Tap, layerOf: (id: string) => AnatomyLayer): string | null {
  const center = tap.find((t) => t.px === 0);
  if (center && THIN.includes(layerOf(center.id))) return center.id;
  return closest(tap.filter((t) => t.px <= EXPLORE_GRAB_PX && THIN.includes(layerOf(t.id)))) ?? center?.id ?? closest(tap);
}

/** Find it: a mirrored left bone counts as the right one it was copied from, "femur-left" as "femur". */
export const unmirrorTap = (r: AnatomyRegion, tap: Tap): Tap =>
  tap.map((t) => (r.structures.find((s) => s.id === t.id)?.mirrored ? { ...t, id: t.id.replace(/-left$/, "") } : t));

/** Find it: does this tap find the target? */
export function tapFinds(target: AnatomyStructure, tap: Tap): boolean {
  // A bone must be hit, or be the nearest thing to a tap on empty space: toe bones are smaller than a fingertip.
  if (target.layer === "bone") return (tap.find((t) => t.px === 0)?.id ?? closest(tap)) === target.id;
  const reach = target.layer === "ligament" ? FIND_GRAB_PX.ligament : FIND_GRAB_PX.thin;
  return tap.some((t) => t.id === target.id && t.px <= reach);
}

/** Name it: the target plus up to 3 others from the same layer, shuffled. Parts kept out of games are never an option. */
export function nameOptions(region: AnatomyRegion, targetId: string, rng: () => number): AnatomyStructure[] {
  const target = region.structures.find((s) => s.id === targetId);
  if (!target || !inGames(target)) return [];
  const pool = region.structures.filter((s) => s.layer === target.layer && s.id !== targetId && inGames(s));
  const shuffled = shuffle(pool, rng).slice(0, 3);
  return shuffle([target, ...shuffled], rng);
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Content errors for one region, in plain words. Empty when it is fine. */
export function validateRegion(r: AnatomyRegion): string[] {
  const errors: string[] = [];
  const err = (m: string) => errors.push(`${r.region}: ${m}`);
  const labels = new Set(r.sources.map((s) => s.label));
  const views = new Set(r.views.map((v) => v.id));
  const ids = new Set<string>();
  const nodes = new Set<string>();
  if (!r.donor && /\/own-/.test(r.model.src)) err("is our own model and needs a donor");
  for (const s of r.structures) {
    if (ids.has(s.id)) err(`duplicate structure id "${s.id}"`);
    ids.add(s.id);
    if (!LAYERS.some((l) => l.id === s.layer)) err(`${s.id} has unknown layer "${s.layer}"`);
    if (!views.has(s.view)) err(`${s.id} has unknown view "${s.view}"`);
    if (Boolean(s.nodes?.length) === Boolean(s.position)) err(`${s.id} needs either nodes or a position`);
    if ((s.layer === "landmark") !== Boolean(s.position)) err(`${s.id}: landmarks, and only landmarks, have a position`);
    if (s.whyItMatters !== undefined && !s.whyItMatters.trim()) err(`${s.id} has an empty whyItMatters`);
    if (!s.expertGate && s.nodes?.some((n) => SMALL_LIGAMENT_MESH.test(n))) err(`${s.id} is a small ligament and needs expertGate`);
    if (!s.expertGate && (r.donor || s.nodes?.some((n) => OWN_MESH.test(n)))) err(`${s.id} is our own mesh and needs expertGate`);
    if ((s.tier === "C") !== Boolean(s.tierReason)) err(`${s.id}: Tier C, and only Tier C, has a tierReason`);
    if (s.certified && !(s.certified.by.trim() && s.certified.date.trim())) err(`${s.id} is certified without a name and date`);
    if (s.whyItMatters?.includes("\u2014")) err(`${s.id} uses an em dash`);
    if (s.sources.length === 0) err(`${s.id} has no source`);
    for (const l of s.sources) if (!labels.has(l)) err(`${s.id} cites unknown source "${l}"`);
    for (const n of s.nodes ?? []) {
      if (nodes.has(n)) err(`mesh "${n}" is used twice`);
      nodes.add(n);
    }
  }
  for (const n of r.context) {
    if (nodes.has(n)) err(`context mesh "${n}" is also a structure`);
    if (OWN_MESH.test(n)) err(`context mesh "${n}" is our own and needs to be a structure with expertGate`);
  }
  for (const src of r.sources) {
    if (!r.structures.some((s) => s.sources.includes(src.label))) err(`source "${src.label}" is never cited`);
  }
  for (const q of r.quiz) {
    if (!ids.has(q.target)) err(`quiz target "${q.target}" does not exist`);
    else if (isGated(r.structures.find((s) => s.id === q.target)!)) err(`quiz target "${q.target}" is unreviewed`);
    else if (!inGames(r.structures.find((s) => s.id === q.target)!)) err(`quiz target "${q.target}" is Explore only`);
    else if (q.type === "name" && nameOptions(r, q.target, () => 0).length < (r.donor ? 2 : 4)) err(`quiz "${q.target}" has too few same-layer distractors`);
  }
  // With nothing to ask, the region is Explore only.
  if (r.structures.some(inGames)) for (const type of ["find", "name"] as const) if (!r.quiz.some((q) => q.type === type)) err(`no "${type}" questions`);
  return errors;
}
