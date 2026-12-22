"use client";

// Loading and saving the 3D viewer (specs/anatomy-3d.md section 7). A saved model is useless
// without the viewer's code, and each deploy starts a new code cache, so the two are kept together here.

import { allRegions, type AnatomyRegion } from "./anatomy";
import { cacheName, MODEL_CACHE } from "./offline";

const VERSION_KEY = "ft-anatomy-code";

export const loadViewer = () => import("@/components/AnatomyViewer");

export async function loadRegion(region: string): Promise<AnatomyRegion> {
  return (await import(`../../content/anatomy/${region}.json`)).default as AnatomyRegion;
}

/** Everything the viewer runs on except the models. Fetching it is what saves it: the worker keeps build files. */
async function loadAllCode() {
  await Promise.all([loadViewer(), ...allRegions().map(loadRegion)]);
}

export async function modelsSaved(srcs: string[]): Promise<boolean> {
  if (!("caches" in window) || !(await caches.has(MODEL_CACHE))) return false;
  const cache = await caches.open(MODEL_CACHE);
  return (await Promise.all(srcs.map((s) => cache.match(s)))).every(Boolean);
}

export async function saveForOffline(srcs: string[]): Promise<void> {
  const cache = await caches.open(MODEL_CACHE);
  await cache.addAll(srcs);
  await loadAllCode();
}

/**
 * After a deploy, fetch the new viewer code for people who already have a saved model. Does nothing
 * for everyone else, and waits until the new version's cache exists, or it would be saved in the old one.
 */
export async function refreshViewerCode(): Promise<void> {
  const version = process.env.SW_VERSION;
  if (!version || !("caches" in window) || !navigator.serviceWorker?.controller) return;
  if (localStorage.getItem(VERSION_KEY) === version) return;
  if (!(await caches.has(cacheName(version))) || !(await caches.has(MODEL_CACHE))) return;
  if ((await (await caches.open(MODEL_CACHE)).keys()).length === 0) return;
  await loadAllCode();
  localStorage.setItem(VERSION_KEY, version);
}
