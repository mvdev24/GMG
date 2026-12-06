/**
 * generate-enemy-assets.mjs
 * Generatore ripetibile HD (192x192 per frame, 9 frame = 1728x192, RGBA 32-bit filtro LINEAR)
 * per il bestiario tematico dei mondi:
 *  - Frame 0: shell_turtle (Tartaruga-Guscio)
 *  - Frame 1: thrower      (Lanciatore)
 *  - Frame 2: turret       (Torretta)
 *  - Frame 3: lag_drone    (Volante)
 *  - Frame 4: shell_idle   (Guscio retratto)
 *  - Frame 5: spiky        (Spinoso)
 *  - Frame 6: charger      (Caricatore)
 *  - Frame 7: shield_guard (Scudato)
 *  - Frame 8: hopper       (Salterino)
 *
 * Tutti gli sprite guardano a DESTRA di default (`flipX = direction < 0`).
 * Richiamato sia da `scripts/generate-world-assets.mjs` sia da `scripts/process-ai-art.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = (rel) => path.join(ROOT, 'public/assets', rel);
const PREVIEW = (rel) => path.join(ROOT, 'docs/art/preview', rel);

export const ENEMY_FRAME_SIZE = 192;
export const ENEMY_FRAME_COUNT = 9;

async function renderSvgToPng(svg, width, height, outFile, previewFile, previewBg = '#2c2538') {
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
 * Restituisce l'SVG HD 192x192 per i 4 nuovi archetipi del Mondo 1 (Lockdown / Tech):
 *  5 = spiky, 6 = charger, 7 = shield_guard, 8 = hopper
 */
