// Serves the service worker at /sw.js (root scope). Static: rendered once at build, so the
// precache list always matches the content and films that shipped with this deploy.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadAnatomy, loadCases, loadComparePairs, loadPreviewAnatomy, loadReferences, loadWalkthroughs, showsPreview } from "@/lib/content";
import { precacheUrls } from "@/lib/offline";
import { compareHref, referenceHref } from "@/lib/reference";
import { buildServiceWorker } from "@/lib/serviceWorker";
import { walkthroughHref } from "@/lib/walkthrough";

export function GET() {
  const pages = [
    ...loadReferences().map((r) => referenceHref(r.slug)),
    ...loadComparePairs().map((p) => compareHref(p.id)),
    ...loadWalkthroughs().map((w) => walkthroughHref(w.id)),
  ];
  const precache = precacheUrls(loadCases(), (p) => existsSync(join(process.cwd(), "public", p)), pages);
  const script = buildServiceWorker({ version: process.env.SW_VERSION ?? "dev", precache, models: [...loadAnatomy(), ...(showsPreview() ? loadPreviewAnatomy() : [])].map((r) => r.model.src) });
  return new Response(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
