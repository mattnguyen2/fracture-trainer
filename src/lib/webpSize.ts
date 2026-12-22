import type { ImageSize } from "./types";

/** Pixel size from a WebP file's header (lossy, lossless or extended), or null if it is not one. */
export function webpSize(b: Uint8Array): ImageSize | null {
  if (b.length < 30) return null;
  const tag = (at: number) => String.fromCharCode(...b.subarray(at, at + 4));
  const u16 = (at: number) => b[at] | (b[at + 1] << 8);
  if (tag(0) !== "RIFF" || tag(8) !== "WEBP") return null;
  switch (tag(12)) {
    case "VP8 ":
      return { w: u16(26) & 0x3fff, h: u16(28) & 0x3fff };
    case "VP8L":
      return { w: (u16(21) & 0x3fff) + 1, h: (((b[22] >> 6) | (b[23] << 2) | (b[24] << 10)) & 0x3fff) + 1 };
    case "VP8X":
      return { w: (u16(24) | (b[26] << 16)) + 1, h: (u16(27) | (b[29] << 16)) + 1 };
    default:
      return null;
  }
}
