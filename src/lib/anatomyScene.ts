// The three.js scene behind the 3D anatomy viewer. Only ever loaded with the viewer itself.
// Draws while something moves (a finger, its glide, a fade), then stops, so an open viewer at rest costs no battery.

import {
  Box3,
  DirectionalLight,
  Fog,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Sphere,
  SphereGeometry,
  Spherical,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { AnatomyLayer, AnatomyRegion, Tap } from "./anatomy";
import { motionOK } from "./motion";

const COLOR: Record<AnatomyLayer | "context" | "selected" | "tierC" | "ligamentTierC" | "jointCartilageTierC" | "ghost", number> = {
  bone: 0xe8dcc0,
  cartilage: 0x9db4c0,
  "joint-cartilage": 0x8fb8d0,
  landmark: 0xff8a70,
  ligament: 0x4fd1b5,
  nerve: 0xfacc15,
  artery: 0xe5383b,
  tierC: 0xffffff,
  ligamentTierC: 0xc4f0e6,
  jointCartilageTierC: 0xc3dcea,
  ghost: 0xa9a3e0,
  context: 0x8f8876,
  selected: 0x7dd3fc,
};
/** Paler colors for Tier C. */
const PALE: Partial<Record<AnatomyLayer, keyof typeof COLOR>> = { ligament: "ligamentTierC", "joint-cartilage": "jointCartilageTierC" };
const GHOST_OPACITY = 0.4;
/** What is left of the other parts when one is shown alone. */
const SOLO_OPACITY = 0.22;
/** The page behind the model (canvas in globals.css): the far side sinks into it a little. */
const DEPTH_COLOR = 0x0e1b1e;
const FADE_MS = 240;
const TURN_MS = 480;
/** Share of the remaining turn or zoom made in each frame. Lower glides longer. */
const DAMPING = 0.09;
const ZOOM_EASE = 0.18;
const PIN_RADIUS_M = 0.0035;
const MAX_PIXEL_RATIO = 2;
/** Tap samples in CSS pixels: about a fingertip. */
const TAP_RINGS_PX = [8, 16, 22];
const TAP_MOVE_PX = 8;

export interface AnatomyScene {
  /** Add one of the region's layer files. Meshes the region does not name are left out. */
  addLayer(model: ArrayBuffer): Promise<void>;
  setView(id: string): void;
  /** Show these structures and hide the rest. Unnamed context parts follow the bones. */
  setShown(ids: ReadonlySet<string>): void;
  /** Color one structure. `solo` also fades the rest, so it shows through whatever is in front. */
  highlight(id: string | null, solo?: boolean): void;
  setOnTap(fn: (tap: Tap) => void): void;
  dispose(): void;
}

/** Throws when WebGL is unavailable. */
export function createRenderer(): WebGLRenderer {
  return new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
}

export async function createAnatomyScene(
  renderer: WebGLRenderer,
  box: HTMLElement,
  region: AnatomyRegion,
  model: ArrayBuffer,
  onLost: () => void,
): Promise<AnatomyScene> {
  const parse = (file: ArrayBuffer) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, "");
  const gltf = await parse(model);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.01, 10);
  // Studio light: a warm key from the upper left, a cool rim from behind, and a soft fill so no side is ever black.
  // Key and rim follow the viewer, so every side is lit the same way.
  scene.add(new HemisphereLight(0xeaf4f1, 0x6d8a90, 1.35));
  const key = new DirectionalLight(0xfff8f0, 2.3);
  key.position.set(-0.6, 0.8, 0.9);
  const rim = new DirectionalLight(0xa8dce6, 2.4);
  rim.position.set(0.8, 0.5, -0.9);
  camera.add(key, key.target, rim, rim.target);
  scene.add(camera, gltf.scene);
  const depth = new Fog(DEPTH_COLOR);
  scene.fog = depth;
  const radius = new Box3().setFromObject(gltf.scene).getBoundingSphere(new Sphere()).radius;
  const animated = motionOK();

  const byId = new Map(region.structures.map((s) => [s.id, s]));
  const byNode = new Map(region.structures.flatMap((s) => (s.nodes ?? []).map((n) => [n, s.id])));
  /** `opacity` is the part's own, `alpha` is on screen now, `goal` is where it is heading: 0 is hidden. */
  const parts: { mesh: Mesh; id: string; material: MeshStandardMaterial; color: number; opacity: number; alpha: number; goal: number }[] = [];
  const addPart = (mesh: Mesh, id: string) => {
    const s = byId.get(id);
    const color = COLOR[!s ? "context" : s.ghost ? "ghost" : s.tier === "C" || mesh.geometry.userData.tier === "C" ? (PALE[s.layer] ?? "tierC") : s.layer];
    const opacity = s?.ghost ? GHOST_OPACITY : 1;
    const material = new MeshStandardMaterial({ color, roughness: 0.95, opacity, transparent: opacity < 1, depthWrite: opacity === 1 });
    mesh.material = material;
    mesh.visible = false;
    parts.push({ mesh, id, material, color, opacity, alpha: 0, goal: 0 });
  };
  const meshesOf = (root: Object3D) => {
    const found: { mesh: Mesh; id: string }[] = [];
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      // A mesh with several primitives becomes a group; the structure id is then on the parent.
      // Our own files are matched by mesh name, which the loader keeps in userData.
      let holder: Object3D | null = o;
      while (holder && holder.userData.structure === undefined && !byNode.has(holder.userData.name)) holder = holder.parent;
      found.push({ mesh: o, id: (holder && (byNode.get(holder.userData.name) ?? (holder.userData.structure as string))) ?? "" });
    });
    return found;
  };
  for (const { mesh, id } of meshesOf(gltf.scene)) addPart(mesh, id);
  const pin = new SphereGeometry(PIN_RADIUS_M, 20, 14);
  for (const s of region.structures) {
    if (!s.position) continue;
    const mesh = new Mesh(pin);
    mesh.position.set(...s.position);
    scene.add(mesh);
    addPart(mesh, s.id);
  }

  const canvas = renderer.domElement;
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = animated;
  controls.dampingFactor = DAMPING;
  controls.enableZoom = false; // OrbitControls glides a turn but not a zoom, so zoom is done here
  [controls.minDistance, controls.maxDistance] = region.zoom ?? [0.08, 1.4];

  /** Distance the zoom is heading for. Null: not zooming. */
  let zoomTo: number | null = null;
  const zoomBy = (factor: number) => {
    turn = null;
    zoomTo = MathUtils.clamp((zoomTo ?? controls.getDistance()) * factor, controls.minDistance, controls.maxDistance);
    draw();
  };
  const setDistance = (d: number) => camera.position.sub(controls.target).setLength(d).add(controls.target);

  /** The camera on its way to a view, around the model instead of through it. */
  let turn: { at: number; from: Spherical; to: Spherical; fromTarget: Vector3; toTarget: Vector3 } | null = null;
  const stopGlide = () => {
    controls.enableDamping = false;
    controls.update(); // without damping, what is left of a glide is used up at once
    controls.enableDamping = animated;
  };

  /** Moves everything one frame on. True while there is more to do; a glide asks for its own next frame by "change". */
  const step = (ms: number): boolean => {
    let more = false;
    for (const p of parts) {
      if (p.alpha === p.goal) continue;
      const by = animated ? ms / FADE_MS : 1;
      p.alpha = MathUtils.clamp(p.goal, p.alpha - by, p.alpha + by);
      more ||= p.alpha !== p.goal;
      const seeThrough = p.alpha < 1;
      p.mesh.visible = p.alpha > 0;
      p.material.opacity = p.alpha;
      if (p.material.transparent !== seeThrough) {
        p.material.transparent = seeThrough;
        p.material.needsUpdate = true;
      }
      // A solid part stays solid to itself while it fades. One that settles see-through does not hide what is behind it.
      p.material.depthWrite = p.opacity === 1 && p.goal !== SOLO_OPACITY;
    }
    if (turn) {
      turn.at = Math.min(1, turn.at + ms / TURN_MS);
      const t = 1 - (1 - turn.at) ** 3;
      const { from, to } = turn;
      const at = new Spherical(MathUtils.lerp(from.radius, to.radius, t), MathUtils.lerp(from.phi, to.phi, t), MathUtils.lerp(from.theta, to.theta, t));
      controls.target.lerpVectors(turn.fromTarget, turn.toTarget, t);
      camera.position.setFromSpherical(at).add(controls.target);
      if (turn.at === 1) turn = null;
      else more = true;
    }
    if (zoomTo !== null) {
      const now = controls.getDistance();
      const near = Math.abs(zoomTo / now - 1) < 0.002;
      setDistance(near || !animated ? zoomTo : MathUtils.lerp(now, zoomTo, ZOOM_EASE));
      if (near || !animated) zoomTo = null;
      else more = true;
    }
    return more;
  };

  let frame = 0;
  let last = 0;
  const draw = () => {
    if (frame) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      const more = step(last ? Math.min(now - last, 50) : 16);
      controls.update();
      const distance = controls.getDistance();
      depth.near = distance - radius * 0.3;
      depth.far = distance + radius * 4;
      renderer.render(scene, camera);
      if (more) draw();
      last = frame ? now : 0;
    });
  };
  controls.addEventListener("change", draw);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(box);

  const raycaster = new Raycaster();
  const firstHit = (x: number, y: number): string | null => {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(new Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2), camera);
    // Raycaster ignores `visible`, so hidden layers, and those fading out, are left out here.
    const hit = raycaster.intersectObjects(parts.filter((p) => p.goal > 0).map((p) => p.mesh), false)[0];
    return (hit && parts.find((p) => p.mesh === hit.object)?.id) || null;
  };
  let onTap: (tap: Tap) => void = () => {};
  let down: { x: number; y: number; id: number } | null = null;
  /** Fingers on the model, for the pinch. */
  const fingers = new Map<number, { x: number; y: number }>();
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const pointerMove = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return;
    const before = fingers.size === 2 ? spread() : 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) zoomBy(before / Math.max(1, spread()));
  };
  const pointerGone = (e: PointerEvent) => fingers.delete(e.pointerId);
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    // A trackpad pinch arrives as a wheel with ctrlKey, in much smaller steps.
    zoomBy(Math.exp(MathUtils.clamp(e.deltaY, -100, 100) * (e.ctrlKey ? 0.01 : 0.0015)));
  };
  const pointerDown = (e: PointerEvent) => {
    turn = null;
    if (e.pointerType === "touch") fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; // a second finger is a pinch, not a tap
  };
  const pointerUp = (e: PointerEvent) => {
    const d = down;
    down = null;
    if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > TAP_MOVE_PX) return;
    const tap = new Map<string, number>(); // id -> nearest distance; rings go outward, so the first one stands
    const probe = (px: number, angle: number) => {
      const id = firstHit(e.clientX + Math.cos(angle) * px, e.clientY + Math.sin(angle) * px);
      if (id && !tap.has(id)) tap.set(id, px);
    };
    probe(0, 0);
    for (const px of TAP_RINGS_PX) for (let i = 0; i < 8; i++) probe(px, (i / 8) * Math.PI * 2);
    onTap([...tap].map(([id, px]) => ({ id, px })));
  };
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("lostpointercapture", pointerGone); // OrbitControls captures every finger, so this is its one sure end
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("webglcontextlost", lost);

  let shown: (id: string) => boolean = () => false;
  let lit: string | null = null;
  let alone = false;
  const paint = () => {
    for (const p of parts) {
      const on = lit !== null && p.id === lit;
      p.material.color.set(on ? COLOR.selected : p.color);
      p.material.emissive.set(on ? COLOR.selected : 0x000000);
      p.material.emissiveIntensity = on ? 0.1 : 0;
      p.goal = !shown(p.id) ? 0 : alone && lit !== null && !on ? SOLO_OPACITY : p.opacity;
    }
    draw();
  };

  let disposed = false;
  const api: AnatomyScene = {
    async addLayer(file) {
      const added = await parse(file);
      for (const { mesh, id } of meshesOf(added.scene)) {
        if (id && !disposed) addPart(mesh, id);
        else {
          mesh.removeFromParent();
          mesh.geometry.dispose();
        }
      }
      if (!disposed) scene.add(added.scene);
    },
    setView(id) {
      const v = region.views.find((x) => x.id === id) ?? region.views[0];
      const toTarget = new Vector3(...v.target);
      const to = new Spherical().setFromVector3(new Vector3(...v.position).sub(toTarget));
      stopGlide();
      zoomTo = null;
      const from = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      to.theta = from.theta + MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI; // the short way round
      // Nothing is on screen before the first setShown, so the opening view does not travel.
      turn = { at: animated && parts.some((p) => p.goal > 0) ? 0 : 1, from, to, fromTarget: controls.target.clone(), toTarget };
      draw();
    },
    setShown(ids) {
      const bones = [...ids].some((id) => byId.get(id)?.layer === "bone");
      shown = (id) => (id ? ids.has(id) : bones);
      paint();
    },
    highlight(id, solo = false) {
      lit = id;
      alone = solo;
      paint();
    },
    setOnTap(fn) {
      onTap = fn;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointerup", pointerUp);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("lostpointercapture", pointerGone);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("webglcontextlost", lost);
      for (const p of parts) {
        p.mesh.geometry.dispose();
        p.material.dispose();
      }
    },
  };
  resize();
  api.setView(region.views[0].id);
  return api;
}
