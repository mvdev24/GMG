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
import {
  ENEMY_SHEET_GENERATORS,
  generateWorld2Enemies,
  generateWorld3Enemies,
} from './generate-enemy-assets.mjs';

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

/**
 * Mondo 2: "The First Escape" (Toscana al tramonto dorato — colline ocra/erba,
 * pietra di borgo, muretti a secco, ponti in legno, tetti in terracotta, siepi spinose,
 * lanterne calde e cartelli in legno).
 *
 * 24 tile 64x64 (1536x64), identico contratto di indici del Mondo 1:
 *  0: terreno erboso/ocra toscano
 *  1: muro in pietra di borgo toscano
 *  2: finestra calda ad arco di borgo/casale
 *  3: ponte in legno (standalone)
 *  4: tetto in terracotta / pedana a tema (standalone)
 *  5: muretto a secco
 *  6: muro in pietra incrinato segreto (Matteo [E])
 *  7: ponte di luce dorata (Gloria [E])
 *  8: siepe di rovi e spine (hazard)
 *  9/10: terminale in pietra antica Off / On
 *  11: comignolo in terracotta / decorazione borgo
 *  12: balaustra / ringhiera in ferro battuto
 *  13: finestra ad arco con persiane chiuse
 *  14: cartello in legno toscano
 *  15: lanterna checkpoint calda in ferro battuto
 *  16–17: angoli sx/dx terreno/pietra toscana
 *  18–20: ponte in legno 3-slice (sx, centro, dx)
 *  21–23: tetto in terracotta 3-slice (sx, centro, dx)
 */
