/**
 * Generates the Aurora PWA icon set from a single vector source.
 *
 *   npm run icons
 *
 * Writes the maskable / "any" PNGs to public/icons/ and the crisp favicon to
 * src/app/icon.svg. The mark is an aurora ribbon over a dark sky that doubles
 * as a rising finance curve — cyan → violet → pink, matching the app palette.
 */
import sharp from "sharp";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const ICONS_DIR = path.join(ROOT, "public", "icons");

// `maskable` → full-bleed background + content pulled into the safe zone so
// Android's circular mask never clips the mark. "any" keeps rounded corners.
function svg({ maskable }: { maskable: boolean }): string {
  const scale = maskable ? 0.8 : 1;
  const bg = maskable
    ? `<rect width="512" height="512" fill="url(#bg)"/>`
    : `<rect width="512" height="512" rx="112" fill="url(#bg)"/>`;
  const wave = "M64 356 Q 150 296 212 320 T 332 236 Q 392 196 448 150";
  return `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="bg" cx="50%" cy="26%" r="92%">
      <stop offset="0%" stop-color="#17172f"/>
      <stop offset="55%" stop-color="#0b0b18"/>
      <stop offset="100%" stop-color="#06060d"/>
    </radialGradient>
    <linearGradient id="wave" x1="64" y1="356" x2="448" y2="150" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="52%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#ec4899"/>
    </linearGradient>
    <linearGradient id="area" x1="0" y1="150" x2="0" y2="412" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#a78bfa" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="8"/>
    </filter>
  </defs>
  ${bg}
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g filter="url(#glow)" opacity="0.4" stroke="url(#wave)" stroke-width="5" stroke-linecap="round">
      <line x1="140" y1="300" x2="140" y2="140"/>
      <line x1="270" y1="252" x2="270" y2="110"/>
      <line x1="400" y1="184" x2="400" y2="128"/>
    </g>
    <path d="${wave} L448 412 L64 412 Z" fill="url(#area)"/>
    <path d="${wave}" fill="none" stroke="url(#wave)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)" opacity="0.85"/>
    <path d="${wave}" fill="none" stroke="url(#wave)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="448" cy="150" r="14" fill="#fbcfe8" filter="url(#glow)"/>
    <circle cx="448" cy="150" r="8" fill="#ffffff"/>
  </g>
</svg>`;
}

async function main() {
  await mkdir(ICONS_DIR, { recursive: true });

  const rounded = svg({ maskable: false });
  const maskable = svg({ maskable: true });

  // Crisp SVG favicon (Next serves it from app/icon.svg).
  await writeFile(path.join(ROOT, "src", "app", "icon.svg"), rounded, "utf8");

  const jobs: Array<{ src: string; size: number; name: string }> = [
    { src: rounded, size: 192, name: "icon-192.png" },
    { src: rounded, size: 512, name: "icon-512.png" },
    { src: maskable, size: 192, name: "icon-maskable-192.png" },
    { src: maskable, size: 512, name: "icon-maskable-512.png" },
    // iOS home-screen icon: opaque, full-bleed (iOS applies its own rounding).
    { src: maskable, size: 180, name: "apple-icon-180.png" },
  ];

  for (const { src, size, name } of jobs) {
    await sharp(Buffer.from(src), { density: 384 })
      .resize(size, size)
      .png()
      .toFile(path.join(ICONS_DIR, name));
  }

  console.log(`✓ wrote ${jobs.length} icons → public/icons + src/app/icon.svg`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
