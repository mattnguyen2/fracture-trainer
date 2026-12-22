"use client";

import { useEffect, useState } from "react";
import { formatSize } from "@/lib/anatomy";
import { modelsSaved, saveForOffline } from "@/lib/anatomyOffline";

type State = "checking" | "unsaved" | "saving" | "saved" | "failed" | "unsupported";

/** Settings: save every 3D model ahead of time. Models are otherwise saved when first opened. */
export function AnatomyOffline({ models }: { models: { src: string; bytes: number }[] }) {
  const [state, setState] = useState<State>("checking");
  const srcs = models.map((m) => m.src);
  const key = srcs.join();

  useEffect(() => {
    let live = true;
    const check = async (): Promise<State> => {
      if (!("caches" in window) || !navigator.serviceWorker) return "unsupported";
      return (await modelsSaved(key.split(","))) ? "saved" : "unsaved";
    };
    check()
      .catch((): State => "unsupported")
      .then((s) => live && setState(s));
    return () => {
      live = false;
    };
  }, [key]);

  const save = async () => {
    setState("saving");
    try {
      await saveForOffline(srcs);
      setState("saved");
    } catch {
      setState("failed");
    }
  };

  const size = formatSize(models.reduce((n, m) => n + m.bytes, 0));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium uppercase tracking-wider text-muted">3D anatomy offline</h2>
      <p className="text-ink">
        Cases already work offline. 3D models are saved when you first open them, or save them all now ({size}).
      </p>
      <button
        type="button"
        onClick={save}
        disabled={state !== "unsaved" && state !== "failed"}
        className="press min-h-14 rounded-2xl border border-line text-lg font-medium active:bg-raised disabled:text-muted"
      >
        {state === "saved" ? "3D models saved" : state === "saving" ? "Saving…" : `Save 3D for offline (${size})`}
      </button>
      <p aria-live="polite" className="text-sm text-muted empty:hidden">
        {state === "failed" && "Could not save. Check your connection and free space, then try again."}
        {state === "unsupported" && "This browser cannot save files for offline use."}
      </p>
    </section>
  );
}
