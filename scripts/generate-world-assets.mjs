/**
 * generate-world-assets.mjs
 * Pipeline ripetibile per generare tileset HD (64x64 per tile, scalati 0.5x su griglia logica 32x32)
 * e collezionabili HD (64x64 per frame) in PNG RGBA 32-bit nitidi con filtro LINEAR.
 *
 * Struttura modulare pronta per essere estesa ai Mondi 2–8 tramite `WORLD_GENERATORS`.
 * Uso:
 *   npm run generate:world-assets
 *   node scripts/generate-world-assets.mjs world1
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = (rel) => path.join(ROOT, 'public/assets', rel);
const PREVIEW = (rel) => path.join(ROOT, 'docs/art/preview', rel);

const TILE = 64;

/**
 * Helper riutilizzabile: genera muratura a mattoni sfalsati con variazione cromatica,
 * luce superiore, ombra inferiore e fuga scura (estetica HD-2D del mockup style-test-level-1-1.jpg).
 */
function buildBrickPattern({
  x = 0,
  y = 0,
  width = TILE,
  rows = 5,
  rowH = 12.8,
  palette = ['#341E4A', '#3D2457', '#2B183E', '#442861'],
  highlight = '#624085',
  shadow = '#1D0F2E',
  mortar = '#12081C',
  seedOffset = 0,
}) {
  let out = `<rect x="${x}" y="${y}" width="${width}" height="${(rows * rowH).toFixed(1)}" fill="${mortar}" />`;
  for (let r = 0; r < rows; r++) {
    const by = y + r * rowH;
    const stagger = r % 2 === 0 ? 0 : 16;
    for (let bx = -stagger; bx < width; bx += 32) {
      const x0 = Math.max(0, bx + 1.2);
      const x1 = Math.min(width, bx + 30.8);
      const bw = x1 - x0;
      if (bw <= 2.5) continue;
      const hash = Math.abs(r * 7 + Math.floor((bx + 64) / 32) * 13 + seedOffset);
      const fill = palette[hash % palette.length];
      const rx = 1.6;
      const bh = Math.max(2, rowH - 2.2);
      out += `<rect x="${(x + x0).toFixed(1)}" y="${(by + 1.1).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${rx}" fill="${fill}" />`;
      // Top bevel highlight
      out += `<rect x="${(x + x0 + 0.6).toFixed(1)}" y="${(by + 1.3).toFixed(1)}" width="${Math.max(1, bw - 1.2).toFixed(1)}" height="2.2" rx="0.8" fill="${highlight}" opacity="0.48" />`;
      // Bottom subtle shade
      out += `<rect x="${(x + x0 + 0.6).toFixed(1)}" y="${(by + bh - 1.1).toFixed(1)}" width="${Math.max(1, bw - 1.2).toFixed(1)}" height="1.8" rx="0.8" fill="${shadow}" opacity="0.65" />`;
      // Micro-weathering speck on alternating bricks
      if (hash % 3 === 0 && bw > 10) {
        const sx = x + x0 + 3 + (hash % Math.max(4, Math.floor(bw - 8)));
        out += `<rect x="${sx.toFixed(1)}" y="${(by + 4.8).toFixed(1)}" width="3.2" height="1.6" rx="0.6" fill="${shadow}" opacity="0.42" />`;
      }
    }
  }
  return out;
}

