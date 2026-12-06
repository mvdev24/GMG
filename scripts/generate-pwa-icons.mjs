/**
 * generate-pwa-icons.mjs
 * Genera le icone PWA quadrate HD per iOS Safari e Web App Manifest:
 *   - public/assets/ui/apple-touch-icon.png (180x180, opaca per squircle iOS)
 *   - public/assets/ui/icon-512.png         (512x512, opaca/maskable)
 *
 * Usa la Journey Star ufficiale (`public/assets/objects/journey_star.png`, frame 0)
 * compositata sul cielo notturno stellato di Our Journey.
 *
 * Uso:
 *   npm run generate:pwa-icons
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const JOURNEY_STAR_PATH = path.join(ROOT, 'public/assets/objects/journey_star.png');
const OUT_DIR = path.join(ROOT, 'public/assets/ui');
const APPLE_ICON_PATH = path.join(OUT_DIR, 'apple-touch-icon.png');
const ICON_512_PATH = path.join(OUT_DIR, 'icon-512.png');

function buildNightSkyBackdropSvg(size = 512) {
  const stars = [
    { x: 64, y: 74, r: 3.4, c: '#ffffff', o: 0.85 },
    { x: 132, y: 52, r: 2.2, c: '#ffd166', o: 0.9 },
    { x: 196, y: 88, r: 2.0, c: '#8debe2', o: 0.8 },
    { x: 318, y: 66, r: 2.6, c: '#ffffff', o: 0.78 },
    { x: 438, y: 156, r: 2.4, c: '#ffd166', o: 0.85 },
    { x: 74, y: 186, r: 2.0, c: '#f57693', o: 0.75 },
    { x: 448, y: 274, r: 2.2, c: '#8debe2', o: 0.8 },
    { x: 58, y: 314, r: 2.8, c: '#ffd166', o: 0.75 },
    { x: 146, y: 392, r: 2.0, c: '#ffffff', o: 0.68 },
    { x: 382, y: 382, r: 2.6, c: '#ffd166', o: 0.82 },
    { x: 454, y: 368, r: 1.8, c: '#ffffff', o: 0.7 },
    { x: 96, y: 122, r: 1.8, c: '#ffffff', o: 0.62 },
  ];

  const starMarkup = stars
    .map(
      (s) =>
        `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.c}" opacity="${s.o}" />`,
    )
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b0917" />
      <stop offset="52%" stop-color="#191436" />
      <stop offset="100%" stop-color="#2c2156" />
    </linearGradient>
    <radialGradient id="starAura" cx="50%" cy="48%" r="42%">
      <stop offset="0%" stop-color="#ffd86b" stop-opacity="0.48" />
      <stop offset="48%" stop-color="#f57693" stop-opacity="0.16" />
      <stop offset="100%" stop-color="#191436" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff4c2" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#fff4c2" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="horizonGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#48a89f" stop-opacity="0" />
      <stop offset="100%" stop-color="#48a89f" stop-opacity="0.22" />
    </linearGradient>
  </defs>

  <!-- Opaque deep night sky base (no transparent corners for iOS squircle) -->
  <rect x="0" y="0" width="512" height="512" fill="url(#sky)" />

  <!-- Subtle teal/violet horizon glow -->
  <rect x="0" y="330" width="512" height="182" fill="url(#horizonGlow)" />

  <!-- Warm crescent moon top-right -->
  <circle cx="412" cy="96" r="56" fill="url(#moonGlow)" />
  <circle cx="412" cy="96" r="24" fill="#fff4c2" opacity="0.92" />
  <circle cx="422" cy="88" r="20" fill="#120e28" />

  <!-- Twinkling background stars -->
  ${starMarkup}

  <!-- Soft golden aura behind the Journey Star -->
  <circle cx="256" cy="244" r="205" fill="url(#starAura)" />

  <!-- Subtle starry rooftop skyline at the bottom (Our Journey signature silhouette) -->
  <g fill="#120e24" opacity="0.94">
    <rect x="0" y="438" width="96" height="74" />
    <rect x="88" y="416" width="84" height="96" />
    <rect x="166" y="448" width="90" height="64" />
    <rect x="250" y="434" width="94" height="78" />
    <rect x="338" y="420" width="86" height="92" />
    <rect x="418" y="442" width="94" height="70" />
  </g>
  <!-- Warm glowing windows on rooftops -->
  <g opacity="0.72">
    <rect x="24" y="456" width="12" height="16" rx="2" fill="#ffd166" />
    <rect x="52" y="456" width="12" height="16" rx="2" fill="#ff9f43" />
    <rect x="110" y="436" width="12" height="16" rx="2" fill="#ffd166" />
    <rect x="138" y="460" width="12" height="16" rx="2" fill="#8debe2" />
    <rect x="274" y="454" width="12" height="16" rx="2" fill="#ffd166" />
    <rect x="304" y="454" width="12" height="16" rx="2" fill="#f57693" />
    <rect x="362" y="440" width="12" height="16" rx="2" fill="#ffd166" />
    <rect x="390" y="464" width="12" height="16" rx="2" fill="#ff9f43" />
    <rect x="448" y="460" width="12" height="16" rx="2" fill="#8debe2" />
  </g>
  <!-- Top rooftop rim highlight -->
  <rect x="0" y="498" width="512" height="14" fill="#0b0917" />
</svg>`;
}

function buildFallbackStarSvg(size = 344) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 192 192">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff4a8" />
      <stop offset="55%" stop-color="#ffd147" />
      <stop offset="100%" stop-color="#f39c12" />
    </linearGradient>
  </defs>
  <polygon
    points="96,24 117,70 168,75 130,110 141,160 96,134 51,160 62,110 24,75 75,70"
    fill="url(#gold)"
    stroke="#3a1f0b"
    stroke-width="7"
    stroke-linejoin="round"
  />
  <circle cx="96" cy="97" r="20" fill="#fff9cc" opacity="0.78" />
</svg>`;
}

export async function generatePwaIcons() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const backdropBuffer = await sharp(Buffer.from(buildNightSkyBackdropSvg(512)))
    .resize(512, 512, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const starTargetSize = 352;
  let starBuffer;
  if (fs.existsSync(JOURNEY_STAR_PATH)) {
    // Extract frame 0 (192x192) from the official HD Journey Star spritesheet
    starBuffer = await sharp(JOURNEY_STAR_PATH)
      .extract({ left: 0, top: 0, width: 192, height: 192 })
      .resize(starTargetSize, starTargetSize, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.7 })
      .png()
      .toBuffer();
  } else {
    starBuffer = await sharp(Buffer.from(buildFallbackStarSvg(starTargetSize)))
      .resize(starTargetSize, starTargetSize, { kernel: 'lanczos3' })
      .png()
      .toBuffer();
  }

  const starLeft = Math.round((512 - starTargetSize) / 2);
  const starTop = Math.round((512 - starTargetSize) / 2) - 14;

  // Render crisp 512x512 master icon (opaque RGB/RGBA)
  const masterBuffer = await sharp(backdropBuffer)
    .composite([{ input: starBuffer, left: starLeft, top: starTop }])
    .flatten({ background: '#0b0917' })
    .png({ compressionLevel: 9 })
    .toBuffer();

  fs.writeFileSync(ICON_512_PATH, masterBuffer);

  // Downscale cleanly to 180x180 for iOS apple-touch-icon
  await sharp(masterBuffer)
    .resize(180, 180, { kernel: 'lanczos3' })
    .flatten({ background: '#0b0917' })
    .png({ compressionLevel: 9 })
    .toFile(APPLE_ICON_PATH);

  console.log(`✓ Generated ${path.relative(ROOT, ICON_512_PATH)} (512x512)`);
  console.log(`✓ Generated ${path.relative(ROOT, APPLE_ICON_PATH)} (180x180)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generatePwaIcons().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
