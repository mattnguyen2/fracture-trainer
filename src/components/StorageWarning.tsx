"use client";

import { useSyncExternalStore } from "react";
import { onStorageProblem, storageProblem } from "@/lib/storage";

const TEXT = {
  load: "Your saved progress could not be loaded. You are starting from empty. If you exported a copy, import it in Settings.",
  save: "Your progress is not being saved. This browser\u2019s storage is full or blocked, so new answers will be lost when you close the app.",
};

/** Shown on every screen while progress cannot be read or written (src/lib/storage.ts). Sticky, so Learn's jumps between steps never scroll it away. */
export function StorageWarning() {
  const problem = useSyncExternalStore(onStorageProblem, storageProblem, () => null);
  if (!problem) return null;
  return (
    <p role="alert" data-storage-warning className="sticky top-[env(safe-area-inset-top)] z-20 border-b border-accent bg-surface px-4 py-2 text-sm leading-snug text-accent">
      {TEXT[problem]}
    </p>
  );
}
