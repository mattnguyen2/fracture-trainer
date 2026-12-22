// Renders every app icon from public/icons/icon.svg. Run from the repo root: node tools/icons/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp"; // comes with Next

const source = readFileSync("public/icons/icon.svg", "utf8");
const change = (svg, from, to) => {
  if (!svg.includes(from)) throw new Error(`icon.svg no longer contains ${from}`);
  return svg.replace(from, to);
};
/** The phone cuts the corners itself, so the tile fills the square. */
const square = change(source, ' rx="112"', "");
/** Android may crop to a circle 80% wide: a smaller mark stays inside it. */
const maskable = change(square, "scale(1.25)", "scale(1)");

const png = (svg, size) => sharp(Buffer.from(svg), { density: 288 }).resize(size, size).png();
await png(source, 192).toFile("public/icons/icon-192.png");
await png(source, 512).toFile("public/icons/icon-512.png");
await png(maskable, 512).removeAlpha().toFile("public/icons/icon-maskable-512.png");
await png(square, 180).removeAlpha().toFile("public/icons/apple-touch-icon.png");

// favicon.ico: a small header, one 16-byte entry per size, then the PNGs.
const sizes = [48, 32, 16];
const images = await Promise.all(sizes.map((s) => png(source, s).ensureAlpha().toBuffer()));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((size, i) => {
  const at = 6 + 16 * i;
  head.writeUInt8(size, at);
  head.writeUInt8(size, at + 1);
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(images[i].length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += images[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...images]));
