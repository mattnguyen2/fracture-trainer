"use client";

import { useState, type ComponentType } from "react";
import { regionForPack } from "@/lib/anatomy";
import { loadViewer } from "@/lib/anatomyOffline";
import type { AnatomyViewerProps } from "./AnatomyViewer";

/**
 * "See it in 3D" (specs/anatomy-3d.md). Renders nothing for packs without a model. The viewer and
 * three.js load on tap only. Opens over the page, because Learn keeps its session in memory.
 */
export function AnatomyButton({ pack, credits }: { pack: string; credits: Record<string, string> }) {
  const region = regionForPack(pack);
  const [Viewer, setViewer] = useState<ComponentType<AnatomyViewerProps> | null>(null);
  const [state, setState] = useState<"closed" | "loading" | "open" | "failed">("closed");
  if (!region) return null;

  const open = async () => {
    setState("loading");
    try {
      const m = await loadViewer();
      setViewer(() => m.AnatomyViewer);
      setState("open");
    } catch {
      setState("failed");
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={open}
        disabled={state === "loading"}
        className="press flex min-h-14 w-full items-center justify-center rounded-2xl border border-sky-500/60 bg-sky-500/10 px-4 text-lg font-medium text-sky-200 active:bg-sky-500/20"
      >
        {state === "loading" ? "Opening…" : "See it in 3D"}
      </button>
      {state === "failed" && (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          The 3D viewer could not load. It needs a connection the first time. Check yours and try again.
        </p>
      )}
      {state === "open" && Viewer && <Viewer region={region} credits={credits} onClose={() => setState("closed")} />}
    </div>
  );
}
