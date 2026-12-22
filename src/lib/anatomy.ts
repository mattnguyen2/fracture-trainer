// 3D anatomy (specs/anatomy-3d.md): types, quiz logic and content checks. Pure, no three.js,
// so the reveal can ask "does this pack have a model?" without loading the viewer.

import packIndex from "../../content/anatomy/index.json";

export type AnatomyLayer = "bone" | "landmark" | "ligament" | "nerve" | "artery";

/** List order and labels. Only layers a region uses are shown. */
export const LAYERS: { id: AnatomyLayer; label: string }[] = [
  { id: "bone", label: "Bones" },
  { id: "landmark", label: "Landmarks" },
  { id: "ligament", label: "Ligaments" },
  { id: "nerve", label: "Nerves" },
  { id: "artery", label: "Arteries" },
];

/** The three show/hide switches in Explore. Landmarks are parts of bones, so they go with them. */
export type LayerGroup = "bones" | "ligaments" | "nerves-vessels";
export const LAYER_GROUPS: { id: LayerGroup; label: string; layers: AnatomyLayer[] }[] = [
  { id: "bones", label: "Bones", layers: ["bone", "landmark"] },
  { id: "ligaments", label: "Ligaments", layers: ["ligament"] },
  { id: "nerves-vessels", label: "Nerves & vessels", layers: ["nerve", "artery"] },
];
export const DEFAULT_GROUPS: ReadonlySet<LayerGroup> = new Set<LayerGroup>(["bones", "ligaments"]);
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
  /** Filled in only when an expert has certified this structure. Lifts the "Unreviewed" mark. */
  certified?: { by: string; date: string };
}

/** Source meshes that are small ligaments, so a new region cannot forget the gate. */
const SMALL_LIGAMENT_MESH = /tibiofibular ligament|interosseous membrane of leg|metatarsal.*ligament|lisfranc/i;

export const needsExpert = (s: AnatomyStructure): boolean => s.layer === "nerve" || s.layer === "artery" || s.expertGate === true;

/** Release gate (specs/anatomy-3d-accuracy.md section 10): shown in Explore with a badge, never quizzed. */
export const isUnreviewed = (s: AnatomyStructure): boolean => needsExpert(s) && !s.certified;

/** Ids on screen. A game never shows an unreviewed part, whatever the switches say in Explore. */
export function shownIds(r: AnatomyRegion, groups: ReadonlySet<LayerGroup>, game: boolean): Set<string> {
  return new Set(r.structures.filter((s) => (game ? !isUnreviewed(s) : groups.has(groupOf(s.layer)))).map((s) => s.id));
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

export interface AnatomyRegion {
  region: string;
  title: string;
  packs: string[];
  note: string;
  /** "pending" until a reviewer has checked the bones and large ligaments. The viewer says so while it is. */
  reviewStatus: "pending" | "reviewed";
  model: { src: string; attributionId: string; bytes: number; triangles: number };
  fallbackImage: { src: string; alt: string };
  build: Record<string, unknown>;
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
/** On opening, and with every layer on (specs/anatomy-3d-accuracy.md section 6). */
export const MAX_TRIANGLES_DEFAULT = 40_000;
export const MAX_TRIANGLES = 80_000;

const INDEX: Record<string, string> = packIndex.packs;

/** A row on the 3D Identifier page. Without a region it is not built yet. */
export interface HubEntry {
  title: string;
  region?: string;
  blurb?: string;
}
export const HUB: HubEntry[] = packIndex.hub;

/** The region a case pack opens in 3D, or null when it has no model. */
export function regionForPack(pack: string): string | null {
  return Object.hasOwn(INDEX, pack) ? INDEX[pack] : null;
}

export const allRegions = (): string[] => [...new Set(Object.values(INDEX))];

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

/** Find it: does this tap find the target? */
export function tapFinds(target: AnatomyStructure, tap: Tap): boolean {
  // A bone must be hit, or be the nearest thing to a tap on empty space: toe bones are smaller than a fingertip.
  if (target.layer === "bone") return (tap.find((t) => t.px === 0)?.id ?? closest(tap)) === target.id;
  const reach = target.layer === "ligament" ? FIND_GRAB_PX.ligament : FIND_GRAB_PX.thin;
  return tap.some((t) => t.id === target.id && t.px <= reach);
}

/** Name it: the target plus 3 others from the same layer, shuffled. Unreviewed parts are never an option. */
export function nameOptions(region: AnatomyRegion, targetId: string, rng: () => number): AnatomyStructure[] {
  const target = region.structures.find((s) => s.id === targetId);
  if (!target || isUnreviewed(target)) return [];
  const pool = region.structures.filter((s) => s.layer === target.layer && s.id !== targetId && !isUnreviewed(s));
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
  for (const s of r.structures) {
    if (ids.has(s.id)) err(`duplicate structure id "${s.id}"`);
    ids.add(s.id);
    if (!LAYERS.some((l) => l.id === s.layer)) err(`${s.id} has unknown layer "${s.layer}"`);
    if (!views.has(s.view)) err(`${s.id} has unknown view "${s.view}"`);
    if (Boolean(s.nodes?.length) === Boolean(s.position)) err(`${s.id} needs either nodes or a position`);
    if ((s.layer === "landmark") !== Boolean(s.position)) err(`${s.id}: landmarks, and only landmarks, have a position`);
    if (s.whyItMatters !== undefined && !s.whyItMatters.trim()) err(`${s.id} has an empty whyItMatters`);
    if (!s.expertGate && s.nodes?.some((n) => SMALL_LIGAMENT_MESH.test(n))) err(`${s.id} is a small ligament and needs expertGate`);
    if (s.certified && !(s.certified.by.trim() && s.certified.date.trim())) err(`${s.id} is certified without a name and date`);
    if (s.whyItMatters?.includes("\u2014")) err(`${s.id} uses an em dash`);
    if (s.sources.length === 0) err(`${s.id} has no source`);
    for (const l of s.sources) if (!labels.has(l)) err(`${s.id} cites unknown source "${l}"`);
    for (const n of s.nodes ?? []) {
      if (nodes.has(n)) err(`mesh "${n}" is used twice`);
      nodes.add(n);
    }
  }
  for (const n of r.context) if (nodes.has(n)) err(`context mesh "${n}" is also a structure`);
  for (const src of r.sources) {
    if (!r.structures.some((s) => s.sources.includes(src.label))) err(`source "${src.label}" is never cited`);
  }
  for (const q of r.quiz) {
    if (!ids.has(q.target)) err(`quiz target "${q.target}" does not exist`);
    else if (isUnreviewed(r.structures.find((s) => s.id === q.target)!)) err(`quiz target "${q.target}" is unreviewed`);
    else if (q.type === "name" && nameOptions(r, q.target, () => 0).length !== 4) err(`quiz "${q.target}" has too few same-layer distractors`);
  }
  for (const type of ["find", "name"] as const) if (!r.quiz.some((q) => q.type === type)) err(`no "${type}" questions`);
  return errors;
}