export function buildWorld1ExtraEnemySvg(frameIdx) {
  const s = ENEMY_FRAME_SIZE;
  const wrap = (defs, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 192 192"><defs>${defs}</defs>${body}</svg>`;

  if (frameIdx === 5) {
    // 5: Spinoso Tech (Firewall-Riccio con aculei laser magenta-cremisi)
    return wrap(
      `
      <linearGradient id="w1SpikyBody" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#4e4478" />
        <stop offset="55%" stop-color="#2c244a" />
        <stop offset="100%" stop-color="#19132e" />
      </linearGradient>
      <linearGradient id="w1Spike" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fff0f6" />
        <stop offset="30%" stop-color="#ff4d8d" />
        <stop offset="75%" stop-color="#d61556" />
        <stop offset="100%" stop-color="#6b0a2c" />
      </linearGradient>
      <linearGradient id="w1Metal" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#8b97b8" />
        <stop offset="100%" stop-color="#3c445c" />
      </linearGradient>
      `,
      `
      <!-- Shadow -->
      <ellipse cx="96" cy="184" rx="64" ry="8" fill="#0c0814" opacity="0.35" />
      <!-- Back spikes crown -->
      <polygon points="40,126 16,86 62,102" fill="url(#w1Spike)" stroke="#140c1f" stroke-width="5" stroke-linejoin="round" />
      <polygon points="56,104 42,46 84,88" fill="url(#w1Spike)" stroke="#140c1f" stroke-width="5" stroke-linejoin="round" />
      <polygon points="78,90 92,28 110,88" fill="url(#w1Spike)" stroke="#140c1f" stroke-width="5.2" stroke-linejoin="round" />
      <polygon points="104,92 134,42 132,102" fill="url(#w1Spike)" stroke="#140c1f" stroke-width="5" stroke-linejoin="round" />
      <polygon points="128,108 166,74 148,124" fill="url(#w1Spike)" stroke="#140c1f" stroke-width="5" stroke-linejoin="round" />
      <!-- Spike highlights -->
      <polygon points="88,80 92,40 97,80" fill="#ffffff" opacity="0.55" />
      <polygon points="58,92 48,58 66,86" fill="#ffffff" opacity="0.45" />
      <polygon points="116,90 128,55 125,94" fill="#ffffff" opacity="0.45" />
      <!-- Armored chassis -->
      <path d="M 32 162 C 32 98, 58 84, 98 84 C 140 84, 162 104, 162 162 Z" fill="url(#w1SpikyBody)" stroke="#120c1f" stroke-width="5.5" stroke-linejoin="round" />
      <path d="M 52 104 Q 96 92 142 108" fill="none" stroke="#8578bd" stroke-width="3.5" opacity="0.65" />
      <!-- Visor & angry LED eyes facing right -->
      <rect x="104" y="116" width="50" height="24" rx="10" fill="#100b1c" stroke="#3bf0ff" stroke-width="2.6" />
      <polygon points="112,123 128,128 112,133" fill="#ff5478" />
      <polygon points="148,122 134,128 148,134" fill="#ff5478" />
      <!-- Base rim & mechanical feet -->
      <rect x="26" y="156" width="142" height="16" rx="8" fill="url(#w1Metal)" stroke="#120c1f" stroke-width="4.5" />
      <rect x="46" y="170" width="26" height="15" rx="6" fill="#3bf0ff" stroke="#120c1f" stroke-width="4.5" />
      <rect x="118" y="170" width="26" height="15" rx="6" fill="#3bf0ff" stroke="#120c1f" stroke-width="4.5" />
      `,
    );
  }

  if (frameIdx === 6) {
    // 6: Caricatore Tech (Ariete-Buffer Cyber)
    return wrap(
      `
      <linearGradient id="w1RamBody" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#51608a" />
        <stop offset="55%" stop-color="#2c3554" />
        <stop offset="100%" stop-color="#171d33" />
      </linearGradient>
      <linearGradient id="w1RamBumper" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffe184" />
        <stop offset="55%" stop-color="#f28c28" />
        <stop offset="100%" stop-color="#b53d12" />
      </linearGradient>
      <linearGradient id="w1Horn" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#c9d6eb" />
        <stop offset="100%" stop-color="#ffffff" />
      </linearGradient>
      `,
      `
      <ellipse cx="96" cy="184" rx="70" ry="8" fill="#0c0814" opacity="0.35" />
      <!-- Exhaust thruster on back-left -->
      <rect x="14" y="108" width="26" height="24" rx="6" fill="#3a4566" stroke="#111424" stroke-width="4.5" />
      <polygon points="14,113 4,120 14,127" fill="#ff7340" />
      <!-- Back & front armored legs -->
      <rect x="44" y="148" width="28" height="36" rx="8" fill="#232a42" stroke="#111424" stroke-width="5" />
      <rect x="112" y="148" width="30" height="36" rx="8" fill="#2d3654" stroke="#111424" stroke-width="5" />
      <rect x="42" y="172" width="32" height="14" rx="5" fill="#f28c28" stroke="#111424" stroke-width="4" />
      <rect x="110" y="172" width="34" height="14" rx="5" fill="#f28c28" stroke="#111424" stroke-width="4" />
      <!-- Heavy bullish torso -->
      <path d="M 30 152 C 26 98, 56 76, 108 78 C 142 80, 160 100, 160 146 L 152 158 L 36 158 Z" fill="url(#w1RamBody)" stroke="#111424" stroke-width="5.5" stroke-linejoin="round" />
      <!-- Shoulder armor stripe -->
      <path d="M 48 92 Q 96 82 136 96" fill="none" stroke="#89a1d4" stroke-width="4.5" opacity="0.65" />
      <!-- Reinforced ramming nose plate -->
      <path d="M 134 86 L 166 96 C 174 114, 174 134, 164 152 L 132 154 Z" fill="url(#w1RamBumper)" stroke="#111424" stroke-width="5" stroke-linejoin="round" />
      <!-- Fierce curved cyber horn -->
      <path d="M 122 92 C 142 64, 172 64, 182 88 C 166 86, 152 94, 144 108 Z" fill="url(#w1Horn)" stroke="#111424" stroke-width="4.8" stroke-linejoin="round" />
      <!-- Glowing red-orange visor eye -->
      <polygon points="118,112 152,118 148,132 116,128" fill="#140c1c" stroke="#111424" stroke-width="3" />
      <polygon points="122,116 146,120 144,128 122,125" fill="#ff3b5c" />
      <circle cx="140" cy="123" r="3" fill="#fff2a6" />
      <!-- Vent dots -->
      <circle cx="62" cy="122" r="5" fill="#3bf0ff" stroke="#111424" stroke-width="2.5" />
      <circle cx="80" cy="122" r="5" fill="#3bf0ff" stroke="#111424" stroke-width="2.5" />
      `,
    );
  }

  if (frameIdx === 7) {
    // 7: Guardia Firewall Scudata (Shield Guard Tech)
    return wrap(
      `
      <linearGradient id="w1GuardArmor" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#5d6896" />
        <stop offset="55%" stop-color="#323959" />
        <stop offset="100%" stop-color="#1b2038" />
      </linearGradient>
      <linearGradient id="w1EnergyShield" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d4ffff" stop-opacity="0.95" />
        <stop offset="45%" stop-color="#3ce8ff" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#1479c9" stop-opacity="0.92" />
      </linearGradient>
      `,
      `
      <ellipse cx="96" cy="185" rx="58" ry="7" fill="#0c0814" opacity="0.35" />
      <!-- Boots -->
      <rect x="52" y="156" width="26" height="29" rx="7" fill="#232840" stroke="#101321" stroke-width="4.5" />
      <rect x="92" y="156" width="26" height="29" rx="7" fill="#2c3352" stroke="#101321" stroke-width="4.5" />
      <!-- Exposed back core (weak point cue on left!) -->
      <rect x="38" y="96" width="20" height="44" rx="7" fill="#ff9e3d" stroke="#101321" stroke-width="4.5" />
      <rect x="43" y="106" width="10" height="24" rx="4" fill="#ffe680" />
      <!-- Sentinel torso -->
      <rect x="48" y="88" width="70" height="74" rx="18" fill="url(#w1GuardArmor)" stroke="#101321" stroke-width="5.2" />
      <!-- Helmet head -->
      <path d="M 52 88 C 50 48, 72 38, 92 38 C 114 38, 126 52, 124 88 Z" fill="url(#w1GuardArmor)" stroke="#101321" stroke-width="5.2" />
      <!-- Helmet antenna crest -->
      <polygon points="82,38 92,16 102,38" fill="#ff5488" stroke="#101321" stroke-width="4" stroke-linejoin="round" />
      <!-- Glowing visor -->
      <rect x="86" y="58" width="38" height="16" rx="7" fill="#0f1526" stroke="#101321" stroke-width="3" />
      <rect x="92" y="62" width="28" height="8" rx="4" fill="#49f2ff" />
      <!-- Front Holographic Firewall Shield (right side = front!) -->
      <path d="M 122 60 L 166 68 L 170 124 C 169 152, 152 170, 134 178 L 118 164 Z" fill="url(#w1EnergyShield)" stroke="#0e2a4d" stroke-width="5.5" stroke-linejoin="round" />
      <path d="M 130 72 L 158 78 L 161 122 C 160 143, 148 156, 136 164 L 127 154 Z" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.82" />
      <!-- Shield hexagon emblem -->
      <polygon points="145,98 156,108 156,124 145,134 134,124 134,108" fill="#ffffff" opacity="0.5" stroke="#0e2a4d" stroke-width="2.5" />
      `,
    );
  }

  // 8: Salterino Tech (Ping-Hopper Molla Neon)
  return wrap(
    `
    <linearGradient id="w1HopBody" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6b5ce7" />
      <stop offset="55%" stop-color="#4532ad" />
      <stop offset="100%" stop-color="#25186b" />
    </linearGradient>
    <linearGradient id="w1SpringMetal" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ff66b5" />
      <stop offset="50%" stop-color="#ffd6ec" />
      <stop offset="100%" stop-color="#d6247f" />
    </linearGradient>
    `,
    `
    <ellipse cx="96" cy="185" rx="52" ry="7" fill="#0c0814" opacity="0.35" />
    <!-- Coiled bouncy spring leg -->
    <path d="M 74 128 L 118 140 L 72 152 L 120 164 L 78 175" fill="none" stroke="#140c24" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 74 128 L 118 140 L 72 152 L 120 164 L 78 175" fill="none" stroke="url(#w1SpringMetal)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
    <!-- Cushioned jump footpad -->
    <rect x="60" y="171" width="72" height="15" rx="7.5" fill="#49e2ff" stroke="#140c24" stroke-width="4.5" />
    <!-- Antenna ears -->
    <line x1="74" y1="54" x2="62" y2="26" stroke="#140c24" stroke-width="7" stroke-linecap="round" />
    <line x1="74" y1="54" x2="62" y2="26" stroke="#49e2ff" stroke-width="3.2" stroke-linecap="round" />
    <circle cx="60" cy="24" r="9" fill="#ffe066" stroke="#140c24" stroke-width="4" />
    <line x1="118" y1="54" x2="132" y2="26" stroke="#140c24" stroke-width="7" stroke-linecap="round" />
    <line x1="118" y1="54" x2="132" y2="26" stroke="#49e2ff" stroke-width="3.2" stroke-linecap="round" />
    <circle cx="134" cy="24" r="9" fill="#ffe066" stroke="#140c24" stroke-width="4" />
    <!-- Round glossy tech pod head/body -->
    <ellipse cx="96" cy="92" rx="54" ry="44" fill="url(#w1HopBody)" stroke="#140c24" stroke-width="5.5" />
    <!-- Top bounce cushion stripe (visual invite to stomp!) -->
    <path d="M 56 66 Q 96 44 136 66" fill="none" stroke="#6ef7ff" stroke-width="7" stroke-linecap="round" />
    <!-- Expressive bright eyes facing right -->
    <rect x="86" y="76" width="54" height="32" rx="14" fill="#120c26" stroke="#49e2ff" stroke-width="3" />
    <circle cx="104" cy="92" r="8.5" fill="#ffe45e" />
    <circle cx="127" cy="92" r="8.5" fill="#ffe45e" />
    <circle cx="107" cy="90" r="3" fill="#120c26" />
    <circle cx="130" cy="90" r="3" fill="#120c26" />
    `,
  );
}

/**
 * Mondo 2: "The First Escape" (Toscana al tramonto)
 * Genera `public/assets/enemies/world2_enemies.png` (1728x192, 9 frame HD 192x192, filtro LINEAR):
 *  0: Tartaruga di Terracotta
 *  1: Lanciatore del Borgo
 *  2: Torretta di Pietra del Borgo
 *  3: Corvo / Vespone Dorato delle Colline
 *  4: Guscio di Terracotta retratto
 *  5: Riccio Spinoso delle Colline
 *  6: Cinghiale Caricatore Toscano
 *  7: Guardia di Pietra Scudata
 *  8: Grillo-Rana Salterina delle Colline
 */
export async function generateWorld2Enemies() {
  const s = ENEMY_FRAME_SIZE;
  const width = s * ENEMY_FRAME_COUNT;
  const frame = (idx, content) => `<g transform="translate(${idx * s},0)">${content}</g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${s}" viewBox="0 0 ${width} ${s}">
    <defs>
      <linearGradient id="tuscTerracotta" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ef8a52" />
        <stop offset="52%" stop-color="#c9562b" />
        <stop offset="100%" stop-color="#873014" />
      </linearGradient>
      <linearGradient id="tuscOlive" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#9cc468" />
        <stop offset="55%" stop-color="#698f3f" />
        <stop offset="100%" stop-color="#3e5c22" />
      </linearGradient>
      <linearGradient id="tuscStone" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ede2cb" />
        <stop offset="55%" stop-color="#bfb094" />
        <stop offset="100%" stop-color="#80725b" />
      </linearGradient>
      <linearGradient id="tuscBronze" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f7cf72" />
        <stop offset="55%" stop-color="#bf8330" />
        <stop offset="100%" stop-color="#6e4414" />
      </linearGradient>
      <linearGradient id="tuscBoar" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#9e623d" />
        <stop offset="55%" stop-color="#6e3e22" />
        <stop offset="100%" stop-color="#402111" />
      </linearGradient>
      <linearGradient id="tuscQuill" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fff4d6" />
        <stop offset="40%" stop-color="#d49557" />
        <stop offset="100%" stop-color="#5c3018" />
      </linearGradient>
      <linearGradient id="tuscCrow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#5c426e" />
        <stop offset="55%" stop-color="#2e2040" />
        <stop offset="100%" stop-color="#171024" />
      </linearGradient>
      <linearGradient id="tuscWing" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fff0b8" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#f09c3c" stop-opacity="0.72" />
      </linearGradient>
    </defs>

    <!-- 0: Tartaruga di Terracotta -->
    ${frame(
      0,
      `
      <ellipse cx="96" cy="184" rx="64" ry="8" fill="#1e120a" opacity="0.32" />
      <!-- Feet -->
      <rect x="44" y="156" width="28" height="29" rx="10" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="5" />
      <rect x="102" y="156" width="28" height="29" rx="10" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="5" />
      <!-- Tail -->
      <polygon points="34,154 14,162 34,168" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Head & neck facing right -->
      <path d="M 122 132 C 138 118, 152 104, 166 108 C 180 112, 182 136, 170 148 C 158 158, 134 156, 122 148 Z" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="5" stroke-linejoin="round" />
      <!-- Expressive eye & brow -->
      <circle cx="158" cy="122" r="9.5" fill="#fffdf2" stroke="#24130b" stroke-width="3.2" />
      <circle cx="161" cy="122" r="4.5" fill="#1f130c" />
      <line x1="146" y1="112" x2="168" y2="116" stroke="#24130b" stroke-width="4" stroke-linecap="round" />
      <!-- Terracotta patterned shell -->
      <path d="M 28 158 C 28 84, 58 64, 92 64 C 126 64, 146 90, 144 158 Z" fill="url(#tuscTerracotta)" stroke="#24130b" stroke-width="5.5" stroke-linejoin="round" />
      <!-- Tuscan ceramic tile arches -->
      <path d="M 48 148 Q 62 104 82 148 M 82 148 Q 100 100 118 148" fill="none" stroke="#f7cf72" stroke-width="4" stroke-linecap="round" />
      <path d="M 60 88 Q 92 74 122 92" fill="none" stroke="#ffcca3" stroke-width="4" stroke-linecap="round" opacity="0.65" />
      <circle cx="92" cy="96" r="7" fill="#f7cf72" stroke="#5c210e" stroke-width="2.5" />
      <!-- Travertine shell rim -->
      <rect x="24" y="148" width="124" height="17" rx="8.5" fill="url(#tuscStone)" stroke="#24130b" stroke-width="4.5" />
      `,
    )}

    <!-- 1: Lanciatore del Borgo -->
    ${frame(
      1,
      `
      <ellipse cx="96" cy="184" rx="50" ry="8" fill="#1e120a" opacity="0.32" />
      <!-- Boots -->
      <rect x="64" y="156" width="24" height="29" rx="7" fill="#59341d" stroke="#24130b" stroke-width="4.8" />
      <rect x="104" y="156" width="24" height="29" rx="7" fill="#59341d" stroke="#24130b" stroke-width="4.8" />
      <!-- Tunic body -->
      <path d="M 56 160 L 62 94 L 130 94 L 136 160 Z" fill="url(#tuscTerracotta)" stroke="#24130b" stroke-width="5.2" stroke-linejoin="round" />
      <!-- Belt & pouch -->
      <rect x="57" y="128" width="78" height="12" rx="4" fill="#4f2c17" stroke="#24130b" stroke-width="3.5" />
      <rect x="92" y="126" width="16" height="16" rx="3" fill="url(#tuscBronze)" stroke="#24130b" stroke-width="3" />
      <!-- Hooded head facing right -->
      <path d="M 54 96 C 50 56, 70 40, 98 42 C 122 44, 134 62, 130 96 Z" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="5.2" stroke-linejoin="round" />
      <path d="M 56 64 L 36 52 L 62 46 Z" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Face under hood -->
      <path d="M 92 60 C 112 60, 126 68, 126 84 C 126 92, 114 96, 92 94 Z" fill="#2e1a12" />
      <circle cx="106" cy="76" r="5.5" fill="#ffd866" />
      <circle cx="120" cy="76" r="5.5" fill="#ffd866" />
      <!-- Raised throwing arm holding Tuscan terracotta/chestnut bomb -->
      <path d="M 118 106 L 146 74" stroke="#24130b" stroke-width="15" stroke-linecap="round" />
      <path d="M 118 106 L 146 74" stroke="#e07a47" stroke-width="7.5" stroke-linecap="round" />
      <circle cx="152" cy="56" r="19" fill="url(#tuscBronze)" stroke="#24130b" stroke-width="4.8" />
      <circle cx="146" cy="50" r="5" fill="#fff5cc" opacity="0.7" />
      <path d="M 152 37 Q 160 26 168 30" fill="none" stroke="#ffae36" stroke-width="4" stroke-linecap="round" />
      `,
    )}

    <!-- 2: Torretta di Pietra del Borgo -->
    ${frame(
      2,
      `
      <ellipse cx="96" cy="184" rx="64" ry="8" fill="#1e120a" opacity="0.32" />
      <!-- Travertine masonry base -->
      <rect x="34" y="128" width="124" height="56" rx="10" fill="url(#tuscStone)" stroke="#24130b" stroke-width="5.2" />
      <line x1="36" y1="156" x2="156" y2="156" stroke="#6e604b" stroke-width="3.5" />
      <line x1="76" y1="128" x2="76" y2="156" stroke="#6e604b" stroke-width="3.5" />
      <line x1="118" y1="156" x2="118" y2="184" stroke="#6e604b" stroke-width="3.5" />
      <!-- Olive ivy leaf accent -->
      <path d="M 42 132 Q 56 116 68 134 Q 54 146 42 132 Z" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="3.2" />
      <!-- Bronze cannon housing -->
      <path d="M 46 132 C 44 84, 68 72, 102 74 C 126 75, 138 92, 136 132 Z" fill="url(#tuscBronze)" stroke="#24130b" stroke-width="5.2" />
      <!-- Cannon barrel pointing right -->
      <rect x="116" y="88" width="56" height="36" rx="8" fill="url(#tuscBronze)" stroke="#24130b" stroke-width="5.2" />
      <rect x="158" y="84" width="18" height="44" rx="6" fill="#5e3a16" stroke="#24130b" stroke-width="4.5" />
      <!-- Glowing amber muzzle core -->
      <ellipse cx="168" cy="106" rx="5.5" ry="12" fill="#ffe066" />
      <!-- Top finial cap -->
      <circle cx="92" cy="68" r="14" fill="url(#tuscTerracotta)" stroke="#24130b" stroke-width="4.5" />
      <circle cx="92" cy="106" r="8" fill="#ffe066" stroke="#24130b" stroke-width="3.5" />
      `,
    )}

    <!-- 3: Corvo / Vespone Dorato delle Colline (centrato per volo) -->
    ${frame(
      3,
      `
      <!-- Translucent sunlit upper wings -->
      <path d="M 88 86 C 58 32, 22 34, 34 74 C 44 96, 72 98, 92 94 Z" fill="url(#tuscWing)" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <path d="M 102 82 C 118 28, 152 30, 146 68 C 142 90, 118 94, 102 92 Z" fill="url(#tuscWing)" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Striped golden-obsidian hornet/crow body -->
      <ellipse cx="92" cy="108" rx="48" ry="28" fill="url(#tuscCrow)" stroke="#170d1c" stroke-width="5.2" />
      <!-- Golden Tuscan stripes -->
      <path d="M 64 86 Q 74 108 64 130" fill="none" stroke="#f7cf72" stroke-width="7" />
      <path d="M 84 82 Q 94 108 84 134" fill="none" stroke="#f7cf72" stroke-width="7" />
      <!-- Stinger / tail feathers on left -->
      <polygon points="46,104 20,114 48,122" fill="#f7cf72" stroke="#170d1c" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Head & curved beak facing right -->
      <circle cx="136" cy="96" r="24" fill="url(#tuscCrow)" stroke="#170d1c" stroke-width="5" />
      <polygon points="154,90 182,102 152,110" fill="url(#tuscBronze)" stroke="#170d1c" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Fierce amber eye -->
      <circle cx="142" cy="92" r="8" fill="#ffe066" stroke="#170d1c" stroke-width="3" />
      <circle cx="144" cy="92" r="3.5" fill="#170d1c" />
      <line x1="130" y1="82" x2="152" y2="86" stroke="#170d1c" stroke-width="4" stroke-linecap="round" />
      `,
    )}

    <!-- 4: Guscio di Terracotta retratto -->
    ${frame(
      4,
      `
      <ellipse cx="96" cy="174" rx="68" ry="13" fill="#3a2114" stroke="#24130b" stroke-width="5" />
      <path d="M 28 164 C 28 94, 56 74, 96 74 C 136 74, 164 94, 164 164 Z" fill="url(#tuscTerracotta)" stroke="#24130b" stroke-width="5.8" stroke-linejoin="round" />
      <!-- Tuscan ceramic geometric pattern -->
      <path d="M 50 156 Q 72 96 96 156 Q 120 96 142 156" fill="none" stroke="#f7cf72" stroke-width="4.5" stroke-linecap="round" />
      <polygon points="96,88 108,104 96,120 84,104" fill="#f7cf72" stroke="#6e2912" stroke-width="3" />
      <ellipse cx="70" cy="100" rx="16" ry="7" fill="#ffd1ad" opacity="0.52" transform="rotate(-14 70 100)" />
      <rect x="22" y="156" width="148" height="20" rx="10" fill="url(#tuscStone)" stroke="#24130b" stroke-width="5" />
      <rect x="74" y="162" width="44" height="8" rx="4" fill="#ffe066" stroke="#24130b" stroke-width="2" />
      `,
    )}

    <!-- 5: Riccio Spinoso delle Colline -->
    ${frame(
      5,
      `
      <ellipse cx="96" cy="184" rx="64" ry="8" fill="#1e120a" opacity="0.32" />
      <!-- Dense fan of sharp quills along top & back -->
      <polygon points="36,144 10,104 58,118" fill="url(#tuscQuill)" stroke="#24130b" stroke-width="4.8" stroke-linejoin="round" />
      <polygon points="48,116 28,60 76,94" fill="url(#tuscQuill)" stroke="#24130b" stroke-width="4.8" stroke-linejoin="round" />
      <polygon points="68,96 68,34 100,88" fill="url(#tuscQuill)" stroke="#24130b" stroke-width="5" stroke-linejoin="round" />
      <polygon points="92,88 112,32 122,94" fill="url(#tuscQuill)" stroke="#24130b" stroke-width="5" stroke-linejoin="round" />
      <polygon points="114,98 150,54 140,114" fill="url(#tuscQuill)" stroke="#24130b" stroke-width="4.8" stroke-linejoin="round" />
      <!-- Quill tips bright warning -->
      <polygon points="73,66 68,40 82,64" fill="#fff8e0" opacity="0.7" />
      <polygon points="105,64 111,39 114,66" fill="#fff8e0" opacity="0.7" />
      <!-- Plump hedgehog body & face -->
      <path d="M 34 166 C 32 108, 62 90, 108 92 C 142 94, 166 118, 174 144 C 166 164, 140 168, 34 166 Z" fill="url(#tuscBoar)" stroke="#24130b" stroke-width="5.2" stroke-linejoin="round" />
      <!-- Cream cheek & nose facing right -->
      <path d="M 118 110 C 144 108, 166 122, 174 144 C 162 162, 136 164, 114 158 Z" fill="#e6cfa8" stroke="#24130b" stroke-width="4" />
      <circle cx="174" cy="142" r="8" fill="#24130b" />
      <circle cx="142" cy="132" r="8.5" fill="#fffdf2" stroke="#24130b" stroke-width="3" />
      <circle cx="145" cy="132" r="4" fill="#24130b" />
      <line x1="130" y1="120" x2="152" y2="124" stroke="#24130b" stroke-width="4" stroke-linecap="round" />
      <!-- Stubby feet -->
      <rect x="54" y="164" width="24" height="20" rx="8" fill="#4f2c17" stroke="#24130b" stroke-width="4.5" />
      <rect x="112" y="164" width="24" height="20" rx="8" fill="#4f2c17" stroke="#24130b" stroke-width="4.5" />
      `,
    )}

    <!-- 6: Cinghiale Caricatore Toscano -->
    ${frame(
      6,
      `
      <ellipse cx="96" cy="184" rx="70" ry="8" fill="#1e120a" opacity="0.32" />
      <!-- Curly tail -->
      <path d="M 28 122 C 14 114, 14 98, 26 98" fill="none" stroke="#24130b" stroke-width="5.5" stroke-linecap="round" />
      <!-- Hooves & muscular legs -->
      <rect x="42" y="148" width="26" height="36" rx="8" fill="#522c17" stroke="#24130b" stroke-width="4.8" />
      <rect x="114" y="148" width="28" height="36" rx="8" fill="#5e341c" stroke="#24130b" stroke-width="4.8" />
      <rect x="40" y="172" width="30" height="13" rx="4" fill="#24130b" />
      <rect x="112" y="172" width="32" height="13" rx="4" fill="#24130b" />
      <!-- Bristled spine ridge -->
      <path d="M 42 90 L 58 68 L 76 82 L 96 62 L 116 80 L 136 68 L 146 92 Z" fill="#3a1e10" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Muscular wild boar body -->
      <path d="M 28 152 C 24 102, 56 80, 108 82 C 146 84, 166 106, 166 142 C 166 156, 152 162, 134 162 L 42 160 Z" fill="url(#tuscBoar)" stroke="#24130b" stroke-width="5.5" stroke-linejoin="round" />
      <!-- Ear -->
      <polygon points="118,86 128,62 142,84" fill="#824d2c" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Snout facing right -->
      <ellipse cx="166" cy="134" rx="14" ry="18" fill="#c77e5b" stroke="#24130b" stroke-width="4.5" />
      <circle cx="164" cy="130" r="3" fill="#24130b" />
      <circle cx="171" cy="136" r="3" fill="#24130b" />
      <!-- Prominent curved ivory tusk -->
      <path d="M 146 146 C 164 148, 178 134, 184 110 C 170 122, 160 132, 146 134 Z" fill="#fff8e0" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <!-- Fierce glowing amber eye -->
      <circle cx="140" cy="112" r="8.5" fill="#ffe066" stroke="#24130b" stroke-width="3.2" />
      <circle cx="143" cy="112" r="4" fill="#24130b" />
      <line x1="126" y1="100" x2="152" y2="108" stroke="#24130b" stroke-width="4.8" stroke-linecap="round" />
      `,
    )}

    <!-- 7: Guardia di Pietra Scudata -->
    ${frame(
      7,
      `
      <ellipse cx="96" cy="185" rx="58" ry="7" fill="#1e120a" opacity="0.32" />
      <!-- Stone boots -->
      <rect x="52" y="156" width="26" height="29" rx="6" fill="#80725b" stroke="#24130b" stroke-width="4.5" />
      <rect x="92" y="156" width="26" height="29" rx="6" fill="#998a70" stroke="#24130b" stroke-width="4.5" />
      <!-- Exposed glowing gold-amber back clasp (weak back cue on left!) -->
      <rect x="38" y="96" width="20" height="44" rx="7" fill="url(#tuscBronze)" stroke="#24130b" stroke-width="4.5" />
      <circle cx="48" cy="118" r="5" fill="#fff2b2" />
      <!-- Carved stone armor torso -->
      <rect x="48" y="88" width="70" height="74" rx="14" fill="url(#tuscStone)" stroke="#24130b" stroke-width="5.2" />
      <line x1="50" y1="126" x2="116" y2="126" stroke="#6e604b" stroke-width="3.5" />
      <!-- Helmet + terracotta plume -->
      <path d="M 66 42 C 56 18, 92 14, 110 38 Z" fill="url(#tuscTerracotta)" stroke="#24130b" stroke-width="4.5" stroke-linejoin="round" />
      <path d="M 52 88 C 52 48, 72 38, 92 38 C 114 38, 124 52, 122 88 Z" fill="url(#tuscStone)" stroke="#24130b" stroke-width="5.2" />
      <!-- Visor slit -->
      <rect x="86" y="58" width="36" height="14" rx="5" fill="#24130b" />
      <circle cx="102" cy="65" r="4.5" fill="#ffe066" />
      <circle cx="115" cy="65" r="4.5" fill="#ffe066" />
      <!-- Heavy Tuscan Stone & Bronze Tower Shield on front (right side!) -->
      <path d="M 122 58 L 168 66 L 172 124 C 170 152, 152 170, 134 178 L 118 164 Z" fill="url(#tuscStone)" stroke="#24130b" stroke-width="5.5" stroke-linejoin="round" />
      <path d="M 128 68 L 160 74 L 163 122 C 161 144, 148 158, 135 166 L 126 156 Z" fill="none" stroke="url(#tuscBronze)" stroke-width="5" />
      <!-- Sun crest on shield -->
      <circle cx="146" cy="114" r="13" fill="url(#tuscBronze)" stroke="#24130b" stroke-width="3" />
      <circle cx="146" cy="114" r="5" fill="#fff4b8" />
      `,
    )}

    <!-- 8: Grillo-Rana Salterina delle Colline -->
    ${frame(
      8,
      `
      <ellipse cx="96" cy="185" rx="58" ry="7" fill="#1e120a" opacity="0.32" />
      <!-- Big coiled springy hind leg -->
      <path d="M 78 136 L 44 108 L 58 176 L 96 178" fill="none" stroke="#24130b" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 78 136 L 44 108 L 58 176 L 96 178" fill="none" stroke="url(#tuscOlive)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Front foot -->
      <path d="M 122 146 L 136 178 L 154 178" fill="none" stroke="#24130b" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 122 146 L 136 178 L 154 178" fill="none" stroke="#9cc468" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Jaunty feelers / antennae -->
      <path d="M 124 68 Q 140 34 162 34" fill="none" stroke="#24130b" stroke-width="6.5" stroke-linecap="round" />
      <path d="M 124 68 Q 140 34 162 34" fill="none" stroke="#f7cf72" stroke-width="2.8" stroke-linecap="round" />
      <path d="M 110 66 Q 116 32 134 24" fill="none" stroke="#24130b" stroke-width="6.5" stroke-linecap="round" />
      <path d="M 110 66 Q 116 32 134 24" fill="none" stroke="#f7cf72" stroke-width="2.8" stroke-linecap="round" />
      <!-- Leaf-green plump hopper body -->
      <ellipse cx="102" cy="112" rx="48" ry="38" fill="url(#tuscOlive)" stroke="#24130b" stroke-width="5.2" />
      <!-- Warm terracotta-gold belly -->
      <path d="M 74 134 Q 108 152 142 128 Q 120 144 74 134 Z" fill="#f7cf72" />
      <!-- Top leaf-saddle highlight (invite to stomp!) -->
      <path d="M 68 88 Q 102 68 134 86" fill="none" stroke="#d9f29b" stroke-width="6" stroke-linecap="round" />
      <!-- Big expressive golden eyes facing right -->
      <circle cx="122" cy="96" r="14" fill="#fffdf2" stroke="#24130b" stroke-width="4" />
      <circle cx="144" cy="98" r="12" fill="#fffdf2" stroke="#24130b" stroke-width="4" />
      <circle cx="126" cy="96" r="6" fill="#24130b" />
      <circle cx="147" cy="98" r="5" fill="#24130b" />
      <circle cx="124" cy="93" r="2.5" fill="#ffffff" />
      <!-- Cheeky grin -->
      <path d="M 122 118 Q 138 124 148 116" fill="none" stroke="#24130b" stroke-width="3.5" stroke-linecap="round" />
      `,
    )}
  </svg>`;

  const outFile = OUT('enemies/world2_enemies.png');
  const previewFile = PREVIEW('world2-enemies-preview.png');
  await renderSvgToPng(svg, width, s, outFile, previewFile, '#3b2438');
  console.log(
    `Generated ${path.relative(ROOT, outFile)} (${width}x${s}, ${ENEMY_FRAME_COUNT} frames HD 192x192)`,
  );
}

export const ENEMY_SHEET_GENERATORS = {
  world2: generateWorld2Enemies,
};
