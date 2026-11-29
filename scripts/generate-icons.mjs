// Regenerates PWA / favicon PNGs from scripts/icon.svg.
// Usage: npm run icons
import { readFile, mkdir, copyFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile(new URL("./icon.svg", import.meta.url));

const targets = [
  { out: "public/icons/icon-192.png", size: 192 },
  { out: "public/icons/icon-512.png", size: 512 },
  // Glyph sits inside the 80% maskable safe zone, so the same art works.
  { out: "public/icons/maskable-512.png", size: 512 },
  { out: "src/app/apple-icon.png", size: 180 },
];

await mkdir("public/icons", { recursive: true });
for (const { out, size } of targets) {
  await sharp(svg, { density: 300 }).resize(size, size).png().toFile(out);
  console.log(`wrote ${out}`);
}
await copyFile(new URL("./icon.svg", import.meta.url), "src/app/icon.svg");
console.log("wrote src/app/icon.svg");