async function renderSvgToPng(svg, width, height, outFile, previewFile, previewBg = '#121c36') {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(width, height, { kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toFile(outFile);

  if (previewFile) {
    fs.mkdirSync(path.dirname(previewFile), { recursive: true });
    await sharp(outFile)
      .flatten({ background: previewBg })
      .png()
      .toFile(previewFile);
  }
}

/**
 * Mondo 1: "The Beginning" (Notte lockdown, mattoni viola scuro, finestre calde,
 * chat-bubble cyan luminose, barre streaming rosa neon).
 *
 * 24 tile 64x64 (1536x64):
 *  0–15: set standard retrocompatibile con world1_level1.ts e Tiled
 *  16–17: angoli tetto sx/dx con grondaia/cornice
 *  18–20: Chat-Bubble 3-slice (sx, centro, dx con codina)
 *  21–23: Streaming Bar 3-slice (sx con ▶, centro track, dx con cursore)
 */
export async function generateWorld1Tiles() {
  const s = TILE;
  const cols = 24;
  const width = s * cols;
  const tile = (idx, content) => `<g transform="translate(${idx * s},0)">${content}</g>`;

  const brickWall = (seedOffset = 0) =>
    buildBrickPattern({
      y: 0,
      rows: 5,
      rowH: 12.8,
      seedOffset,
    });

  const rooftopBricks = (seedOffset = 0) =>
    buildBrickPattern({
      y: 16,
      rows: 4,
      rowH: 12,
      palette: ['#3A2254', '#432860', '#301B47', '#4B2E6B'],
      highlight: '#6D4B94',
      shadow: '#1E1030',
      mortar: '#12081C',
      seedOffset,
    });

  const roofCornice = `
    <!-- Cast shadow onto bricks below -->
    <rect x="0" y="15" width="64" height="5" fill="#0C0514" opacity="0.65" />
    <!-- Lower beveled cornice molding -->
    <rect x="0" y="10" width="64" height="6" fill="#2A183E" />
    <rect x="0" y="14.5" width="64" height="1.8" fill="#10071A" />
    <!-- Main stepped coping ledge -->
    <rect x="0" y="0" width="64" height="11" fill="url(#roofCap)" />
    <!-- Crisp moonlit top rim -->
    <rect x="0" y="0" width="64" height="2.6" fill="#B59BE0" opacity="0.9" />
    <rect x="0" y="2.6" width="64" height="1.5" fill="#7D5FA8" opacity="0.6" />
    <!-- Stone block joints -->
    <line x1="21" y1="1.5" x2="21" y2="11" stroke="#1E1030" stroke-width="1.8" />
    <line x1="22.5" y1="2" x2="22.5" y2="10" stroke="#8C6DB8" stroke-width="1" opacity="0.45" />
    <line x1="43" y1="1.5" x2="43" y2="11" stroke="#1E1030" stroke-width="1.8" />
    <line x1="44.5" y1="2" x2="44.5" y2="10" stroke="#8C6DB8" stroke-width="1" opacity="0.45" />
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${s}" viewBox="0 0 ${width} ${s}">
    <defs>
      <linearGradient id="roofCap" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#76569E" />
        <stop offset="45%" stop-color="#4C326E" />
        <stop offset="100%" stop-color="#2D1B45" />
      </linearGradient>
      <linearGradient id="winWarm" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFF7C4" />
        <stop offset="42%" stop-color="#FFD066" />
        <stop offset="82%" stop-color="#F29B38" />
        <stop offset="100%" stop-color="#CF6F21" />
      </linearGradient>
      <linearGradient id="winDark" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#1E2C52" />
        <stop offset="55%" stop-color="#131C38" />
        <stop offset="100%" stop-color="#0D1226" />
      </linearGradient>
      <linearGradient id="chatBody" gradientUnits="userSpaceOnUse" x1="0" y1="9" x2="0" y2="47">
        <stop offset="0%" stop-color="#E6FAFF" />
        <stop offset="35%" stop-color="#A6E9FF" />
        <stop offset="100%" stop-color="#60C5F5" />
      </linearGradient>
      <linearGradient id="streamTrack" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFE0FA" />
        <stop offset="45%" stop-color="#FF7AE4" />
        <stop offset="100%" stop-color="#D92BB5" />
      </linearGradient>
      <radialGradient id="termOnGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#6EFFFF" stop-opacity="0.48" />
        <stop offset="60%" stop-color="#36D8F5" stop-opacity="0.16" />
        <stop offset="100%" stop-color="#36D8F5" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="streamFill" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#47185E" stop-opacity="0.9" />
        <stop offset="100%" stop-color="#240B36" stop-opacity="0.94" />
      </linearGradient>
      <linearGradient id="holoDeck" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#8CFFFF" />
        <stop offset="28%" stop-color="#FF6AD8" />
        <stop offset="100%" stop-color="#4E268F" />
      </linearGradient>
      <linearGradient id="steelBeam" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#5A6F99" />
        <stop offset="22%" stop-color="#2F3B59" />
        <stop offset="80%" stop-color="#1D253B" />
        <stop offset="100%" stop-color="#121726" />
      </linearGradient>
      <linearGradient id="spikeRed" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFE6EE" />
        <stop offset="25%" stop-color="#FF5288" />
        <stop offset="72%" stop-color="#D91650" />
        <stop offset="100%" stop-color="#6E0A2B" />
      </linearGradient>
      <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFF8C7" stop-opacity="0.9" />
        <stop offset="48%" stop-color="#FFC44D" stop-opacity="0.45" />
        <stop offset="100%" stop-color="#FF9B26" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="winFrameGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFD678" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#FF9B26" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 0: Rooftop brick top with beveled plum coping ledge -->
    ${tile(0, `${rooftopBricks(1)}${roofCornice}`)}

    <!-- 1: Apartment brick wall fill -->
    ${tile(1, brickWall(2))}

    <!-- 2: Warm glowing window with curtains, mullions, reflection & stone sill -->
    ${tile(
      2,
      `
      ${brickWall(3)}
      <!-- Subtle warm spill onto surrounding bricks -->
      <ellipse cx="32" cy="31" rx="30" ry="29" fill="url(#winFrameGlow)" />
      <!-- Deep architectural recess -->
      <rect x="9" y="5" width="46" height="51" rx="3" fill="#130A1F" />
      <rect x="11" y="7" width="42" height="47" rx="2" fill="#2A1738" />
      <!-- Warm glowing glass -->
      <rect x="13" y="9" width="38" height="43" rx="1.5" fill="url(#winWarm)" />
      <!-- Soft warm curtains inside window edges -->
      <path d="M 13 9 L 21 9 Q 19 26 16 40 L 13 40 Z" fill="#C96420" opacity="0.35" />
      <path d="M 51 9 L 43 9 Q 45 26 48 40 L 51 40 Z" fill="#C96420" opacity="0.35" />
      <!-- Diagonal warm highlight sheen -->
      <polygon points="15,11 29,11 19,30 15,30" fill="#FFFFFF" opacity="0.45" />
      <!-- Window cross mullions -->
      <rect x="30.5" y="9" width="3" height="43" fill="#321B42" />
      <rect x="13" y="27.5" width="38" height="3.2" fill="#321B42" />
      <rect x="13" y="27.5" width="38" height="1" fill="#633D75" opacity="0.55" />
      <!-- Stone sill + under shadow -->
      <rect x="7" y="56" width="50" height="4" rx="1" fill="#0D0617" opacity="0.7" />
      <rect x="7" y="51" width="50" height="6.5" rx="2" fill="#5D427D" stroke="#140A21" stroke-width="1.8" />
      <rect x="9" y="52" width="46" height="1.8" fill="#8C6EB3" opacity="0.7" />
      `,
    )}

    <!-- 3: Standalone Glowing Chat-Bubble platform -->
    ${tile(
      3,
      `
      <rect x="1" y="5" width="62" height="46" rx="13" fill="#3CC5FF" opacity="0.28" />
      <path d="M 12 9 L 52 9 Q 60 9 60 17 L 60 39 Q 60 47 52 47 L 26 47 L 17 56 L 19 47 L 12 47 Q 4 47 4 39 L 4 17 Q 4 9 12 9 Z"
        fill="url(#chatBody)" stroke="#122347" stroke-width="3.2" stroke-linejoin="round" />
      <rect x="9" y="13" width="46" height="5" rx="2.5" fill="#FFFFFF" opacity="0.75" />
      <rect x="12" y="23" width="38" height="4.5" rx="2.2" fill="#3989BA" opacity="0.62" />
      <rect x="12" y="32" width="26" height="4.5" rx="2.2" fill="#3989BA" opacity="0.48" />
      `,
    )}

    <!-- 4: Standalone Neon-Magenta Streaming Bar platform -->
    ${tile(
      4,
      `
      <rect x="0" y="9" width="64" height="46" rx="14" fill="#FF3BD4" opacity="0.26" />
      <rect x="2" y="13" width="60" height="38" rx="12" fill="url(#streamFill)" stroke="#FF4CD8" stroke-width="3.2" />
      <rect x="5" y="16" width="54" height="32" rx="9" fill="none" stroke="#FFB8F2" stroke-width="1.2" opacity="0.65" />
      <!-- Play triangle -->
      <polygon points="10,25 10,39 20,32" fill="#FF8CE8" />
      <!-- Progress track & knob -->
      <rect x="24" y="29.5" width="30" height="5" rx="2.5" fill="#5E2370" />
      <rect x="24" y="29.5" width="18" height="5" rx="2.5" fill="url(#streamTrack)" />
      <circle cx="42" cy="32" r="5.5" fill="#FFF0FC" stroke="#FF4CD8" stroke-width="2" />
      `,
    )}

    <!-- 5: Fire-escape steel girder -->
    ${tile(
      5,
      `
      <rect x="0" y="6" width="64" height="44" fill="url(#steelBeam)" stroke="#0F1321" stroke-width="2.5" />
      <!-- Top moonlit flange -->
      <rect x="0" y="6" width="64" height="7" fill="#687FA8" />
      <rect x="0" y="6" width="64" height="2" fill="#A5BCE3" opacity="0.85" />
      <rect x="0" y="12.5" width="64" height="2" fill="#121726" />
      <!-- Bottom flange -->
      <rect x="0" y="43" width="64" height="7" fill="#232D47" />
      <rect x="0" y="43" width="64" height="1.5" fill="#4C6087" opacity="0.6" />
      <!-- Diagonal truss bracing -->
      <path d="M 3 44 L 21 14 L 43 44 L 61 14" fill="none" stroke="#101524" stroke-width="6.5" stroke-linejoin="round" />
      <path d="M 3 44 L 21 14 L 43 44 L 61 14" fill="none" stroke="#4D628A" stroke-width="2.8" stroke-linejoin="round" />
      <!-- Steel rivets -->
      <circle cx="8" cy="9.5" r="2" fill="#C7D9F7" />
      <circle cx="32" cy="9.5" r="2" fill="#C7D9F7" />
      <circle cx="56" cy="9.5" r="2" fill="#C7D9F7" />
      <circle cx="21" cy="46.5" r="1.8" fill="#6F86B0" />
      <circle cx="43" cy="46.5" r="1.8" fill="#6F86B0" />
      `,
    )}

    <!-- 6: Secret cracked brick wall (Matteo [E] glowing teal fissures) -->
    ${tile(
      6,
      `
      ${brickWall(6)}
      <!-- Subtle teal inner glow behind crack -->
      <path d="M 18 2 L 30 18 L 21 33 L 38 47 L 29 62" fill="none" stroke="#36E8D9" stroke-width="9" stroke-linecap="round" opacity="0.22" />
      <!-- Deep dark fissure -->
      <path d="M 18 2 L 30 18 L 21 33 L 38 47 L 29 62 M 30 18 L 49 27 M 21 33 L 7 41 M 38 47 L 54 43"
        fill="none" stroke="#0C0617" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Luminous teal fracture core -->
      <path d="M 18 2 L 30 18 L 21 33 L 38 47 L 29 62 M 30 18 L 49 27 M 21 33 L 7 41 M 38 47 L 54 43"
        fill="none" stroke="#4BF2E4" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 18 2 L 30 18 L 21 33 L 38 47 L 29 62"
        fill="none" stroke="#D9FFFC" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 7: Holographic link bridge (Gloria [E]) -->
    ${tile(
      7,
      `
      <rect x="0" y="8" width="64" height="38" rx="6" fill="#FF5AD2" opacity="0.24" />
      <rect x="0" y="13" width="64" height="28" rx="4" fill="url(#holoDeck)" opacity="0.92" />
      <rect x="0" y="13" width="64" height="3.5" fill="#D4FFFF" />
      <rect x="0" y="38.5" width="64" height="2.5" fill="#FF9CE8" opacity="0.85" />
      <!-- Scanlines & link nodes -->
      <line x1="0" y1="22" x2="64" y2="22" stroke="#FFFFFF" stroke-width="1.6" opacity="0.7" />
      <line x1="0" y1="28" x2="64" y2="28" stroke="#8CFFFF" stroke-width="1.8" opacity="0.75" />
      <line x1="0" y1="34" x2="64" y2="34" stroke="#FFFFFF" stroke-width="1.2" opacity="0.45" />
      <polygon points="16,20 22,27 16,34 10,27" fill="#FFFFFF" opacity="0.35" />
      <polygon points="48,20 54,27 48,34 42,27" fill="#FFFFFF" opacity="0.35" />
      `,
    )}

    <!-- 8: Hazard lag spikes (neon crimson electric thorns) -->
    ${tile(
      8,
      `
      <ellipse cx="32" cy="54" rx="30" ry="10" fill="#FF2461" opacity="0.22" />
      <rect x="1" y="54" width="62" height="9" rx="2" fill="#2A1638" stroke="#11071C" stroke-width="2" />
      <rect x="3" y="55" width="58" height="2" fill="#5A3370" opacity="0.7" />
      <polygon points="4,55 15,13 26,55" fill="url(#spikeRed)" stroke="#1E0614" stroke-width="2.8" stroke-linejoin="round" />
      <polygon points="19,55 32,7 45,55" fill="url(#spikeRed)" stroke="#1E0614" stroke-width="3" stroke-linejoin="round" />
      <polygon points="38,55 49,13 60,55" fill="url(#spikeRed)" stroke="#1E0614" stroke-width="2.8" stroke-linejoin="round" />
      <!-- Bright central facet highlights -->
      <polygon points="13,53 15,18 17,53" fill="#FFF0F5" opacity="0.55" />
      <polygon points="29,53 32,13 35,53" fill="#FFF0F5" opacity="0.65" />
      <polygon points="47,53 49,18 51,53" fill="#FFF0F5" opacity="0.55" />
      `,
    )}

    <!-- 9: Terminal Off -->
    ${tile(
      9,
      `
      <rect x="14" y="10" width="36" height="52" rx="6" fill="#28314A" stroke="#101424" stroke-width="2.8" />
      <rect x="16" y="12" width="32" height="4" rx="2" fill="#51628C" opacity="0.7" />
      <rect x="20" y="18" width="24" height="19" rx="3" fill="#131829" stroke="#4D5C82" stroke-width="2" />
      <line x1="23" y1="27" x2="41" y2="27" stroke="#5A3D6B" stroke-width="2" stroke-dasharray="4 3" />
      <circle cx="32" cy="46" r="4" fill="#FF476F" stroke="#12091A" stroke-width="1.5" />
      <rect x="22" y="54" width="20" height="3" rx="1.5" fill="#1A2033" />
      `,
    )}

    <!-- 10: Terminal On -->
    ${tile(
      10,
      `
      <circle cx="32" cy="28" r="28" fill="url(#termOnGlow)" />
      <rect x="14" y="10" width="36" height="52" rx="6" fill="#323E5E" stroke="#101424" stroke-width="2.8" />
      <rect x="16" y="12" width="32" height="4" rx="2" fill="#6F86BA" opacity="0.8" />
      <rect x="20" y="18" width="24" height="19" rx="3" fill="#49F2E8" stroke="#E0FFFF" stroke-width="2" />
      <polyline points="22,28 27,24 31,31 36,22 42,28" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="32" cy="46" r="4.5" fill="#6EFFB8" stroke="#122B24" stroke-width="1.5" />
      <rect x="22" y="54" width="20" height="3" rx="1.5" fill="#49E2FF" opacity="0.65" />
      `,
    )}

    <!-- 11: Rooftop TV antenna silhouette (faithful to mockup) -->
    ${tile(
      11,
      `
      <line x1="32" y1="62" x2="32" y2="9" stroke="#131829" stroke-width="6" />
      <line x1="32" y1="62" x2="32" y2="9" stroke="#576B94" stroke-width="3.2" />
      <line x1="11" y1="20" x2="53" y2="11" stroke="#7A92C4" stroke-width="3.2" stroke-linecap="round" />
      <line x1="17" y1="31" x2="47" y2="25" stroke="#687EAD" stroke-width="2.6" stroke-linecap="round" />
      <line x1="22" y1="40" x2="42" y2="36" stroke="#53668F" stroke-width="2.2" stroke-linecap="round" />
      <!-- Tripod legs -->
      <line x1="18" y1="62" x2="32" y2="43" stroke="#3C4B6E" stroke-width="3" stroke-linecap="round" />
      <line x1="46" y1="62" x2="32" y2="43" stroke="#3C4B6E" stroke-width="3" stroke-linecap="round" />
      <!-- Glowing red warning beacon -->
      <circle cx="32" cy="8.5" r="7" fill="#FF4778" opacity="0.32" />
      <circle cx="32" cy="8.5" r="3" fill="#FF6B96" />
      <circle cx="31.3" cy="7.8" r="1.1" fill="#FFFFFF" />
      `,
    )}

    <!-- 12: Balcony wrought-iron railing -->
    ${tile(
      12,
      `
      <rect x="0" y="27" width="64" height="5.5" fill="#5A6F99" stroke="#121726" stroke-width="1.8" />
      <rect x="0" y="27.5" width="64" height="1.6" fill="#9BB3E0" opacity="0.65" />
      <rect x="0" y="56" width="64" height="6.5" fill="#2A334D" stroke="#101424" stroke-width="1.5" />
      <rect x="0" y="42" width="64" height="2.8" fill="#3D4C70" />
      <rect x="7" y="32" width="4" height="24" fill="#46577D" />
      <rect x="21" y="32" width="4" height="24" fill="#46577D" />
      <rect x="39" y="32" width="4" height="24" fill="#46577D" />
      <rect x="53" y="32" width="4" height="24" fill="#46577D" />
      `,
    )}

    <!-- 13: Dark unlit window with subtle moonlight reflection -->
    ${tile(
      13,
      `
      ${brickWall(13)}
      <rect x="9" y="5" width="46" height="51" rx="3" fill="#11091C" />
      <rect x="13" y="9" width="38" height="43" rx="1.5" fill="url(#winDark)" />
      <!-- Cool moonlight glass reflection -->
      <polygon points="15,11 31,11 19,31 15,31" fill="#7CAEE8" opacity="0.22" />
      <polygon points="34,31 48,31 40,48 34,48" fill="#7CAEE8" opacity="0.12" />
      <rect x="30.5" y="9" width="3" height="43" fill="#231636" />
      <rect x="13" y="27.5" width="38" height="3.2" fill="#231636" />
      <!-- Stone sill -->
      <rect x="7" y="51" width="50" height="6.5" rx="2" fill="#493466" stroke="#130A21" stroke-width="1.8" />
      <rect x="9" y="52" width="46" height="1.5" fill="#745899" opacity="0.55" />
      `,
    )}

    <!-- 14: Glowing narrative signpost -->
    ${tile(
      14,
      `
      <rect x="29" y="32" width="6" height="30" fill="#4E6087" stroke="#111626" stroke-width="2" />
      <rect x="22" y="58" width="20" height="4.5" rx="2" fill="#323F5C" stroke="#111626" stroke-width="1.8" />
      <!-- Soft cyan glow -->
      <rect x="5" y="8" width="54" height="31" rx="8" fill="#49E2FF" opacity="0.2" />
      <rect x="8" y="11" width="48" height="25" rx="5" fill="#182847" stroke="#78ECFF" stroke-width="2.8" />
      <rect x="14" y="17.5" width="36" height="3.8" rx="1.9" fill="#C4FAFF" />
      <rect x="14" y="25" width="26" height="3.8" rx="1.9" fill="#72E5FF" opacity="0.8" />
      `,
    )}

    <!-- 15: Vintage Checkpoint Lantern -->
    ${tile(
      15,
      `
      <circle cx="32" cy="21" r="22" fill="url(#lanternGlow)" />
      <rect x="29.5" y="29" width="5" height="33" fill="#4C5D82" stroke="#111626" stroke-width="2" />
      <rect x="20" y="56" width="24" height="6" rx="2" fill="#323E5C" stroke="#111626" stroke-width="2" />
      <!-- Lantern body -->
      <rect x="21" y="11" width="22" height="19" rx="4" fill="#FFF2A8" stroke="#211433" stroke-width="2.8" />
      <rect x="24" y="13" width="16" height="15" rx="2" fill="url(#winWarm)" />
      <ellipse cx="32" cy="20" rx="5" ry="6" fill="#FFFFFF" opacity="0.7" />
      <!-- Peaked wrought hood & finial -->
      <polygon points="16,13 32,2.5 48,13" fill="#3A486B" stroke="#121626" stroke-width="2.4" stroke-linejoin="round" />
      <circle cx="32" cy="2.5" r="2.2" fill="#8BA2D4" />
      `,
    )}

    <!-- 16: Rooftop Left Corner (cornice cap + subtle iron drainpipe on left) -->
    ${tile(
      16,
      `
      ${rooftopBricks(16)}
      ${roofCornice}
      <!-- Corner trim & drainpipe -->
      <rect x="0" y="0" width="5" height="64" fill="#12091E" opacity="0.45" />
      <rect x="3" y="14" width="6" height="50" rx="2" fill="#3D4C70" stroke="#111524" stroke-width="1.8" />
      <rect x="4.5" y="16" width="2" height="46" fill="#7087B5" opacity="0.65" />
      <rect x="2" y="26" width="8" height="3" rx="1" fill="#232C45" />
      <rect x="2" y="48" width="8" height="3" rx="1" fill="#232C45" />
      `,
    )}

    <!-- 17: Rooftop Right Corner (cornice cap + subtle iron drainpipe on right) -->
    ${tile(
      17,
      `
      ${rooftopBricks(17)}
      ${roofCornice}
      <rect x="59" y="0" width="5" height="64" fill="#12091E" opacity="0.45" />
      <rect x="55" y="14" width="6" height="50" rx="2" fill="#3D4C70" stroke="#111524" stroke-width="1.8" />
      <rect x="56.5" y="16" width="2" height="46" fill="#7087B5" opacity="0.65" />
      <rect x="54" y="26" width="8" height="3" rx="1" fill="#232C45" />
      <rect x="54" y="48" width="8" height="3" rx="1" fill="#232C45" />
      `,
    )}

    <!-- 18: Chat-Bubble 3-slice LEFT cap -->
    ${tile(
      18,
      `
      <path d="M 64 5 L 13 5 Q 0 5 0 18 L 0 38 Q 0 51 13 51 L 64 51 Z" fill="#3CC5FF" opacity="0.22" />
      <path d="M 64 9 L 13 9 Q 4 9 4 18 L 4 38 Q 4 47 13 47 L 64 47 Z" fill="url(#chatBody)" />
      <path d="M 64 9 L 13 9 Q 4 9 4 18 L 4 38 Q 4 47 13 47 L 64 47" fill="none" stroke="#122347" stroke-width="3.2" />
      <path d="M 64 13 L 13 13 Q 9 13 9 16.5 L 9 18 L 64 18 Z" fill="#FFFFFF" opacity="0.72" />
      <rect x="14" y="23" width="46" height="4.8" rx="2.2" fill="#3B8CC0" opacity="0.58" />
      <rect x="14" y="32" width="38" height="4.8" rx="2.2" fill="#3B8CC0" opacity="0.44" />
      `,
    )}

    <!-- 19: Chat-Bubble 3-slice MIDDLE -->
    ${tile(
      19,
      `
      <rect x="0" y="5" width="64" height="46" fill="#3CC5FF" opacity="0.22" />
      <rect x="0" y="9" width="64" height="38" fill="url(#chatBody)" />
      <line x1="0" y1="9" x2="64" y2="9" stroke="#122347" stroke-width="3.2" />
      <line x1="0" y1="47" x2="64" y2="47" stroke="#122347" stroke-width="3.2" />
      <rect x="0" y="13" width="64" height="5" fill="#FFFFFF" opacity="0.72" />
      <rect x="4" y="23" width="56" height="4.8" rx="2.2" fill="#3B8CC0" opacity="0.58" />
      <rect x="6" y="32" width="42" height="4.8" rx="2.2" fill="#3B8CC0" opacity="0.44" />
      `,
    )}

    <!-- 20: Chat-Bubble 3-slice RIGHT cap with speech tail -->
    ${tile(
      20,
      `
      <path d="M 0 5 L 51 5 Q 64 5 64 18 L 64 38 Q 64 51 51 51 L 0 51 Z" fill="#3CC5FF" opacity="0.22" />
      <path d="M 0 9 L 51 9 Q 60 9 60 18 L 60 38 Q 60 47 51 47 L 45 47 L 48 58 L 35 47 L 0 47 Z" fill="url(#chatBody)" />
      <path d="M 0 9 L 51 9 Q 60 9 60 18 L 60 38 Q 60 47 51 47 L 45 47 L 48 58 L 35 47 L 0 47"
        fill="none" stroke="#122347" stroke-width="3.2" stroke-linejoin="round" />
      <path d="M 0 13 L 51 13 Q 55 13 55 16.5 L 55 18 L 0 18 Z" fill="#FFFFFF" opacity="0.72" />
      <rect x="4" y="23" width="44" height="4.8" rx="2.2" fill="#3B8CC0" opacity="0.58" />
      <rect x="4" y="32" width="28" height="4.8" rx="2.2" fill="#3B8CC0" opacity="0.44" />
      `,
    )}

    <!-- 21: Streaming Bar 3-slice LEFT cap with glowing play ▶ -->
    ${tile(
      21,
      `
      <path d="M 64 9 L 14 9 Q 0 9 0 23 L 0 41 Q 0 55 14 55 L 64 55 Z" fill="#FF3BD4" opacity="0.22" />
      <path d="M 64 13 L 14 13 Q 3 13 3 24 L 3 40 Q 3 51 14 51 L 64 51 Z" fill="url(#streamFill)" />
      <path d="M 64 13 L 14 13 Q 3 13 3 24 L 3 40 Q 3 51 14 51 L 64 51" fill="none" stroke="#FF4CD8" stroke-width="3.2" />
      <path d="M 64 16.5 L 15 16.5 Q 7 16.5 7 24.5 L 7 39.5 Q 7 47.5 15 47.5 L 64 47.5" fill="none" stroke="#FFB8F2" stroke-width="1.2" opacity="0.6" />
      <!-- Neon play icon -->
      <polygon points="15,23 15,41 29,32" fill="#FF96EA" stroke="#FF4CD8" stroke-width="1.5" stroke-linejoin="round" />
      <!-- Start of glowing pink progress track -->
      <path d="M 64 29 L 38 29 Q 35 29 35 32 Q 35 35 38 35 L 64 35 Z" fill="url(#streamTrack)" />
      `,
    )}

    <!-- 22: Streaming Bar 3-slice MIDDLE -->
    ${tile(
      22,
      `
      <rect x="0" y="9" width="64" height="46" fill="#FF3BD4" opacity="0.22" />
      <rect x="0" y="13" width="64" height="38" fill="url(#streamFill)" />
      <line x1="0" y1="13" x2="64" y2="13" stroke="#FF4CD8" stroke-width="3.2" />
      <line x1="0" y1="51" x2="64" y2="51" stroke="#FF4CD8" stroke-width="3.2" />
      <line x1="0" y1="16.5" x2="64" y2="16.5" stroke="#FFB8F2" stroke-width="1.2" opacity="0.6" />
      <line x1="0" y1="47.5" x2="64" y2="47.5" stroke="#FFB8F2" stroke-width="1.2" opacity="0.6" />
      <rect x="0" y="29" width="64" height="6" fill="url(#streamTrack)" />
      `,
    )}

    <!-- 23: Streaming Bar 3-slice RIGHT cap with glowing scrubber knob -->
    ${tile(
      23,
      `
      <path d="M 0 9 L 50 9 Q 64 9 64 23 L 64 41 Q 64 55 50 55 L 0 55 Z" fill="#FF3BD4" opacity="0.22" />
      <path d="M 0 13 L 50 13 Q 61 13 61 24 L 61 40 Q 61 51 50 51 L 0 51 Z" fill="url(#streamFill)" />
      <path d="M 0 13 L 50 13 Q 61 13 61 24 L 61 40 Q 61 51 50 51 L 0 51" fill="none" stroke="#FF4CD8" stroke-width="3.2" />
      <path d="M 0 16.5 L 49 16.5 Q 57 16.5 57 24.5 L 57 39.5 Q 57 47.5 49 47.5 L 0 47.5" fill="none" stroke="#FFB8F2" stroke-width="1.2" opacity="0.6" />
      <!-- Unplayed track tail -->
      <rect x="20" y="29.5" width="30" height="5" rx="2.5" fill="#632678" opacity="0.8" />
      <!-- Played track up to knob -->
      <rect x="0" y="29" width="22" height="6" fill="url(#streamTrack)" />
      <!-- Glowing scrubber knob -->
      <circle cx="22" cy="32" r="10.5" fill="#FF66DF" opacity="0.34" />
      <circle cx="22" cy="32" r="6.8" fill="#FFF2FC" stroke="#FF4CD8" stroke-width="2.2" />
      `,
    )}
  </svg>`;

  const outFile = OUT('worlds/world1_tiles.png');
  const previewFile = PREVIEW('world1-tiles-preview.png');
  await renderSvgToPng(svg, width, s, outFile, previewFile, '#141f3d');
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${s}, ${cols} tiles HD 64x64)`);
}

/**
 * Collezionabili HD condivisi (9 frame 64x64 = 576x64, RGBA 32-bit, filtro LINEAR):
 *  0–3: Moneta ovale dorata rotante (stile style-test-level-1-1.jpg)
 *  4: Souvenir (Polaroid ricordo notturno)
 *  5: Cuore HP lucido
 *  6–7: Terminale compatto Off / On (meccanismo Gloria)
 *  8: Scintilla indizio segreto (muro incrinato Matteo)
 */
export async function generateHdCollectibles() {
  const s = TILE;
  const frames = 9;
  const width = s * frames;
  const frame = (idx, content) => `<g transform="translate(${idx * s},0)">${content}</g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${s}" viewBox="0 0 ${width} ${s}">
    <defs>
      <linearGradient id="coinGold" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFF5A8" />
        <stop offset="35%" stop-color="#FFD038" />
        <stop offset="78%" stop-color="#EB941A" />
        <stop offset="100%" stop-color="#B85C0B" />
      </linearGradient>
      <linearGradient id="coinInner" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFE46B" />
        <stop offset="55%" stop-color="#F29E22" />
        <stop offset="100%" stop-color="#C96D0E" />
      </linearGradient>
      <radialGradient id="coinHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFE885" stop-opacity="0.38" />
        <stop offset="100%" stop-color="#FFB826" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="heartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FF82A9" />
        <stop offset="40%" stop-color="#F22C68" />
        <stop offset="100%" stop-color="#960E3D" />
      </linearGradient>
      <linearGradient id="polaroidSky" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#14234D" />
        <stop offset="60%" stop-color="#3B4D8A" />
        <stop offset="100%" stop-color="#FF78B8" />
      </linearGradient>
      <radialGradient id="sparkHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#A3FFFF" stop-opacity="0.7" />
        <stop offset="55%" stop-color="#3CE6FF" stop-opacity="0.25" />
        <stop offset="100%" stop-color="#3CE6FF" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="souvenirHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#6EF2FF" stop-opacity="0.42" />
        <stop offset="65%" stop-color="#49E2FF" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#49E2FF" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="heartHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FF5E8E" stop-opacity="0.42" />
        <stop offset="65%" stop-color="#FF3D77" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#FF3D77" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="termHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#6EFFF0" stop-opacity="0.48" />
        <stop offset="60%" stop-color="#3BE8C8" stop-opacity="0.16" />
        <stop offset="100%" stop-color="#3BE8C8" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 0: Coin Front (full oval) -->
    ${frame(
      0,
      `
      <circle cx="32" cy="32" r="27" fill="url(#coinHalo)" />
      <ellipse cx="32" cy="32" rx="18" ry="24" fill="url(#coinGold)" stroke="#2E1506" stroke-width="3.2" />
      <ellipse cx="32" cy="32" rx="12.5" ry="18.5" fill="url(#coinInner)" stroke="#A6550A" stroke-width="1.6" />
      <!-- Vertical embossed slot + bright glint -->
      <rect x="29" y="19" width="6" height="26" rx="3" fill="#FFF7C4" stroke="#B8620B" stroke-width="1.4" />
      <path d="M 21 17 Q 25 12 31 12" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.8" />
      `,
    )}

    <!-- 1: Coin 3/4 Turn Right -->
    ${frame(
      1,
      `
      <circle cx="32" cy="32" r="25" fill="url(#coinHalo)" />
      <!-- Metallic rim edge -->
      <ellipse cx="35" cy="32" rx="12.5" ry="23.5" fill="#B55C0A" stroke="#2E1506" stroke-width="3" />
      <ellipse cx="30" cy="32" rx="12.5" ry="23.5" fill="url(#coinGold)" stroke="#2E1506" stroke-width="3" />
      <ellipse cx="30" cy="32" rx="8.2" ry="17.5" fill="url(#coinInner)" stroke="#A6550A" stroke-width="1.4" />
      <rect x="28" y="20" width="4" height="24" rx="2" fill="#FFF7C4" />
      <path d="M 23 16 Q 26 12 30 12" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.75" />
      `,
    )}

    <!-- 2: Coin Edge-On -->
    ${frame(
      2,
      `
      <circle cx="32" cy="32" r="23" fill="url(#coinHalo)" />
      <rect x="26.5" y="8" width="11" height="48" rx="5.5" fill="url(#coinGold)" stroke="#2E1506" stroke-width="3" />
      <rect x="29.5" y="12" width="4" height="40" rx="2" fill="#FFFBE0" opacity="0.92" />
      `,
    )}

    <!-- 3: Coin 3/4 Turn Left -->
    ${frame(
      3,
      `
      <circle cx="32" cy="32" r="25" fill="url(#coinHalo)" />
      <!-- Metallic rim edge on left -->
      <ellipse cx="29" cy="32" rx="12.5" ry="23.5" fill="#B55C0A" stroke="#2E1506" stroke-width="3" />
      <ellipse cx="34" cy="32" rx="12.5" ry="23.5" fill="url(#coinGold)" stroke="#2E1506" stroke-width="3" />
      <ellipse cx="34" cy="32" rx="8.2" ry="17.5" fill="url(#coinInner)" stroke="#A6550A" stroke-width="1.4" />
      <rect x="32" y="20" width="4" height="24" rx="2" fill="#FFF7C4" />
      <path d="M 30 12 Q 35 12 39 16" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.75" />
      `,
    )}

    <!-- 4: Souvenir Polaroid Memory Card -->
    ${frame(
      4,
      `
      <circle cx="32" cy="32" r="30" fill="url(#souvenirHalo)" />
      <g transform="rotate(-6 32 32)">
        <!-- Polaroid paper frame -->
        <rect x="9" y="7" width="46" height="50" rx="4" fill="#FCFBF7" stroke="#1C1430" stroke-width="3" />
        <!-- Memory photo -->
        <rect x="14" y="12" width="36" height="31" rx="2" fill="url(#polaroidSky)" stroke="#2D234D" stroke-width="1.5" />
        <!-- Tiny crescent moon & city silhouette inside Polaroid -->
        <circle cx="41" cy="20" r="4" fill="#FFF2A8" />
        <circle cx="39.5" cy="19" r="3.2" fill="#1C2C5C" />
        <path d="M 14 43 L 14 34 L 22 34 L 22 29 L 31 29 L 31 35 L 39 35 L 39 31 L 50 31 L 50 43 Z" fill="#1E1436" />
        <rect x="25" y="33" width="3" height="3.5" fill="#FFD166" />
        <rect x="43" y="35" width="3" height="3.5" fill="#FFD166" />
        <!-- Handwritten caption line -->
        <rect x="18" y="48" width="28" height="3.5" rx="1.7" fill="#F0A53A" opacity="0.85" />
      </g>
      <!-- Little golden star sticker at top-right -->
      <polygon points="50,6 52.3,11 57.5,11.6 53.6,15.1 54.6,20.2 50,17.6 45.4,20.2 46.4,15.1 42.5,11.6 47.7,11"
        fill="#FFE066" stroke="#4D2608" stroke-width="1.6" stroke-linejoin="round" />
      `,
    )}

    <!-- 5: Glossy HP Heart -->
    ${frame(
      5,
      `
      <circle cx="32" cy="33" r="29" fill="url(#heartHalo)" />
      <path d="M 32 54 C 30 52 10 39 10 24 C 10 14.5 17 9 24.5 9 C 28.8 9 31.2 11.4 32 14.2 C 32.8 11.4 35.2 9 39.5 9 C 47 9 54 14.5 54 24 C 54 39 34 52 32 54 Z"
        fill="url(#heartGrad)" stroke="#29081B" stroke-width="3.2" stroke-linejoin="round" />
      <!-- Glossy curved specular highlight -->
      <path d="M 18 22 C 18 16.5 22 14 25.5 14" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.82" />
      <circle cx="17.5" cy="27.5" r="2" fill="#FFFFFF" opacity="0.7" />
      `,
    )}

    <!-- 6: Compact Mechanism Terminal Off -->
    ${frame(
      6,
      `
      <rect x="24" y="39" width="16" height="16" fill="#2F3854" stroke="#111524" stroke-width="2.5" />
      <rect x="13" y="52" width="38" height="7" rx="3" fill="#445278" stroke="#111524" stroke-width="2.5" />
      <rect x="10" y="9" width="44" height="32" rx="6" fill="#3B4769" stroke="#111524" stroke-width="2.8" />
      <rect x="15" y="14" width="34" height="22" rx="3.5" fill="#161C30" stroke="#6477A8" stroke-width="1.8" />
      <!-- Dim standby magenta pulse eyes -->
      <rect x="21" y="22" width="8" height="6" rx="2" fill="#FF5EB8" opacity="0.75" />
      <rect x="35" y="22" width="8" height="6" rx="2" fill="#FF5EB8" opacity="0.75" />
      `,
    )}

    <!-- 7: Compact Mechanism Terminal On -->
    ${frame(
      7,
      `
      <circle cx="32" cy="25" r="29" fill="url(#termHalo)" />
      <rect x="24" y="39" width="16" height="16" fill="#374566" stroke="#111524" stroke-width="2.5" />
      <rect x="13" y="52" width="38" height="7" rx="3" fill="#4D618C" stroke="#111524" stroke-width="2.5" />
      <rect x="10" y="9" width="44" height="32" rx="6" fill="#475882" stroke="#111524" stroke-width="2.8" />
      <rect x="15" y="14" width="34" height="22" rx="3.5" fill="#3BE8C8" stroke="#D9FFFF" stroke-width="2" />
      <polyline points="19,25 25,20 31,29 37,19 45,25" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 8: Secret Compass Spark (Matteo hint) -->
    ${frame(
      8,
      `
      <circle cx="32" cy="32" r="28" fill="url(#sparkHalo)" />
      <polygon points="32,5 37.5,24.5 57,32 37.5,39.5 32,59 26.5,39.5 7,32 26.5,24.5"
        fill="#5CF2FF" stroke="#133A52" stroke-width="2.4" stroke-linejoin="round" />
      <polygon points="32,14 35.5,27 48,32 35.5,37 32,50 28.5,37 16,32 28.5,27"
        fill="#FFE57A" />
      <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
      `,
    )}
  </svg>`;

  const outFile = OUT('objects/collectibles.png');
  const previewFile = PREVIEW('collectibles-preview.png');
  await renderSvgToPng(svg, width, s, outFile, previewFile, '#141f3d');
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${s}, ${frames} frames HD 64x64)`);
}

export const WORLD_GENERATORS = {
  world1: generateWorld1Tiles,
};

async function main() {
  const target = process.argv[2];
  if (target && WORLD_GENERATORS[target]) {
    await WORLD_GENERATORS[target]();
    return;
  }
  for (const gen of Object.values(WORLD_GENERATORS)) {
    await gen();
  }
  await generateHdCollectibles();
}

// Esegue solo se invocato direttamente da CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