export async function generateWorld2Tiles() {
  const s = TILE;
  const cols = 24;
  const width = s * cols;
  const tile = (idx, content) => `<g transform="translate(${idx * s},0)">${content}</g>`;

  const tuscanStoneWall = (seedOffset = 0) =>
    buildBrickPattern({
      y: 0,
      rows: 5,
      rowH: 12.8,
      palette: ['#A6805C', '#B88F67', '#946E4D', '#C49B72', '#876347'],
      highlight: '#EBD0A4',
      shadow: '#5C3D28',
      mortar: '#422B1D',
      seedOffset,
    });

  const tuscanEarthBody = (seedOffset = 0) =>
    buildBrickPattern({
      y: 16,
      rows: 4,
      rowH: 12,
      palette: ['#9E6A43', '#B0774B', '#8C5B38', '#BA8052'],
      highlight: '#D99E6A',
      shadow: '#5C351E',
      mortar: '#472816',
      seedOffset,
    });

  const grassTop = `
    <!-- Shadow under grassy lip -->
    <rect x="0" y="15" width="64" height="5" fill="#3D2112" opacity="0.55" />
    <!-- Golden-olive Tuscan turf -->
    <rect x="0" y="0" width="64" height="14" fill="url(#tuscGrass)" />
    <!-- Sunlit top grass rim -->
    <rect x="0" y="0" width="64" height="3.2" fill="#E3D96B" opacity="0.82" />
    <!-- Overhanging grass tufts -->
    <path d="M 0 12 Q 7 19 14 13 Q 22 20 30 13 Q 38 19 46 13 Q 55 20 64 12 L 64 10 L 0 10 Z" fill="#5D7330" />
    <path d="M 3 11 Q 8 16 12 11 M 21 11 Q 26 17 31 11 M 41 11 Q 47 16 52 11" fill="none" stroke="#8FA842" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
    <!-- Small warm pebbles in ochre soil -->
    <ellipse cx="14" cy="30" rx="5.5" ry="3.2" fill="#C99A6B" stroke="#59351E" stroke-width="1.2" opacity="0.82" />
    <ellipse cx="47" cy="44" rx="6" ry="3.6" fill="#BA895B" stroke="#59351E" stroke-width="1.2" opacity="0.82" />
    <circle cx="31" cy="54" r="3" fill="#D1A677" opacity="0.65" />
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${s}" viewBox="0 0 ${width} ${s}">
    <defs>
      <linearGradient id="tuscGrass" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#9EB846" />
        <stop offset="48%" stop-color="#6F8C32" />
        <stop offset="100%" stop-color="#4A5E22" />
      </linearGradient>
      <linearGradient id="tuscWinWarm" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFF6C2" />
        <stop offset="42%" stop-color="#FFCA5C" />
        <stop offset="85%" stop-color="#E8842E" />
        <stop offset="100%" stop-color="#BA541A" />
      </linearGradient>
      <linearGradient id="woodPlank" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#C98A53" />
        <stop offset="32%" stop-color="#9E6234" />
        <stop offset="82%" stop-color="#70401E" />
        <stop offset="100%" stop-color="#4D2912" />
      </linearGradient>
      <linearGradient id="terracottaTile" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#F08D5B" />
        <stop offset="35%" stop-color="#CF5B32" />
        <stop offset="78%" stop-color="#9C381B" />
        <stop offset="100%" stop-color="#69200E" />
      </linearGradient>
      <linearGradient id="goldBridge" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFF7C4" />
        <stop offset="35%" stop-color="#FFBA52" />
        <stop offset="100%" stop-color="#C94B72" />
      </linearGradient>
      <linearGradient id="thornGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFE0C2" />
        <stop offset="28%" stop-color="#D94B3D" />
        <stop offset="75%" stop-color="#6B2121" />
        <stop offset="100%" stop-color="#2E1214" />
      </linearGradient>
      <radialGradient id="tuscLanternGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFF7B8" stop-opacity="0.92" />
        <stop offset="50%" stop-color="#FFB845" stop-opacity="0.46" />
        <stop offset="100%" stop-color="#E87A24" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="tuscWinGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFD470" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#E8842E" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="tuscTermGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFE685" stop-opacity="0.58" />
        <stop offset="60%" stop-color="#FF9E44" stop-opacity="0.2" />
        <stop offset="100%" stop-color="#FF9E44" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 0: Terreno erboso/ocra toscano -->
    ${tile(0, `${tuscanEarthBody(1)}${grassTop}`)}

    <!-- 1: Pietra di borgo toscano -->
    ${tile(1, tuscanStoneWall(2))}

    <!-- 2: Finestra calda ad arco di borgo toscano con persiane verde salvia -->
    ${tile(
      2,
      `
      ${tuscanStoneWall(3)}
      <ellipse cx="32" cy="31" rx="29" ry="28" fill="url(#tuscWinGlow)" />
      <!-- Persiane verde salvia aperte ai lati -->
      <rect x="3" y="13" width="11" height="40" rx="1.5" fill="#527355" stroke="#263829" stroke-width="1.8" />
      <line x1="5" y1="19" x2="12" y2="19" stroke="#354D38" stroke-width="1.4" />
      <line x1="5" y1="26" x2="12" y2="26" stroke="#354D38" stroke-width="1.4" />
      <line x1="5" y1="33" x2="12" y2="33" stroke="#354D38" stroke-width="1.4" />
      <line x1="5" y1="40" x2="12" y2="40" stroke="#354D38" stroke-width="1.4" />
      <line x1="5" y1="47" x2="12" y2="47" stroke="#354D38" stroke-width="1.4" />
      <rect x="50" y="13" width="11" height="40" rx="1.5" fill="#527355" stroke="#263829" stroke-width="1.8" />
      <line x1="52" y1="19" x2="59" y2="19" stroke="#354D38" stroke-width="1.4" />
      <line x1="52" y1="26" x2="59" y2="26" stroke="#354D38" stroke-width="1.4" />
      <line x1="52" y1="33" x2="59" y2="33" stroke="#354D38" stroke-width="1.4" />
      <line x1="52" y1="40" x2="59" y2="40" stroke="#354D38" stroke-width="1.4" />
      <line x1="52" y1="47" x2="59" y2="47" stroke="#354D38" stroke-width="1.4" />
      <!-- Arco in pietra chiara -->
      <path d="M 14 53 L 14 23 A 18 16 0 0 1 50 23 L 50 53 Z" fill="#3B2518" stroke="#D9B68C" stroke-width="2.4" />
      <!-- Vetro dorato caldo -->
      <path d="M 17 51 L 17 24 A 15 13 0 0 1 47 24 L 47 51 Z" fill="url(#tuscWinWarm)" />
      <polygon points="19,20 31,14 23,36 19,36" fill="#FFFFFF" opacity="0.42" />
      <rect x="30.8" y="12" width="2.4" height="39" fill="#4D2D1D" />
      <rect x="17" y="31" width="30" height="2.4" fill="#4D2D1D" />
      <!-- Davanzale in pietra + piccolo vaso terracotta -->
      <rect x="11" y="51" width="42" height="6.5" rx="2" fill="#D9B68C" stroke="#452B1B" stroke-width="1.8" />
      <polygon points="27,51 37,51 35,44 29,44" fill="#C9562E" stroke="#4D1F10" stroke-width="1.2" />
      <circle cx="32" cy="43" r="3.4" fill="#5D8A38" />
      <circle cx="30" cy="41.5" r="1.4" fill="#FF6B78" />
      <circle cx="34" cy="42" r="1.4" fill="#FFD166" />
      `,
    )}

    <!-- 3: Ponte in legno rustico (standalone) -->
    ${tile(
      3,
      `
      <rect x="2" y="10" width="60" height="26" rx="5" fill="url(#woodPlank)" stroke="#331A0B" stroke-width="2.8" />
      <rect x="5" y="12" width="54" height="4" rx="2" fill="#EBB47A" opacity="0.6" />
      <line x1="22" y1="10" x2="22" y2="36" stroke="#3D1F0D" stroke-width="2.2" />
      <line x1="42" y1="10" x2="42" y2="36" stroke="#3D1F0D" stroke-width="2.2" />
      <!-- Chiodi e trave inferiore -->
      <rect x="4" y="34" width="56" height="8" rx="2" fill="#5C3217" stroke="#2B1408" stroke-width="2" />
      <circle cx="12" cy="18" r="2" fill="#402212" />
      <circle cx="32" cy="18" r="2" fill="#402212" />
      <circle cx="52" cy="18" r="2" fill="#402212" />
      <!-- Corde decorative sotto il ponte -->
      <path d="M 4 42 Q 32 54 60 42" fill="none" stroke="#C99B63" stroke-width="2.6" stroke-linecap="round" />
      `,
    )}

    <!-- 4: Tetto in tegole di terracotta toscana (standalone) -->
    ${tile(
      4,
      `
      <!-- Grondaia / cornicione caldo sotto le tegole -->
      <rect x="2" y="32" width="60" height="14" rx="3" fill="#B58D65" stroke="#3D2212" stroke-width="2.4" />
      <rect x="5" y="34" width="54" height="3" fill="#E3C39A" opacity="0.6" />
      <!-- Coppi curvi in terracotta -->
      <rect x="1" y="10" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="16.5" y="10" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="32" y="10" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="47.5" y="10" width="15.5" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <!-- Luce radente dorata sui coppi -->
      <rect x="5" y="13" width="6" height="16" rx="3" fill="#FFC48C" opacity="0.45" />
      <rect x="20.5" y="13" width="6" height="16" rx="3" fill="#FFC48C" opacity="0.45" />
      <rect x="36" y="13" width="6" height="16" rx="3" fill="#FFC48C" opacity="0.45" />
      <rect x="51" y="13" width="6" height="16" rx="3" fill="#FFC48C" opacity="0.45" />
      `,
    )}

    <!-- 5: Muretto a secco toscano -->
    ${tile(
      5,
      `
      <rect x="0" y="6" width="64" height="44" rx="4" fill="#4A3425" stroke="#291B12" stroke-width="2.4" />
      <!-- Pietre irregolari impilate a secco -->
      <rect x="2" y="8" width="22" height="13" rx="4.5" fill="#C4A581" stroke="#402C1E" stroke-width="1.8" />
      <rect x="25" y="8" width="18" height="13" rx="4.5" fill="#B3916D" stroke="#402C1E" stroke-width="1.8" />
      <rect x="44" y="8" width="18" height="13" rx="4.5" fill="#CFAF89" stroke="#402C1E" stroke-width="1.8" />
      <rect x="2" y="22" width="15" height="13" rx="4.5" fill="#A68462" stroke="#402C1E" stroke-width="1.8" />
      <rect x="18" y="22" width="26" height="13" rx="4.5" fill="#C9A882" stroke="#402C1E" stroke-width="1.8" />
      <rect x="45" y="22" width="17" height="13" rx="4.5" fill="#9E7C5A" stroke="#402C1E" stroke-width="1.8" />
      <rect x="2" y="36" width="24" height="12" rx="4" fill="#B89670" stroke="#402C1E" stroke-width="1.8" />
      <rect x="27" y="36" width="19" height="12" rx="4" fill="#9E7B59" stroke="#402C1E" stroke-width="1.8" />
      <rect x="47" y="36" width="15" height="12" rx="4" fill="#BF9E78" stroke="#402C1E" stroke-width="1.8" />
      <!-- Riflesso dorato superiore + piccolo ciuffo di muschio -->
      <rect x="4" y="9.5" width="56" height="2.4" rx="1" fill="#F5DFB8" opacity="0.65" />
      <ellipse cx="24" cy="21.5" rx="6" ry="2.2" fill="#78943B" opacity="0.85" />
      <ellipse cx="47" cy="35.5" rx="5" ry="2" fill="#6D8735" opacity="0.8" />
      `,
    )}

    <!-- 6: Muro segreto incrinato in pietra toscana (Matteo [E]) -->
    ${tile(
      6,
      `
      ${tuscanStoneWall(6)}
      <path d="M 19 2 L 31 18 L 22 33 L 39 47 L 28 62" fill="none" stroke="#36E8D9" stroke-width="9" stroke-linecap="round" opacity="0.28" />
      <path d="M 19 2 L 31 18 L 22 33 L 39 47 L 28 62 M 31 18 L 49 27 M 22 33 L 7 41 M 39 47 L 54 43"
        fill="none" stroke="#24150D" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 19 2 L 31 18 L 22 33 L 39 47 L 28 62 M 31 18 L 49 27 M 22 33 L 7 41 M 39 47 L 54 43"
        fill="none" stroke="#5BF5E8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 19 2 L 31 18 L 22 33 L 39 47 L 28 62"
        fill="none" stroke="#E0FFFC" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 7: Ponte di luce dorata/strategica (Gloria [E]) -->
    ${tile(
      7,
      `
      <rect x="0" y="8" width="64" height="38" rx="6" fill="#FFBA52" opacity="0.26" />
      <rect x="0" y="13" width="64" height="28" rx="4" fill="url(#goldBridge)" opacity="0.94" />
      <rect x="0" y="13" width="64" height="3.5" fill="#FFFBE0" />
      <rect x="0" y="38.5" width="64" height="2.5" fill="#FFD166" opacity="0.9" />
      <line x1="0" y1="22" x2="64" y2="22" stroke="#FFFFFF" stroke-width="1.5" opacity="0.65" />
      <line x1="0" y1="28" x2="64" y2="28" stroke="#FFF2A8" stroke-width="1.8" opacity="0.78" />
      <polygon points="16,20 22,27 16,34 10,27" fill="#FFFFFF" opacity="0.4" />
      <polygon points="48,20 54,27 48,34 42,27" fill="#FFFFFF" opacity="0.4" />
      `,
    )}

    <!-- 8: Siepe di rovi e spine toscane (hazard) -->
    ${tile(
      8,
      `
      <!-- Base cespuglio rovo scuro -->
      <ellipse cx="18" cy="52" rx="16" ry="11" fill="#2F3B1F" stroke="#181F10" stroke-width="2" />
      <ellipse cx="36" cy="50" rx="18" ry="12" fill="#3B4A26" stroke="#181F10" stroke-width="2" />
      <ellipse cx="50" cy="53" rx="13" ry="10" fill="#2A361C" stroke="#181F10" stroke-width="2" />
      <!-- Spine cremisi-ambra chiaramente leggibili come pericolo -->
      <polygon points="5,53 15,14 25,53" fill="url(#thornGrad)" stroke="#240B0B" stroke-width="2.6" stroke-linejoin="round" />
      <polygon points="20,53 32,8 44,53" fill="url(#thornGrad)" stroke="#240B0B" stroke-width="2.8" stroke-linejoin="round" />
      <polygon points="39,53 49,15 59,53" fill="url(#thornGrad)" stroke="#240B0B" stroke-width="2.6" stroke-linejoin="round" />
      <polygon points="13,50 15,20 17,50" fill="#FFE6CC" opacity="0.52" />
      <polygon points="29.5,50 32,14 34.5,50" fill="#FFE6CC" opacity="0.62" />
      <polygon points="47,50 49,21 51,50" fill="#FFE6CC" opacity="0.52" />
      `,
    )}

    <!-- 9: Piedistallo/terminale in pietra antica Off -->
    ${tile(
      9,
      `
      <rect x="14" y="12" width="36" height="50" rx="6" fill="#9E7E5E" stroke="#3B271A" stroke-width="2.8" />
      <rect x="16" y="14" width="32" height="4" rx="2" fill="#D9B993" opacity="0.7" />
      <rect x="20" y="20" width="24" height="19" rx="3" fill="#382820" stroke="#6E523D" stroke-width="2" />
      <circle cx="32" cy="46" r="4" fill="#D94B4B" stroke="#2E1111" stroke-width="1.5" />
      `,
    )}

    <!-- 10: Piedistallo/terminale in pietra antica On -->
    ${tile(
      10,
      `
      <circle cx="32" cy="28" r="28" fill="url(#tuscTermGlow)" />
      <rect x="14" y="12" width="36" height="50" rx="6" fill="#B5926E" stroke="#3B271A" stroke-width="2.8" />
      <rect x="16" y="14" width="32" height="4" rx="2" fill="#EBD0A4" opacity="0.8" />
      <rect x="20" y="20" width="24" height="19" rx="3" fill="#FFD166" stroke="#FFF8D4" stroke-width="2" />
      <circle cx="32" cy="46" r="4.5" fill="#7BF1A8" stroke="#1A3B28" stroke-width="1.5" />
      `,
    )}

    <!-- 11: Comignolo in terracotta del borgo -->
    ${tile(
      11,
      `
      <rect x="21" y="24" width="22" height="38" fill="#B38962" stroke="#3B2316" stroke-width="2.4" />
      <line x1="21" y1="36" x2="43" y2="36" stroke="#593824" stroke-width="1.8" />
      <line x1="21" y1="48" x2="43" y2="48" stroke="#593824" stroke-width="1.8" />
      <!-- Cappuccio in terracotta -->
      <polygon points="15,24 32,12 49,24" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.4" stroke-linejoin="round" />
      <rect x="27" y="22" width="10" height="5" fill="#3B2316" />
      <!-- Sbuffo leggero caldo -->
      <circle cx="34" cy="7" r="3.5" fill="#FFE6C2" opacity="0.4" />
      `,
    )}

    <!-- 12: Ringhiera in ferro battuto / balaustra borgo -->
    ${tile(
      12,
      `
      <rect x="0" y="27" width="64" height="5" fill="#4A3A36" stroke="#1E1412" stroke-width="1.6" />
      <rect x="0" y="27.5" width="64" height="1.5" fill="#9E7E6B" opacity="0.6" />
      <rect x="0" y="56" width="64" height="6.5" fill="#8C6B4F" stroke="#332115" stroke-width="1.6" />
      <rect x="7" y="32" width="3.8" height="24" fill="#3B2E2B" />
      <rect x="21" y="32" width="3.8" height="24" fill="#3B2E2B" />
      <rect x="39" y="32" width="3.8" height="24" fill="#3B2E2B" />
      <rect x="53" y="32" width="3.8" height="24" fill="#3B2E2B" />
      <circle cx="15" cy="44" r="5" fill="none" stroke="#4A3A36" stroke-width="2" />
      <circle cx="32" cy="44" r="5" fill="none" stroke="#4A3A36" stroke-width="2" />
      <circle cx="48" cy="44" r="5" fill="none" stroke="#4A3A36" stroke-width="2" />
      `,
    )}

    <!-- 13: Finestra ad arco con persiane verde salvia chiuse -->
    ${tile(
      13,
      `
      ${tuscanStoneWall(13)}
      <path d="M 13 53 L 13 23 A 19 17 0 0 1 51 23 L 51 53 Z" fill="#3D5940" stroke="#D1AE84" stroke-width="2.4" />
      <line x1="32" y1="8" x2="32" y2="53" stroke="#213323" stroke-width="2.4" />
      <line x1="16" y1="22" x2="48" y2="22" stroke="#2A402C" stroke-width="1.8" />
      <line x1="16" y1="30" x2="48" y2="30" stroke="#2A402C" stroke-width="1.8" />
      <line x1="16" y1="38" x2="48" y2="38" stroke="#2A402C" stroke-width="1.8" />
      <line x1="16" y1="46" x2="48" y2="46" stroke="#2A402C" stroke-width="1.8" />
      <rect x="10" y="51" width="44" height="6.5" rx="2" fill="#C7A37A" stroke="#422819" stroke-width="1.8" />
      `,
    )}

    <!-- 14: Cartello narrativo in legno toscano -->
    ${tile(
      14,
      `
      <rect x="29" y="32" width="6.5" height="30" fill="#7D4924" stroke="#2E180A" stroke-width="2" />
      <rect x="21" y="58" width="22" height="4.5" rx="2" fill="#6B5440" stroke="#2E180A" stroke-width="1.8" />
      <rect x="6" y="10" width="52" height="27" rx="5" fill="url(#woodPlank)" stroke="#331A0B" stroke-width="2.8" />
      <rect x="9" y="13" width="46" height="21" rx="3" fill="#FFF2D1" opacity="0.22" />
      <rect x="14" y="18" width="36" height="3.6" rx="1.8" fill="#FFF3C4" />
      <rect x="14" y="25.5" width="26" height="3.6" rx="1.8" fill="#FFD17A" opacity="0.9" />
      `,
    )}

    <!-- 15: Lanterna Checkpoint calda in ferro battuto -->
    ${tile(
      15,
      `
      <circle cx="32" cy="21" r="24" fill="url(#tuscLanternGlow)" />
      <rect x="29.5" y="29" width="5" height="33" fill="#3D2E29" stroke="#17100E" stroke-width="2" />
      <rect x="20" y="56" width="24" height="6" rx="2" fill="#6E523D" stroke="#2B1A11" stroke-width="2" />
      <!-- Corpo lanterna calda -->
      <rect x="21" y="11" width="22" height="19" rx="4" fill="#FFF3B0" stroke="#2B180E" stroke-width="2.8" />
      <rect x="24" y="13" width="16" height="15" rx="2" fill="url(#tuscWinWarm)" />
      <ellipse cx="32" cy="20" rx="5.5" ry="6.2" fill="#FFFFFF" opacity="0.78" />
      <polygon points="15,13 32,2.5 49,13" fill="#3D2E29" stroke="#17100E" stroke-width="2.4" stroke-linejoin="round" />
      <circle cx="32" cy="2.5" r="2.2" fill="#D9A86C" />
      `,
    )}

    <!-- 16: Angolo sinistro terreno toscano -->
    ${tile(
      16,
      `
      ${tuscanEarthBody(16)}
      ${grassTop}
      <!-- Pietre d'angolo a sinistra -->
      <rect x="0" y="14" width="10" height="14" rx="3" fill="#B5916B" stroke="#452B1B" stroke-width="1.6" />
      <rect x="0" y="29" width="12" height="15" rx="3" fill="#9E7956" stroke="#452B1B" stroke-width="1.6" />
      <rect x="0" y="45" width="10" height="17" rx="3" fill="#B8936C" stroke="#452B1B" stroke-width="1.6" />
      `,
    )}

    <!-- 17: Angolo destro terreno toscano -->
    ${tile(
      17,
      `
      ${tuscanEarthBody(17)}
      ${grassTop}
      <rect x="54" y="14" width="10" height="14" rx="3" fill="#B5916B" stroke="#452B1B" stroke-width="1.6" />
      <rect x="52" y="29" width="12" height="15" rx="3" fill="#9E7956" stroke="#452B1B" stroke-width="1.6" />
      <rect x="54" y="45" width="10" height="17" rx="3" fill="#B8936C" stroke="#452B1B" stroke-width="1.6" />
      `,
    )}

    <!-- 18: Ponte in legno 3-slice LEFT -->
    ${tile(
      18,
      `
      <!-- Palo sinistro -->
      <rect x="3" y="2" width="11" height="44" rx="3" fill="#7D4924" stroke="#2B1408" stroke-width="2.4" />
      <rect x="5" y="4" width="3" height="38" fill="#BD804C" opacity="0.6" />
      <!-- Tavole ponte -->
      <rect x="10" y="10" width="54" height="24" fill="url(#woodPlank)" />
      <line x1="10" y1="10" x2="64" y2="10" stroke="#2B1408" stroke-width="2.8" />
      <line x1="10" y1="34" x2="64" y2="34" stroke="#2B1408" stroke-width="2.8" />
      <rect x="12" y="12.5" width="52" height="3.8" fill="#EBB47A" opacity="0.58" />
      <line x1="30" y1="10" x2="30" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <line x1="50" y1="10" x2="50" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <!-- Corda catenaria -->
      <path d="M 14 7 Q 38 14 64 11" fill="none" stroke="#E0B67D" stroke-width="2.8" />
      `,
    )}

    <!-- 19: Ponte in legno 3-slice MIDDLE -->
    ${tile(
      19,
      `
      <rect x="0" y="10" width="64" height="24" fill="url(#woodPlank)" />
      <line x1="0" y1="10" x2="64" y2="10" stroke="#2B1408" stroke-width="2.8" />
      <line x1="0" y1="34" x2="64" y2="34" stroke="#2B1408" stroke-width="2.8" />
      <rect x="0" y="12.5" width="64" height="3.8" fill="#EBB47A" opacity="0.58" />
      <line x1="16" y1="10" x2="16" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <line x1="36" y1="10" x2="36" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <line x1="54" y1="10" x2="54" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <rect x="0" y="34" width="64" height="7" fill="#5C3217" stroke="#2B1408" stroke-width="1.8" />
      <circle cx="8" cy="20" r="1.8" fill="#3D1F0D" />
      <circle cx="26" cy="20" r="1.8" fill="#3D1F0D" />
      <circle cx="45" cy="20" r="1.8" fill="#3D1F0D" />
      `,
    )}

    <!-- 20: Ponte in legno 3-slice RIGHT -->
    ${tile(
      20,
      `
      <rect x="0" y="10" width="54" height="24" fill="url(#woodPlank)" />
      <line x1="0" y1="10" x2="54" y2="10" stroke="#2B1408" stroke-width="2.8" />
      <line x1="0" y1="34" x2="54" y2="34" stroke="#2B1408" stroke-width="2.8" />
      <rect x="0" y="12.5" width="52" height="3.8" fill="#EBB47A" opacity="0.58" />
      <line x1="14" y1="10" x2="14" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <line x1="34" y1="10" x2="34" y2="34" stroke="#3D1F0D" stroke-width="2.2" />
      <!-- Palo destro -->
      <rect x="50" y="2" width="11" height="44" rx="3" fill="#7D4924" stroke="#2B1408" stroke-width="2.4" />
      <rect x="52" y="4" width="3" height="38" fill="#BD804C" opacity="0.6" />
      <path d="M 0 11 Q 26 14 50 7" fill="none" stroke="#E0B67D" stroke-width="2.8" />
      `,
    )}

    <!-- 21: Tetto in terracotta / pedana borgo 3-slice LEFT -->
    ${tile(
      21,
      `
      <path d="M 64 31 L 10 31 Q 3 31 3 38 L 3 43 Q 3 47 10 47 L 64 47 Z" fill="#B58D65" stroke="#3D2212" stroke-width="2.4" />
      <rect x="3" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="18" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="33" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="48" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="7" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="22" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="37" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="52" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      `,
    )}

    <!-- 22: Tetto in terracotta / pedana borgo 3-slice MIDDLE -->
    ${tile(
      22,
      `
      <rect x="0" y="31" width="64" height="16" fill="#B58D65" />
      <line x1="0" y1="47" x2="64" y2="47" stroke="#3D2212" stroke-width="2.4" />
      <rect x="0" y="33.5" width="64" height="3" fill="#E3C39A" opacity="0.55" />
      <rect x="0" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="16" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="32" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="48" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="4" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="20" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="36" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="52" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      `,
    )}

    <!-- 23: Tetto in terracotta / pedana borgo 3-slice RIGHT -->
    ${tile(
      23,
      `
      <path d="M 0 31 L 54 31 Q 61 31 61 38 L 61 43 Q 61 47 54 47 L 0 47 Z" fill="#B58D65" stroke="#3D2212" stroke-width="2.4" />
      <rect x="0" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="15" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="30" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="45" y="9" width="16" height="25" rx="6" fill="url(#terracottaTile)" stroke="#42170A" stroke-width="2.2" />
      <rect x="4" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="19" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="34" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      <rect x="49" y="12" width="5.5" height="16" rx="2.5" fill="#FFC48C" opacity="0.48" />
      `,
    )}
  </svg>`;

  const outFile = OUT('worlds/world2_tiles.png');
  const previewFile = PREVIEW('world2-tiles-preview.png');
  await renderSvgToPng(svg, width, s, outFile, previewFile, '#69343e');
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${s}, ${cols} tiles HD 64x64)`);
}

