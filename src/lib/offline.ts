// Offline support (specs/case-flow.md §8): what the service worker precaches and how it
// answers each request. Pure; the /sw.js route turns this into the worker script, and
// Vitest covers it directly.

import { filmsFor } from "./films";
import type { Case } from "./types";

/** Pages that make up the app shell. Case content is rendered into these at build time. */
export const SHELL_PAGES = ["/", "/learn", "/walkthrough", "/rounds", "/browse", "/compare", "/anatomy", "/dashboard", "/settings", "/attribution"] as const;

/** The app cache for one deploy. */
export const cacheName = (version: string) => `ft-${version}`;

/**
 * 3D models. Kept outside the "ft-" prefix so a deploy does not delete them: filenames carry a content
 * hash, so a saved model never goes stale. Models are saved when opened, never on install.
 */
export const MODEL_CACHE = "models-v1";

/** Install and home-screen assets, served from public/ (plus the generated manifest). */
export const SHELL_ASSETS = [
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
] as const;

/**
 * Every URL the worker saves on install: shell pages, shell assets, every film any case
 * references that actually exists in public/ (placeholder films have no file yet), then
 * every Browse study page, then `extraPages` (reference pages and Compare pairs, from content).
 * `exists` takes a public URL path such as "/images/x.webp".
 */
export function precacheUrls(cases: Case[], exists: (publicPath: string) => boolean, extraPages: string[] = []): string[] {
  const films = cases.flatMap((c) => [
    ...filmsFor(c).map((f) => f.src),
    ...(c.reveal?.teachingImage ? [c.reveal.teachingImage.src] : []),
  ]);
  const images = [...new Set(films)].filter((src) => src.startsWith("/") && exists(src));
  // Browse study pages are small static HTML; saving them all keeps Browse usable offline.
  const studyPages = cases.map((c) => `/browse/case/${encodeURIComponent(c.id)}`);
  return [...SHELL_PAGES, ...SHELL_ASSETS, ...images, ...studyPages, ...extraPages];
}

export type Strategy =
  /** Not ours to handle: let the browser go to the network as usual. */
  | "passthrough"
  /** HTML page: network first (fresh content online), saved copy when offline. */
  | "page"
  /** Fingerprinted build files and films: saved copy first, network only on a miss. */
  | "cache-first"
  /** 3D models: like cache-first, in their own cache that outlives deploys. */
  | "model"
  /** Other same-origin files (manifest, icons): network first, saved copy when offline. */
  | "network-first";

export interface RequestInfo {
  method: string;
  /** Request.mode: "navigate" for page loads. */
  mode: string;
  /** Absolute request URL. */
  url: string;
  /** The worker's own origin. */
  origin: string;
  /** True when the request carries Next's RSC header (client-side navigation data). */
  rsc: boolean;
}

/**
 * How the service worker answers a request. Must stay self-contained (no imports, no outside
 * references, plain ES2017): the /sw.js route inlines it into the worker with toString().
 */
export function swStrategy(req: RequestInfo): Strategy {
  if (req.method !== "GET") return "passthrough";
  const u = new URL(req.url);
  if (u.origin !== req.origin) return "passthrough";
  if (u.pathname === "/sw.js") return "passthrough";
  // The private stats page and its data are never saved on a device.
  if (u.pathname === "/stats" || u.pathname.startsWith("/api/")) return "passthrough";
  // Page-view counting (Vercel Web Analytics). Never saved: offline it should just not load.
  // Its script can be served from another path, so any script outside the build files counts.
  const isBuildFile = u.pathname.startsWith("/_next/static/");
  if (u.pathname.startsWith("/_vercel/") || (u.pathname.endsWith(".js") && !isBuildFile)) return "passthrough";
  // Client-side navigation data. Varies by router-state headers, so never served from a cache;
  // when it fails offline, Next falls back to a full page load, which "page" answers.
  if (req.rsc || u.searchParams.has("_rsc")) return "passthrough";
  if (req.mode === "navigate") return "page";
  if (u.pathname.startsWith("/models/")) return "model";
  if (isBuildFile || u.pathname.startsWith("/images/")) return "cache-first";
  if (u.pathname.startsWith("/_next/")) return "passthrough";
  return "network-first";
}
