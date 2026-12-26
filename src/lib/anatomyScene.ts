// The three.js scene behind the 3D anatomy viewer. Only ever loaded with the viewer itself.
// Draws when something changes, never on a loop, so an open viewer costs no battery.

import {
  AmbientLight,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
  type Object3D,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { AnatomyLayer, AnatomyRegion, Tap } from "./anatomy";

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
  scene.add(new AmbientLight(0xffffff, 1.4));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-0.4, 0.8, 1);
  camera.add(key); // light follows the viewer, so no side is ever black
  scene.add(camera, gltf.scene);

  const byId = new Map(region.structures.map((s) => [s.id, s]));
  const byNode = new Map(region.structures.flatMap((s) => (s.nodes ?? []).map((n) => [n, s.id])));
  const parts: { mesh: Mesh; id: string; material: MeshStandardMaterial; color: number; opacity: number }[] = [];
  const addPart = (mesh: Mesh, id: string) => {
    const s = byId.get(id);
    const color = COLOR[!s ? "context" : s.ghost ? "ghost" : s.tier === "C" ? (PALE[s.layer] ?? "tierC") : s.layer];
    const opacity = s?.ghost ? GHOST_OPACITY : 1;
    const material = new MeshStandardMaterial({ color, roughness: 0.75, opacity, transparent: opacity < 1, depthWrite: opacity === 1 });
    mesh.material = material;
    parts.push({ mesh, id, material, color, opacity });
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

  let frame = 0;
  const draw = () => {
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        renderer.render(scene, camera);
      });
    }
  };

  const canvas = renderer.domElement;
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  [controls.minDistance, controls.maxDistance] = region.zoom ?? [0.08, 1.4];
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
    raycaster.setFromCamera(new Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2), camera);
    // Raycaster ignores `visible`, so hidden layers are left out here.
    const hit = raycaster.intersectObjects(parts.filter((p) => p.mesh.visible).map((p) => p.mesh), false)[0];
    return (hit && parts.find((p) => p.mesh === hit.object)?.id) || null;
  };
  let onTap: (tap: Tap) => void = () => {};
  let down: { x: number; y: number; id: number } | null = null;
  const pointerDown = (e: PointerEvent) => {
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
  canvas.addEventListener("webglcontextlost", lost);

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
      camera.position.set(...v.position);
      controls.target.set(...v.target);
      controls.update();
      draw();
    },
    setShown(ids) {
      const bones = [...ids].some((id) => byId.get(id)?.layer === "bone");
      for (const p of parts) p.mesh.visible = p.id ? ids.has(p.id) : bones;
      draw();
    },
    highlight(id, solo = false) {
      for (const p of parts) {
        const on = id !== null && p.id === id;
        const fade = solo && id !== null && !on;
        p.material.color.set(on ? COLOR.selected : p.color);
        p.material.emissive = new Color(on ? COLOR.selected : 0x000000);
        p.material.emissiveIntensity = on ? 0.45 : 0;
        p.material.opacity = fade ? 0.22 : p.opacity;
        p.material.transparent = p.material.opacity < 1;
        p.material.depthWrite = !p.material.transparent;
        p.material.needsUpdate = true;
      }
      draw();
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