/**
 * Meccaniche ambientali HD condivise su tutti i Mondi 1–8 (7 frame 64x64 = 448x64, RGBA 32-bit, LINEAR):
 *  0: Trampolino elastico (idle)
 *  1: Trampolino elastico (compresso / squash)
 *  2: Piattaforma a crollo (solida ma chiaramente fessurata)
 *  3: Piattaforma a crollo (tremante / in cedimento)
 *  4: Interruttore a tempo P-Switch (pronto / non premuto)
 *  5: Interruttore a tempo P-Switch (premuto / attivo)
 *  6: Piattaforma temporanea P-Switch (energia dorata/ciano)
 */
export async function generateEnvironmentalMechanics() {
  const s = TILE;
  const frames = 7;
  const width = s * frames;
  const frame = (idx, content) => `<g transform="translate(${idx * s},0)">${content}</g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${s}" viewBox="0 0 ${width} ${s}">
    <defs>
      <linearGradient id="springPadTop" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FF8DA1" />
        <stop offset="35%" stop-color="#F2385A" />
        <stop offset="100%" stop-color="#A61433" />
      </linearGradient>
      <linearGradient id="springMetal" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#9FA8C7" />
        <stop offset="35%" stop-color="#FFFFFF" />
        <stop offset="70%" stop-color="#D4DDF2" />
        <stop offset="100%" stop-color="#6B7494" />
      </linearGradient>
      <linearGradient id="springBase" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFD970" />
        <stop offset="55%" stop-color="#E39A24" />
        <stop offset="100%" stop-color="#8C4E0B" />
      </linearGradient>
      <linearGradient id="crumbleSlab" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#D1A679" />
        <stop offset="28%" stop-color="#A6764E" />
        <stop offset="78%" stop-color="#784E32" />
        <stop offset="100%" stop-color="#4A2D1B" />
      </linearGradient>
      <linearGradient id="crumbleShake" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#F2BF8A" />
        <stop offset="35%" stop-color="#C97E49" />
        <stop offset="80%" stop-color="#8C4927" />
        <stop offset="100%" stop-color="#522414" />
      </linearGradient>
      <linearGradient id="pSwitchTop" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#8AE8FF" />
        <stop offset="35%" stop-color="#28A6F5" />
        <stop offset="100%" stop-color="#1456B8" />
      </linearGradient>
      <linearGradient id="pSwitchBase" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#E8EDF7" />
        <stop offset="50%" stop-color="#AEB8D1" />
        <stop offset="100%" stop-color="#616B8A" />
      </linearGradient>
      <linearGradient id="timedTile" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#B8FAFF" />
        <stop offset="32%" stop-color="#45D9FF" />
        <stop offset="85%" stop-color="#1E82D9" />
        <stop offset="100%" stop-color="#124C99" />
      </linearGradient>
      <radialGradient id="switchHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#69E6FF" stop-opacity="0.45" />
        <stop offset="100%" stop-color="#28A6F5" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 0: Spring Pad (idle) -->
    ${frame(
      0,
      `
      <!-- Ground base plate -->
      <rect x="7" y="52" width="50" height="10" rx="3.5" fill="url(#springBase)" stroke="#291507" stroke-width="2.6" />
      <rect x="11" y="54" width="42" height="2.4" rx="1" fill="#FFF3B8" opacity="0.7" />
      <!-- Metallic coil zig-zag -->
      <path d="M 18 52 L 46 43 L 18 35 L 46 27 L 18 20" fill="none" stroke="#181C2E" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 18 52 L 46 43 L 18 35 L 46 27 L 18 20" fill="none" stroke="url(#springMetal)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Top elastic cushion pad -->
      <rect x="4" y="9" width="56" height="15" rx="6" fill="url(#springPadTop)" stroke="#2E0815" stroke-width="2.8" />
      <rect x="9" y="12" width="46" height="3.8" rx="1.9" fill="#FFD1DC" opacity="0.78" />
      <!-- Golden upward chevron badge -->
      <polyline points="24,20 32,14 40,20" fill="none" stroke="#FFE680" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 1: Spring Pad (compressed / squash) -->
    ${frame(
      1,
      `
      <rect x="5" y="52" width="54" height="10" rx="3.5" fill="url(#springBase)" stroke="#291507" stroke-width="2.6" />
      <rect x="9" y="54" width="46" height="2.4" rx="1" fill="#FFF3B8" opacity="0.7" />
      <!-- Compressed coil -->
      <path d="M 14 52 L 50 47 L 14 42 L 50 37 L 14 33" fill="none" stroke="#181C2E" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 14 52 L 50 47 L 14 42 L 50 37 L 14 33" fill="none" stroke="url(#springMetal)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Squashed cushion pad -->
      <rect x="2" y="24" width="60" height="13" rx="5.5" fill="url(#springPadTop)" stroke="#2E0815" stroke-width="2.8" />
      <rect x="7" y="26.5" width="50" height="3.5" rx="1.7" fill="#FFD1DC" opacity="0.82" />
      <polyline points="24,33.5 32,28 40,33.5" fill="none" stroke="#FFF4B0" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 2: Crumbling Platform (solid cracked ledge) -->
    ${frame(
      2,
      `
      <rect x="1" y="6" width="62" height="44" rx="6" fill="url(#crumbleSlab)" stroke="#26130A" stroke-width="2.8" />
      <!-- Top dusty rim highlight -->
      <rect x="4" y="9" width="56" height="6" rx="2.5" fill="#F2D1A6" opacity="0.65" />
      <!-- Segmented stone/plank joints -->
      <line x1="21" y1="8" x2="21" y2="48" stroke="#361B0E" stroke-width="2.4" />
      <line x1="44" y1="8" x2="44" y2="48" stroke="#361B0E" stroke-width="2.4" />
      <!-- Tell-tale jagged cracks -->
      <path d="M 12 10 L 18 22 L 13 33 L 20 46" fill="none" stroke="#1E0D06" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 32 9 L 29 24 L 36 34 L 31 48" fill="none" stroke="#1E0D06" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 52 12 L 47 26 L 54 38 L 49 47" fill="none" stroke="#1E0D06" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Subtle warm amber warning rim inside center crack -->
      <path d="M 32 10 L 29 24 L 36 34 L 31 46" fill="none" stroke="#FFCF70" stroke-width="1.2" opacity="0.65" />
      <!-- Hanging pebbles underneath -->
      <polygon points="14,50 18,57 22,50" fill="#633D25" stroke="#26130A" stroke-width="1.6" />
      <polygon points="42,50 47,58 51,50" fill="#633D25" stroke="#26130A" stroke-width="1.6" />
      `,
    )}

    <!-- 3: Crumbling Platform (shaking / about to collapse) -->
    ${frame(
      3,
      `
      <rect x="2" y="7" width="60" height="43" rx="6" fill="url(#crumbleShake)" stroke="#2E0F06" stroke-width="2.8" />
      <rect x="5" y="10" width="54" height="5" rx="2" fill="#FFE4B5" opacity="0.72" />
      <!-- Widened fracturing fissures glowing warm orange -->
      <path d="M 11 9 L 19 23 L 12 34 L 21 48" fill="none" stroke="#1E0A04" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 32 8 L 27 24 L 37 35 L 30 49" fill="none" stroke="#1E0A04" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 52 10 L 45 26 L 55 38 L 48 48" fill="none" stroke="#1E0A04" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 11 9 L 19 23 L 12 34 L 21 48" fill="none" stroke="#FFD166" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 32 8 L 27 24 L 37 35 L 30 49" fill="none" stroke="#FFF0A8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 52 10 L 45 26 L 55 38 L 48 48" fill="none" stroke="#FFD166" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Falling pebble chips -->
      <rect x="13" y="53" width="6" height="6" rx="1.5" fill="#9E623C" stroke="#26130A" stroke-width="1.4" />
      <rect x="30" y="56" width="5" height="5" rx="1.2" fill="#C48352" stroke="#26130A" stroke-width="1.4" />
      <rect x="46" y="52" width="6" height="6" rx="1.5" fill="#8C4E2B" stroke="#26130A" stroke-width="1.4" />
      `,
    )}

    <!-- 4: Timed P-Switch (idle / ready) -->
    ${frame(
      4,
      `
      <circle cx="32" cy="30" r="28" fill="url(#switchHalo)" />
      <!-- Pedestal base -->
      <rect x="8" y="45" width="48" height="16" rx="4" fill="url(#pSwitchBase)" stroke="#14192E" stroke-width="2.8" />
      <rect x="12" y="48" width="40" height="3" rx="1.5" fill="#FFFFFF" opacity="0.6" />
      <!-- Raised glowing blue P-Switch plunger -->
      <rect x="14" y="15" width="36" height="31" rx="7" fill="url(#pSwitchTop)" stroke="#0B224D" stroke-width="3" />
      <rect x="18" y="18" width="28" height="5" rx="2.5" fill="#D9FAFF" opacity="0.82" />
      <!-- Crisp "P" emblem -->
      <path d="M 26 39 L 26 24 L 34 24 C 38.5 24 40 26.5 40 29.5 C 40 32.5 38.5 35 34 35 L 26 35"
        fill="none" stroke="#FFF6B8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 5: Timed P-Switch (pressed / active) -->
    ${frame(
      5,
      `
      <circle cx="32" cy="44" r="24" fill="url(#switchHalo)" />
      <!-- Pedestal base -->
      <rect x="8" y="45" width="48" height="16" rx="4" fill="url(#pSwitchBase)" stroke="#14192E" stroke-width="2.8" />
      <rect x="12" y="48" width="40" height="3" rx="1.5" fill="#FFFFFF" opacity="0.55" />
      <!-- Depressed plunger cap -->
      <rect x="14" y="34" width="36" height="13" rx="5" fill="url(#pSwitchTop)" stroke="#0B224D" stroke-width="2.8" />
      <rect x="18" y="36.5" width="28" height="3.2" rx="1.5" fill="#E3FCFF" opacity="0.85" />
      <!-- Active cyan indicator LED on pedestal -->
      <circle cx="32" cy="54" r="3.8" fill="#59F5FF" stroke="#0B224D" stroke-width="1.5" />
      `,
    )}

    <!-- 6: Timed Temporary Platform tile (P-Switch materialized block) -->
    ${frame(
      6,
      `
      <rect x="2" y="4" width="60" height="56" rx="9" fill="url(#timedTile)" stroke="#0B2B59" stroke-width="3" />
      <rect x="7" y="9" width="50" height="46" rx="5.5" fill="none" stroke="#D9FCFF" stroke-width="2.2" stroke-dasharray="7 5" opacity="0.9" />
      <rect x="9" y="10" width="46" height="6" rx="3" fill="#FFFFFF" opacity="0.62" />
      <!-- Clock / star diamond center emblem -->
      <polygon points="32,19 42,32 32,45 22,32" fill="#FFE680" stroke="#0B2B59" stroke-width="2" stroke-linejoin="round" />
      <circle cx="32" cy="32" r="3.5" fill="#FFFFFF" />
      `,
    )}
  </svg>`;

  const outFile = OUT('objects/environmental_mechanics.png');
  const previewFile = PREVIEW('environmental-mechanics-preview.png');
  await renderSvgToPng(svg, width, s, outFile, previewFile, '#141f3d');
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${s}, ${frames} frames HD 64x64)`);
}

/**
 * Mondo 3: "Building Our World" (Acquisto e Ristrutturazione di Casa — mattoni rossi/caldi,
 * pavimento legno/cemento, finestre luminose di casa nuova, impalcature metalliche/assi di legno,
 * scatoloni del trasloco, muro di mattoni fragili per `breaker_smash`, ponte blueprint azzurro,
 * chiodi da cantiere, quadri elettrici Off/On, faretti/lampade da cantiere).
 *
 * 24 tile 64x64 (1536x64), identico contratto di indici dei Mondi 1–2:
 *  0: pavimento legno/cemento su mattoni caldi
 *  1: muro di mattoni rossi/caldi in ristrutturazione
 *  2: finestra luminosa di casa nuova (luce calda + cornice chiara)
 *  3: impalcatura metallica con asse di legno (standalone)
 *  4: scatoloni del trasloco (standalone)
 *  5: trave in acciaio / legno lamellare da cantiere
 *  6: muro di mattoni fragili (crepe arancio/oro per Martello `breaker_smash` & segreti)
 *  7: ponte blueprint azzurro (cianografia tecnica per Gloria)
 *  8: chiodi & pericoli da cantiere (hazard)
 *  9/10: quadro elettrico da cantiere Off / On
 *  11: faretto / gru-lampada da cantiere (rooftop decor)
 *  12: parapetto di sicurezza da cantiere (giallo-nero / metallo)
 *  13: finestra con vetri nuovi & nastro carta
 *  14: cartello da cantiere narrativo
 *  15: lampada calda da cantiere Checkpoint
 *  16–17: angoli sx/dx pavimento legno/cemento
 *  18–20: impalcatura metallica/assi di legno 3-slice (sx, centro, dx)
 *  21–23: scatoloni del trasloco & asse 3-slice (sx, centro, dx)
 */
export async function generateWorld3Tiles() {
  const s = TILE;
  const cols = 24;
  const width = s * cols;
  const tile = (idx, content) => `<g transform="translate(${idx * s},0)">${content}</g>`;

  const warmBrickWall = (seedOffset = 0) =>
    buildBrickPattern({
      y: 0,
      rows: 5,
      rowH: 12.8,
      palette: ['#B34B30', '#C45839', '#9E3E26', '#CF6644'],
      highlight: '#EDA17A',
      shadow: '#6E2616',
      mortar: '#D9C8B2',
      seedOffset,
    });

  const floorTopBricks = (seedOffset = 0) =>
    buildBrickPattern({
      y: 18,
      rows: 4,
      rowH: 11.5,
      palette: ['#BA5034', '#C95E3E', '#A64228', '#D16A47'],
      highlight: '#F0A882',
      shadow: '#6E2616',
      mortar: '#D4C3AE',
      seedOffset,
    });

  const woodConcreteFloor = `
    <!-- Cast shadow onto bricks below -->
    <rect x="0" y="16" width="64" height="5" fill="#2E130B" opacity="0.45" />
    <!-- Concrete slab base -->
    <rect x="0" y="10" width="64" height="7" fill="#8C99A8" />
    <rect x="0" y="15.2" width="64" height="1.8" fill="#465261" />
    <!-- Warm oak parquet/plank top -->
    <rect x="0" y="0" width="64" height="11" fill="url(#w3Parquet)" />
    <rect x="0" y="0" width="64" height="2.4" fill="#FFE6B8" opacity="0.88" />
    <line x1="21" y1="0.5" x2="21" y2="11" stroke="#7A4924" stroke-width="1.6" />
    <line x1="43" y1="0.5" x2="43" y2="11" stroke="#7A4924" stroke-width="1.6" />
    <circle cx="10" cy="5.5" r="1.2" fill="#5E3519" opacity="0.7" />
    <circle cx="54" cy="5.5" r="1.2" fill="#5E3519" opacity="0.7" />
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${s}" viewBox="0 0 ${width} ${s}">
    <defs>
      <linearGradient id="w3Parquet" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#EBB778" />
        <stop offset="50%" stop-color="#CC8B49" />
        <stop offset="100%" stop-color="#965D28" />
      </linearGradient>
      <linearGradient id="w3NewWin" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFBE0" />
        <stop offset="48%" stop-color="#FFE18A" />
        <stop offset="100%" stop-color="#F5A84C" />
      </linearGradient>
      <linearGradient id="w3GlassCool" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#BCEBFF" />
        <stop offset="55%" stop-color="#6CB9E6" />
        <stop offset="100%" stop-color="#3C78A8" />
      </linearGradient>
      <linearGradient id="w3ScaffWood" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#F2C98A" />
        <stop offset="52%" stop-color="#C98D49" />
        <stop offset="100%" stop-color="#8A5624" />
      </linearGradient>
      <linearGradient id="w3ScaffMetal" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#C4D4E6" />
        <stop offset="50%" stop-color="#768BA3" />
        <stop offset="100%" stop-color="#3C4B5E" />
      </linearGradient>
      <linearGradient id="w3Box" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#E8BA84" />
        <stop offset="52%" stop-color="#C98E51" />
        <stop offset="100%" stop-color="#8F5C2B" />
      </linearGradient>
      <linearGradient id="w3Beam" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFBB55" />
        <stop offset="45%" stop-color="#E67E22" />
        <stop offset="100%" stop-color="#8C3F0E" />
      </linearGradient>
      <linearGradient id="w3Blueprint" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#8AF0FF" />
        <stop offset="30%" stop-color="#2894E6" />
        <stop offset="100%" stop-color="#144F8C" />
      </linearGradient>
      <linearGradient id="w3NailSteel" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="35%" stop-color="#B8C9DC" />
        <stop offset="85%" stop-color="#5E7087" />
        <stop offset="100%" stop-color="#2E3A4A" />
      </linearGradient>
      <radialGradient id="w3LampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFBE0" stop-opacity="0.92" />
        <stop offset="50%" stop-color="#FFCA57" stop-opacity="0.45" />
        <stop offset="100%" stop-color="#FF9926" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 0: Warm oak/concrete floor over red renovation bricks -->
    ${tile(0, `${floorTopBricks(1)}${woodConcreteFloor}`)}

    <!-- 1: Warm red renovation brick wall -->
    ${tile(1, warmBrickWall(2))}

    <!-- 2: Bright new-home window with warm glowing interior -->
    ${tile(
      2,
      `
      ${warmBrickWall(3)}
      <rect x="8" y="5" width="48" height="52" rx="4" fill="#3B2318" />
      <!-- Crisp white new-home window frame -->
      <rect x="10" y="7" width="44" height="48" rx="3" fill="#FAF6EE" stroke="#3B2318" stroke-width="2" />
      <rect x="14" y="11" width="36" height="40" rx="1.5" fill="url(#w3NewWin)" />
      <!-- Diagonal warm sunlight sheen -->
      <polygon points="15,12 31,12 19,32 15,32" fill="#FFFFFF" opacity="0.52" />
      <!-- Clean white mullions -->
      <rect x="30.5" y="11" width="3" height="40" fill="#FAF6EE" />
      <rect x="14" y="29" width="36" height="3" fill="#FAF6EE" />
      <!-- Stone windowsill -->
      <rect x="6" y="52" width="52" height="7" rx="2" fill="#E6DED0" stroke="#3B2318" stroke-width="1.8" />
      <rect x="8" y="53" width="48" height="2" fill="#FFFFFF" opacity="0.7" />
      `,
    )}

    <!-- 3: Standalone metal scaffolding & wooden plank -->
    ${tile(
      3,
      `
      <!-- Steel pipe support legs & diagonal brace -->
      <rect x="6" y="18" width="5" height="40" fill="url(#w3ScaffMetal)" stroke="#1B2430" stroke-width="1.8" />
      <rect x="53" y="18" width="5" height="40" fill="url(#w3ScaffMetal)" stroke="#1B2430" stroke-width="1.8" />
      <line x1="10" y1="54" x2="54" y2="20" stroke="#536880" stroke-width="4" />
      <line x1="54" y1="54" x2="10" y2="20" stroke="#7E96B0" stroke-width="2.6" />
      <!-- Heavy wooden plank deck -->
      <rect x="2" y="6" width="60" height="15" rx="3" fill="url(#w3ScaffWood)" stroke="#38200D" stroke-width="2.4" />
      <rect x="5" y="8.5" width="54" height="3" rx="1.5" fill="#FFE6B8" opacity="0.7" />
      <circle cx="9" cy="13.5" r="1.8" fill="#4A2B12" />
      <circle cx="55" cy="13.5" r="1.8" fill="#4A2B12" />
      `,
    )}

    <!-- 4: Standalone Moving Box platform -->
    ${tile(
      4,
      `
      <rect x="3" y="6" width="58" height="48" rx="5" fill="url(#w3Box)" stroke="#38200D" stroke-width="2.6" />
      <!-- Packing tape strip -->
      <rect x="26" y="6" width="12" height="48" fill="#F7E4BD" opacity="0.82" />
      <rect x="5" y="9" width="54" height="4" rx="1.5" fill="#FFF0CF" opacity="0.5" />
      <!-- Fragile sticker -->
      <rect x="8" y="34" width="16" height="12" rx="2" fill="#FFF8E8" stroke="#C94126" stroke-width="1.6" />
      <line x1="11" y1="39" x2="21" y2="39" stroke="#C94126" stroke-width="2" />
      <line x1="11" y1="43" x2="18" y2="43" stroke="#C94126" stroke-width="1.6" />
      <!-- Box flap shadow line -->
      <line x1="4" y1="18" x2="60" y2="18" stroke="#6E411B" stroke-width="1.8" opacity="0.65" />
      `,
    )}

    <!-- 5: Construction steel I-beam (orange safety girder) -->
    ${tile(
      5,
      `
      <rect x="0" y="6" width="64" height="44" fill="url(#w3Beam)" stroke="#331708" stroke-width="2.4" />
      <rect x="0" y="6" width="64" height="8" fill="#FFCB70" />
      <rect x="0" y="13" width="64" height="2" fill="#5E290A" />
      <rect x="0" y="42" width="64" height="8" fill="#AD5216" />
      <path d="M 4 42 L 22 15 L 42 42 L 60 15" fill="none" stroke="#451C07" stroke-width="6" stroke-linejoin="round" />
      <path d="M 4 42 L 22 15 L 42 42 L 60 15" fill="none" stroke="#FFAE4A" stroke-width="2.6" stroke-linejoin="round" />
      <circle cx="9" cy="10" r="2" fill="#FFF2CC" />
      <circle cx="32" cy="10" r="2" fill="#FFF2CC" />
      <circle cx="55" cy="10" r="2" fill="#FFF2CC" />
      `,
    )}

    <!-- 6: Fragile cracked brick wall (Matteo breaker_smash & secrets!) -->
    ${tile(
      6,
      `
      ${buildBrickPattern({
        y: 0,
        rows: 5,
        rowH: 12.8,
        palette: ['#C75E38', '#D67045', '#A84828', '#DE7C4E'],
        highlight: '#FFC28A',
        shadow: '#692412',
        mortar: '#4A2114',
        seedOffset: 9,
      })}
      <!-- Warm amber hammer-target crack glow -->
      <path d="M 16 2 L 29 19 L 19 35 L 39 48 L 30 62" fill="none" stroke="#FFAA33" stroke-width="10" stroke-linecap="round" opacity="0.28" />
      <path d="M 16 2 L 29 19 L 19 35 L 39 48 L 30 62 M 29 19 L 51 25 M 19 35 L 6 43 M 39 48 L 56 44"
        fill="none" stroke="#240C05" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 16 2 L 29 19 L 19 35 L 39 48 L 30 62 M 29 19 L 51 25 M 19 35 L 6 43 M 39 48 L 56 44"
        fill="none" stroke="#FFD15C" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 16 2 L 29 19 L 19 35 L 39 48 L 30 62"
        fill="none" stroke="#FFF8D6" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
      `,
    )}

    <!-- 7: Architectural Blueprint Bridge / Block (Gloria [E]) -->
    ${tile(
      7,
      `
      <rect x="0" y="8" width="64" height="44" rx="5" fill="#48C6FF" opacity="0.24" />
      <rect x="1" y="11" width="62" height="38" rx="4" fill="url(#w3Blueprint)" stroke="#D9F8FF" stroke-width="2.4" />
      <!-- Blueprint architectural grid lines -->
      <line x1="1" y1="22" x2="63" y2="22" stroke="#B8F3FF" stroke-width="1.2" opacity="0.6" />
      <line x1="1" y1="34" x2="63" y2="34" stroke="#B8F3FF" stroke-width="1.2" opacity="0.6" />
      <line x1="16" y1="11" x2="16" y2="49" stroke="#B8F3FF" stroke-width="1.2" opacity="0.55" />
      <line x1="32" y1="11" x2="32" y2="49" stroke="#B8F3FF" stroke-width="1.2" opacity="0.55" />
      <line x1="48" y1="11" x2="48" y2="49" stroke="#B8F3FF" stroke-width="1.2" opacity="0.55" />
      <!-- Crisp top drafting edge + measurement ticks -->
      <rect x="1" y="11" width="62" height="4" fill="#E0FBFF" opacity="0.95" />
      <rect x="5" y="15" width="54" height="30" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.85" />
      `,
    )}

    <!-- 8: Construction Nails & Hazard Strip -->
    ${tile(
      8,
      `
      <!-- Yellow/black warning base plank -->
      <rect x="1" y="51" width="62" height="12" rx="2" fill="#F7B731" stroke="#1E130C" stroke-width="2.2" />
      <polygon points="8,51 18,51 12,63 2,63" fill="#1E130C" />
      <polygon points="28,51 38,51 32,63 22,63" fill="#1E130C" />
      <polygon points="48,51 58,51 52,63 42,63" fill="#1E130C" />
      <!-- Gleaming sharp steel nails pointing up -->
      <polygon points="6,51 14,12 22,51" fill="url(#w3NailSteel)" stroke="#18212E" stroke-width="2.6" stroke-linejoin="round" />
      <polygon points="22,51 32,6 42,51" fill="url(#w3NailSteel)" stroke="#18212E" stroke-width="2.8" stroke-linejoin="round" />
      <polygon points="42,51 50,12 58,51" fill="url(#w3NailSteel)" stroke="#18212E" stroke-width="2.6" stroke-linejoin="round" />
      <polygon points="12,49 14,18 16,49" fill="#FFFFFF" opacity="0.7" />
      <polygon points="30,49 32,12 34,49" fill="#FFFFFF" opacity="0.75" />
      <polygon points="48,49 50,18 52,49" fill="#FFFFFF" opacity="0.7" />
      `,
    )}

    <!-- 9: Electrical Breaker Panel Off -->
    ${tile(
      9,
      `
      <rect x="12" y="8" width="40" height="54" rx="5" fill="#6F8096" stroke="#1A222E" stroke-width="2.8" />
      <rect x="15" y="11" width="34" height="4" rx="2" fill="#B5C7DB" opacity="0.7" />
      <rect x="18" y="18" width="28" height="22" rx="3" fill="#232B38" stroke="#3F4D61" stroke-width="2" />
      <polygon points="34,21 26,31 32,31 29,38 38,28 32,28" fill="#F7B731" opacity="0.55" />
      <circle cx="32" cy="48" r="4.5" fill="#E84142" stroke="#1A222E" stroke-width="1.6" />
      `,
    )}

    <!-- 10: Electrical Breaker Panel On -->
    ${tile(
      10,
      `
      <circle cx="32" cy="28" r="28" fill="url(#w3LampGlow)" opacity="0.55" />
      <rect x="12" y="8" width="40" height="54" rx="5" fill="#7C91AB" stroke="#1A222E" stroke-width="2.8" />
      <rect x="15" y="11" width="34" height="4" rx="2" fill="#D4E6FA" opacity="0.8" />
      <rect x="18" y="18" width="28" height="22" rx="3" fill="#48D4FF" stroke="#E0FBFF" stroke-width="2" />
      <polygon points="34,20 25,31 32,31 29,39 39,28 32,28" fill="#FFF8B8" />
      <circle cx="32" cy="48" r="4.5" fill="#5CF29B" stroke="#143322" stroke-width="1.6" />
      `,
    )}

    <!-- 11: Construction Work Floodlight / Crane Lamp (rooftop decor) -->
    ${tile(
      11,
      `
      <circle cx="32" cy="18" r="20" fill="url(#w3LampGlow)" opacity="0.65" />
      <!-- Yellow steel tripod -->
      <line x1="16" y1="62" x2="32" y2="34" stroke="#24190E" stroke-width="6" stroke-linecap="round" />
      <line x1="48" y1="62" x2="32" y2="34" stroke="#24190E" stroke-width="6" stroke-linecap="round" />
      <line x1="16" y1="62" x2="32" y2="34" stroke="#F7B731" stroke-width="3" stroke-linecap="round" />
      <line x1="48" y1="62" x2="32" y2="34" stroke="#F7B731" stroke-width="3" stroke-linecap="round" />
      <line x1="32" y1="54" x2="32" y2="24" stroke="#536880" stroke-width="4" />
      <!-- Floodlight housing -->
      <rect x="18" y="9" width="28" height="18" rx="4" fill="#F7B731" stroke="#24190E" stroke-width="2.6" />
      <rect x="22" y="12" width="20" height="12" rx="2" fill="#FFFBE0" />
      `,
    )}

    <!-- 12: Safety Barrier Railing (caution yellow-black) -->
    ${tile(
      12,
      `
      <rect x="6" y="28" width="5" height="34" fill="#5D7087" stroke="#18212E" stroke-width="1.6" />
      <rect x="53" y="28" width="5" height="34" fill="#5D7087" stroke="#18212E" stroke-width="1.6" />
      <rect x="0" y="30" width="64" height="10" fill="#F7B731" stroke="#1E130C" stroke-width="2" />
      <polygon points="8,30 18,30 12,40 2,40" fill="#1E130C" />
      <polygon points="28,30 38,30 32,40 22,40" fill="#1E130C" />
      <polygon points="48,30 58,30 52,40 42,40" fill="#1E130C" />
      <rect x="0" y="48" width="64" height="5" fill="#7D91A8" stroke="#18212E" stroke-width="1.5" />
      `,
    )}

    <!-- 13: New Glass Window with painter's tape X (in renovation) -->
    ${tile(
      13,
      `
      ${warmBrickWall(13)}
      <rect x="8" y="5" width="48" height="52" rx="4" fill="#3B2318" />
      <rect x="10" y="7" width="44" height="48" rx="3" fill="#EAE4D8" stroke="#3B2318" stroke-width="2" />
      <rect x="14" y="11" width="36" height="40" rx="1.5" fill="url(#w3GlassCool)" />
      <!-- Blue painter's masking tape X on fresh glass -->
      <line x1="20" y1="18" x2="44" y2="42" stroke="#F7E8B5" stroke-width="3.2" opacity="0.82" />
      <line x1="44" y1="18" x2="20" y2="42" stroke="#F7E8B5" stroke-width="3.2" opacity="0.82" />
      <rect x="6" y="52" width="52" height="7" rx="2" fill="#D4CCC0" stroke="#3B2318" stroke-width="1.8" />
      `,
    )}

    <!-- 14: Construction Narrative Signpost -->
    ${tile(
      14,
      `
      <rect x="29" y="34" width="6" height="28" fill="#8C5A2B" stroke="#2E170A" stroke-width="2" />
      <rect x="20" y="58" width="24" height="4.5" rx="2" fill="#5D7087" stroke="#1A222E" stroke-width="1.8" />
      <rect x="6" y="10" width="52" height="28" rx="5" fill="#FFE066" stroke="#24150A" stroke-width="2.8" />
      <rect x="10" y="14" width="44" height="20" rx="3" fill="#FFF9E0" />
      <rect x="14" y="18" width="36" height="3.8" rx="1.8" fill="#E66B22" />
      <rect x="14" y="25" width="26" height="3.8" rx="1.8" fill="#3D5670" />
      `,
    )}

    <!-- 15: Warm Construction Site Checkpoint Lamp -->
    ${tile(
      15,
      `
      <circle cx="32" cy="21" r="24" fill="url(#w3LampGlow)" />
      <rect x="29" y="30" width="6" height="32" fill="#F7B731" stroke="#24150A" stroke-width="2" />
      <rect x="18" y="56" width="28" height="6" rx="2.5" fill="#4E5D75" stroke="#18212E" stroke-width="2" />
      <!-- Caged work bulb -->
      <rect x="20" y="10" width="24" height="22" rx="6" fill="#FFF6B8" stroke="#24150A" stroke-width="2.8" />
      <ellipse cx="32" cy="21" rx="7" ry="8" fill="#FFFFFF" opacity="0.8" />
      <line x1="25" y1="10" x2="25" y2="32" stroke="#E66B22" stroke-width="2" />
      <line x1="39" y1="10" x2="39" y2="32" stroke="#E66B22" stroke-width="2" />
      <rect x="17" y="7" width="30" height="5" rx="2.5" fill="#E66B22" stroke="#24150A" stroke-width="2" />
      `,
    )}

    <!-- 16: Floor Left Corner -->
    ${tile(
      16,
      `
      ${floorTopBricks(16)}
      ${woodConcreteFloor}
      <rect x="0" y="0" width="5" height="64" fill="#3B1A0D" opacity="0.35" />
      <rect x="3" y="16" width="6" height="48" rx="2" fill="#6F8096" stroke="#1A222E" stroke-width="1.8" />
      <rect x="4.5" y="18" width="2" height="44" fill="#BDD0E6" opacity="0.7" />
      `,
    )}

    <!-- 17: Floor Right Corner -->
    ${tile(
      17,
      `
      ${floorTopBricks(17)}
      ${woodConcreteFloor}
      <rect x="59" y="0" width="5" height="64" fill="#3B1A0D" opacity="0.35" />
      <rect x="55" y="16" width="6" height="48" rx="2" fill="#6F8096" stroke="#1A222E" stroke-width="1.8" />
      <rect x="56.5" y="18" width="2" height="44" fill="#BDD0E6" opacity="0.7" />
      `,
    )}

    <!-- 18: Scaffolding & Plank 3-slice LEFT -->
    ${tile(
      18,
      `
      <rect x="8" y="18" width="6" height="44" fill="url(#w3ScaffMetal)" stroke="#1B2430" stroke-width="1.8" />
      <line x1="12" y1="54" x2="64" y2="20" stroke="#536880" stroke-width="4" />
      <line x1="12" y1="22" x2="64" y2="54" stroke="#7E96B0" stroke-width="2.4" />
      <path d="M 64 6 L 6 6 Q 2 6 2 10 L 2 17 Q 2 21 6 21 L 64 21 Z" fill="url(#w3ScaffWood)" stroke="#38200D" stroke-width="2.4" />
      <rect x="6" y="8.5" width="58" height="3" fill="#FFE6B8" opacity="0.72" />
      <circle cx="11" cy="13.5" r="2" fill="#4A2B12" />
      `,
    )}

    <!-- 19: Scaffolding & Plank 3-slice MIDDLE -->
    ${tile(
      19,
      `
      <line x1="0" y1="54" x2="64" y2="20" stroke="#536880" stroke-width="4" />
      <line x1="0" y1="20" x2="64" y2="54" stroke="#7E96B0" stroke-width="2.4" />
      <rect x="0" y="6" width="64" height="15" fill="url(#w3ScaffWood)" />
      <line x1="0" y1="6" x2="64" y2="6" stroke="#38200D" stroke-width="2.4" />
      <line x1="0" y1="21" x2="64" y2="21" stroke="#38200D" stroke-width="2.4" />
      <rect x="0" y="8.5" width="64" height="3" fill="#FFE6B8" opacity="0.72" />
      <line x1="32" y1="7" x2="32" y2="20" stroke="#7A4924" stroke-width="1.8" />
      `,
    )}

    <!-- 20: Scaffolding & Plank 3-slice RIGHT -->
    ${tile(
      20,
      `
      <rect x="50" y="18" width="6" height="44" fill="url(#w3ScaffMetal)" stroke="#1B2430" stroke-width="1.8" />
      <line x1="0" y1="54" x2="52" y2="20" stroke="#536880" stroke-width="4" />
      <line x1="0" y1="22" x2="52" y2="54" stroke="#7E96B0" stroke-width="2.4" />
      <path d="M 0 6 L 58 6 Q 62 6 62 10 L 62 17 Q 62 21 58 21 L 0 21 Z" fill="url(#w3ScaffWood)" stroke="#38200D" stroke-width="2.4" />
      <rect x="0" y="8.5" width="58" height="3" fill="#FFE6B8" opacity="0.72" />
      <circle cx="53" cy="13.5" r="2" fill="#4A2B12" />
      `,
    )}

    <!-- 21: Moving Boxes 3-slice LEFT -->
    ${tile(
      21,
      `
      <path d="M 64 7 L 8 7 Q 3 7 3 12 L 3 48 Q 3 53 8 53 L 64 53 Z" fill="url(#w3Box)" stroke="#38200D" stroke-width="2.6" />
      <rect x="26" y="7" width="12" height="46" fill="#F7E4BD" opacity="0.8" />
      <rect x="6" y="10" width="58" height="4" fill="#FFF0CF" opacity="0.52" />
      <line x1="4" y1="19" x2="64" y2="19" stroke="#6E411B" stroke-width="1.8" opacity="0.6" />
      <rect x="9" y="33" width="14" height="12" rx="2" fill="#FFF8E8" stroke="#C94126" stroke-width="1.6" />
      `,
    )}

    <!-- 22: Moving Boxes 3-slice MIDDLE -->
    ${tile(
      22,
      `
      <rect x="0" y="7" width="64" height="46" fill="url(#w3Box)" />
      <line x1="0" y1="7" x2="64" y2="7" stroke="#38200D" stroke-width="2.6" />
      <line x1="0" y1="53" x2="64" y2="53" stroke="#38200D" stroke-width="2.6" />
      <rect x="26" y="7" width="12" height="46" fill="#F7E4BD" opacity="0.8" />
      <rect x="0" y="10" width="64" height="4" fill="#FFF0CF" opacity="0.52" />
      <line x1="0" y1="19" x2="64" y2="19" stroke="#6E411B" stroke-width="1.8" opacity="0.6" />
      <line x1="2" y1="8" x2="2" y2="52" stroke="#6E411B" stroke-width="1.8" opacity="0.55" />
      `,
    )}

    <!-- 23: Moving Boxes 3-slice RIGHT -->
    ${tile(
      23,
      `
      <path d="M 0 7 L 56 7 Q 61 7 61 12 L 61 48 Q 61 53 56 53 L 0 53 Z" fill="url(#w3Box)" stroke="#38200D" stroke-width="2.6" />
      <rect x="26" y="7" width="12" height="46" fill="#F7E4BD" opacity="0.8" />
      <rect x="0" y="10" width="58" height="4" fill="#FFF0CF" opacity="0.52" />
      <line x1="0" y1="19" x2="60" y2="19" stroke="#6E411B" stroke-width="1.8" opacity="0.6" />
      <rect x="42" y="33" width="14" height="12" rx="2" fill="#48C6FF" stroke="#164A7A" stroke-width="1.6" />
      `,
    )}
  </svg>`;

  const outFile = OUT('worlds/world3_tiles.png');
  const previewFile = PREVIEW('world3-tiles-preview.png');
  await renderSvgToPng(svg, width, s, outFile, previewFile, '#28455c');
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${s}, ${cols} tiles HD 64x64)`);
}

export const WORLD_GENERATORS = {
  world1: generateWorld1Tiles,
  world2: generateWorld2Tiles,
  world3: generateWorld3Tiles,
};

export { generateWorld2Enemies, generateWorld3Enemies };

async function main() {
  const target = process.argv[2];
  if (target && WORLD_GENERATORS[target]) {
    await WORLD_GENERATORS[target]();
    if (ENEMY_SHEET_GENERATORS[target]) {
      await ENEMY_SHEET_GENERATORS[target]();
    }
    return;
  }
  for (const gen of Object.values(WORLD_GENERATORS)) {
    await gen();
  }
  for (const enemyGen of Object.values(ENEMY_SHEET_GENERATORS)) {
    await enemyGen();
  }
  await generateHdCollectibles();
  await generateEnvironmentalMechanics();
}

// Esegue solo se invocato direttamente da CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
