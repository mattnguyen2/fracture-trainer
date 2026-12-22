"use client";

import { useEffect } from "react";

// Films are fetched and decoded before the screen that shows them, off the main thread.

/** Films this tab has already shown or decoded. */
const decoded = new Set<string>();
/** Holding the image keeps the browser's decoded copy; only the last few, films are large in memory. */
const held: HTMLImageElement[] = [];
const HELD_MAX = 4;

export const isDecoded = (src: string) => decoded.has(src);
export const markDecoded = (src: string) => void decoded.add(src);

/** Get the next film ready while this one is being read. Null: nothing next. */
export function usePreloadFilm(src: string | null) {
  useEffect(() => {
    if (!src || decoded.has(src)) return;
    // After the current screen has settled.
    const t = setTimeout(() => {
      const img = new Image();
      img.src = src;
      held.push(img);
      if (held.length > HELD_MAX) held.shift();
      img.decode().then(
        () => markDecoded(src),
        () => {}, // the viewer loads it as usual
      );
    }, 400);
    return () => clearTimeout(t);
  }, [src]);
}
