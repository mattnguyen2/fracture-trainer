"use client";

import { useEffect } from "react";
import { refreshViewerCode } from "@/lib/anatomyOffline";

/**
 * Registers /sw.js so the app shell, case content and films work offline after the first
 * visit (specs/case-flow.md §8). Production only: a caching worker in `next dev` serves stale
 * builds.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // No worker means no offline mode; the app still works online.
    });
    // Keep a saved 3D model openable offline after a deploy: now, or once the new worker takes over.
    const refresh = () => void refreshViewerCode().catch(() => {}); // tried again on the next visit
    refresh();
    navigator.serviceWorker.addEventListener("controllerchange", refresh);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", refresh);
  }, []);
  return null;
}
