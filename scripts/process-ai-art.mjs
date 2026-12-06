/**
 * process-ai-art.mjs
 * Converte le sheet AI (JPG su verde chroma, in docs/art/) in spritesheet HD RGBA nitidi:
 *  chroma key + despill morbido -> separazione pose -> scala uniforme -> allineamento piedi
 *  -> PNG RGBA 32-bit ad alta definizione (192x192 per frame) in public/assets/.
 *
 * Uso: npm run process:art
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  buildWorld1ExtraEnemySvg,
  ENEMY_FRAME_COUNT,
  generateWorld2Enemies,
  generateWorld3Enemies,
} from './generate-enemy-assets.mjs';
import {
  generateEnvironmentalMechanics,
  generateHdCollectibles,
  generateWorld1Tiles,
  generateWorld2Tiles,
  generateWorld3Tiles,
} from './generate-world-assets.mjs';

const ROOT = process.cwd();
const SRC = (f) => path.join(ROOT, 'docs/art', f);
const OUT = (f) => path.join(ROOT, 'public/assets', f);
const PREVIEW = (f) => path.join(ROOT, 'docs/art/preview', f);

const FRAME = 192; // HD 192x192 per frame personaggi (nitido su Mac Retina / 1920x1080)
const PORTRAIT = 192; // HD 192x192 per ritratti dialoghi & HUD

// --- Chroma key con despill morbido sui bordi -----------------------------------------------
function keyOut(data, w, h) {
  const isBg = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const greenness = g - Math.max(r, b);
    if (g > 135 && greenness > 75) isBg[i] = 1;
  }

  // Rimuove la frangia verdastra adiacente allo sfondo (compressione JPEG)
  for (let pass = 0; pass < 2; pass++) {
    const fringe = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (isBg[i]) continue;
        const r = data[i * 4];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];
        const greenness = g - Math.max(r, b);
        if (greenness > 26 && g > 95) {
          if (isBg[i - 1] || isBg[i + 1] || isBg[i - w] || isBg[i + w]) fringe.push(i);
        }
      }
    }
    for (const i of fringe) isBg[i] = 1;
  }

  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    } else {
      mask[i] = 1;
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      // Despill gentile per rimuovere aloni verdi residui senza alterare la giacca oliva
      const cap = Math.max(r, b) + 22;
      if (g > cap && g - Math.max(r, b) > 35) {
        data[i * 4 + 1] = cap;
      }
      data[i * 4 + 3] = 255;
    }
  }
  return mask;
}

// --- Componenti connesse (scarta puntini di rumore) -----------------------------------------
function cleanSpecks(mask, w, h, x0, y0, x1, y1, minArea) {
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const start = y * w + x;
      if (!mask[start] || seen[start]) continue;
      const comp = [];
      stack.push(start);
      seen[start] = 1;
      while (stack.length) {
        const i = stack.pop();
        comp.push(i);
        const cx = i % w;
        const cy = (i / w) | 0;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < x0 || nx >= x1 || ny < y0 || ny >= y1) continue;
          const ni = ny * w + nx;
          if (mask[ni] && !seen[ni]) {
            seen[ni] = 1;
            stack.push(ni);
          }
        }
      }
      if (comp.length < minArea) for (const i of comp) mask[i] = 0;
    }
  }
}

function bboxOf(mask, w, x0, y0, x1, y1) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (mask[y * w + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

async function loadKeyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const buf = Buffer.from(data);
  const mask = keyOut(buf, info.width, info.height);
  return { buf, mask, w: info.width, h: info.height };
}

function extractCells(img, cols, rows, minArea) {
  const { buf, mask, w, h } = img;
  const cells = [];
  const cw = w / cols;
  const ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * cw);
      const y0 = Math.floor(r * ch);
      const x1 = Math.floor((c + 1) * cw);
      const y1 = Math.floor((r + 1) * ch);
      cleanSpecks(mask, w, h, x0, y0, x1, y1, minArea);
      const bb = bboxOf(mask, w, x0, y0, x1, y1);
      if (!bb) {
        cells.push(null);
        continue;
      }
      const crop = Buffer.alloc(bb.w * bb.h * 4);
      let sumX = 0;
      let count = 0;
      for (let y = 0; y < bb.h; y++) {
        for (let x = 0; x < bb.w; x++) {
          const si = (bb.y + y) * w + (bb.x + x);
          const di = y * bb.w + x;
          if (mask[si]) {
            crop[di * 4] = buf[si * 4];
            crop[di * 4 + 1] = buf[si * 4 + 1];
            crop[di * 4 + 2] = buf[si * 4 + 2];
            crop[di * 4 + 3] = 255;
            sumX += x;
            count++;
          }
        }
      }
      cells.push({ crop, w: bb.w, h: bb.h, cx: sumX / count });
    }
  }
  return cells;
}

async function scaleSprite(cell, scale) {
  const nw = Math.max(1, Math.round(cell.w * scale));
  const nh = Math.max(1, Math.round(cell.h * scale));
  const raw = await sharp(cell.crop, { raw: { width: cell.w, height: cell.h, channels: 4 } })
    .resize({ width: nw, height: nh, kernel: 'lanczos3' })
    .raw()
    .toBuffer();

  // Mantiene alpha morbida sui bordi eliminando solo trasparenze quasi nulle
  for (let i = 0; i < nw * nh; i++) {
    const a = raw[i * 4 + 3];
    if (a < 24) {
      raw[i * 4 + 3] = 0;
    } else if (a > 235) {
      raw[i * 4 + 3] = 255;
    }
  }
  return { buf: raw, w: nw, h: nh, cx: cell.cx * scale };
}

function blit(sheet, sheetW, sprite, fx, fy, frameW, frameH, anchor) {
  let ox = Math.round(frameW / 2 - sprite.cx);
  ox = Math.max(0, Math.min(frameW - sprite.w, ox));
  const oy = frameH - sprite.h - (anchor === 'feet' ? 3 : 0);
  for (let y = 0; y < sprite.h; y++) {
    for (let x = 0; x < sprite.w; x++) {
      const si = (y * sprite.w + x) * 4;
      const a = sprite.buf[si + 3];
      if (!a) continue;
      const dx = fx + ox + x;
      const dy = fy + Math.max(0, oy) + y;
      const di = (dy * sheetW + dx) * 4;
      sheet[di] = sprite.buf[si];
      sheet[di + 1] = sprite.buf[si + 1];
      sheet[di + 2] = sprite.buf[si + 2];
      sheet[di + 3] = a;
    }
  }
}

async function writeSheet(buf, w, h, outFile, previewFile) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.mkdirSync(path.dirname(previewFile), { recursive: true });
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(outFile);
  await sharp(outFile)
    .flatten({ background: '#4a4a5c' })
    .png()
    .toFile(previewFile);
  console.log(`Generated ${path.relative(ROOT, outFile)} (${w}x${h})`);
}

async function main() {
  // `node scripts/process-ai-art.mjs --only=interactive` rigenera solo i blocchi `?` + power-up HD (64x64)
  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
  if (onlyArg === 'interactive') {
    await generateHdInteractiveAssets();
    return;
  }

  // --- Personaggi: 12 pose (4x3) + frame 12 accucciato -> 13 frame 192x192 ---
  const chars = [
    { name: 'matteo', file: 'matteo-sheet-v2.jpg', crouchFile: 'matteo-crouch.jpg', crouchTargetH: 124 },
    { name: 'gloria', file: 'gloria-sheet-v2.jpg', crouchFile: 'gloria-crouch.jpg', crouchTargetH: 130 },
  ];
  const loaded = [];
  for (const c of chars) {
    const img = await loadKeyed(SRC(c.file));
    const cells = extractCells(img, 4, 3, Math.max(40, Math.round((img.w * img.h) / 40000)));
    const crouchImg = await loadKeyed(SRC(c.crouchFile));
    const [crouchCell] = extractCells(
      crouchImg,
      1,
      1,
      Math.max(80, Math.round((crouchImg.w * crouchImg.h) / 30000)),
    );
    loaded.push({ ...c, cells, crouchCell });
  }

  const limit = FRAME - 8;
  let scale = Infinity;
  for (const c of loaded) {
    for (const cell of c.cells) {
      if (!cell) continue;
      scale = Math.min(scale, limit / cell.h, limit / cell.w);
    }
  }
  console.log(`Scala uniforme personaggi HD: ${scale.toFixed(4)}`);

  for (const c of loaded) {
    const totalFrames = 13;
    const sheetW = FRAME * totalFrames;
    const sheet = Buffer.alloc(sheetW * FRAME * 4);
    for (let i = 0; i < 12; i++) {
      const cell = c.cells[i];
      if (!cell) {
        console.warn(`Pose mancante: ${c.name} #${i}`);
        continue;
      }
      const sp = await scaleSprite(cell, scale);
      blit(sheet, sheetW, sp, i * FRAME, 0, FRAME, FRAME, 'feet');
    }
    if (c.crouchCell) {
      const crouchScale = Math.min(c.crouchTargetH / c.crouchCell.h, (FRAME - 16) / c.crouchCell.w);
      const sp = await scaleSprite(c.crouchCell, crouchScale);
      blit(sheet, sheetW, sp, 12 * FRAME, 0, FRAME, FRAME, 'feet');
    }
    await writeSheet(
      sheet,
      sheetW,
      FRAME,
      OUT(`characters/${c.name}.png`),
      PREVIEW(`${c.name}-preview.png`),
    );
  }

  // --- Ritratti: 6x2 -> 12 frame 192x192 ---
  const pimg = await loadKeyed(SRC('portraits-v2.jpg'));
  const pcells = extractCells(pimg, 6, 2, 60);
  const plimit = PORTRAIT - 6;
  let pscale = Infinity;
  for (const cell of pcells) {
    if (cell) pscale = Math.min(pscale, plimit / cell.h, plimit / cell.w);
  }
  const pw = PORTRAIT * 6;
  const ph = PORTRAIT * 2;
  const psheet = Buffer.alloc(pw * ph * 4);
  for (let i = 0; i < 12; i++) {
    const cell = pcells[i];
    if (!cell) continue;
    const sp = await scaleSprite(cell, pscale);
    blit(psheet, pw, sp, (i % 6) * PORTRAIT, Math.floor(i / 6) * PORTRAIT, PORTRAIT, PORTRAIT, 'bust');
  }
  await writeSheet(psheet, pw, ph, OUT('ui/portraits.png'), PREVIEW('portraits-preview.png'));

  // --- Nemici HD: 9 frame 192x192 (Mondo 1 Tech + Mondo 2 Toscana + Mondo 3 Cantiere) ---
  await generateHdEnemies();
  await generateWorld2Enemies();
  await generateWorld3Enemies();

  // --- Blocchi interattivi (?) e Power-up Scudo HD (64x64) ---
  await generateHdInteractiveAssets();

  // --- Tileset HD Mondi 1–3, Collezionabili & Meccaniche Ambientali HD (64x64) da generate-world-assets.mjs ---
  await generateWorld1Tiles();
  await generateWorld2Tiles();
  await generateWorld3Tiles();
  await generateHdCollectibles();
  await generateEnvironmentalMechanics();

  // --- Journey Star HD: 4 frame 192x192 (768x192) via SVG anti-aliased in Sharp ---
  await generateHdJourneyStar();
}

async function generateHdEnemies() {
  const eimg = await loadKeyed(SRC('enemies-sheet.jpg'));
  const ecells = extractCells(eimg, 2, 2, Math.max(80, Math.round((eimg.w * eimg.h) / 30000)));
  const limit = FRAME - 12;
  // 0: shell_turtle, 1: thrower, 2: turret, 3: lag_drone, 4: shell_retracted,
  // 5: spiky, 6: charger, 7: shield_guard, 8: hopper
  const frameCount = ENEMY_FRAME_COUNT;
  const sheetW = FRAME * frameCount;
  const sheet = Buffer.alloc(sheetW * FRAME * 4);

  // Scala individuale ma bilanciata così ogni nemico riempie bene il frame 192x192
  const anchorModes = ['feet', 'feet', 'feet', 'center'];
  for (let i = 0; i < 4; i++) {
    const cell = ecells[i];
    if (!cell) {
      console.warn(`Nemico mancante nella griglia 2x2: #${i}`);
      continue;
    }
    const scale = Math.min(limit / cell.w, limit / cell.h);
    const sp = await scaleSprite(cell, scale);
    const anchor = anchorModes[i];
    if (anchor === 'center') {
      const ox = Math.max(0, Math.min(FRAME - sp.w, Math.round((FRAME - sp.w) / 2)));
      const oy = Math.max(0, Math.min(FRAME - sp.h, Math.round((FRAME - sp.h) / 2)));
      for (let y = 0; y < sp.h; y++) {
        for (let x = 0; x < sp.w; x++) {
          const si = (y * sp.w + x) * 4;
          const a = sp.buf[si + 3];
          if (!a) continue;
          const di = ((oy + y) * sheetW + (i * FRAME + ox + x)) * 4;
          sheet[di] = sp.buf[si];
          sheet[di + 1] = sp.buf[si + 1];
          sheet[di + 2] = sp.buf[si + 2];
          sheet[di + 3] = a;
        }
      }
    } else {
      blit(sheet, sheetW, sp, i * FRAME, 0, FRAME, FRAME, 'feet');
    }
  }

  // Frame 4: Guscio rosso corazzato retratto (palette coordinata con la tartaruga)
  const shellSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${FRAME}" height="${FRAME}" viewBox="0 0 192 192">
    <defs>
      <linearGradient id="shellRed" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ff5252" />
        <stop offset="50%" stop-color="#d61f2c" />
        <stop offset="100%" stop-color="#8c0f1d" />
      </linearGradient>
      <linearGradient id="shellRim" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#c3cbd6" />
        <stop offset="100%" stop-color="#697585" />
      </linearGradient>
    </defs>
    <!-- Base metallica -->
    <ellipse cx="96" cy="172" rx="68" ry="15" fill="#2c3340" stroke="#12141a" stroke-width="5" />
    <!-- Cupola guscio -->
    <path d="M 28 164 C 28 96, 56 76, 96 76 C 136 76, 164 96, 164 164 Z" fill="url(#shellRed)" stroke="#12141a" stroke-width="6" stroke-linejoin="round" />
    <!-- Segmenti corazzati -->
    <path d="M 58 84 L 46 158 M 96 76 L 96 158 M 134 84 L 146 158" stroke="#590a14" stroke-width="4" />
    <path d="M 38 124 Q 96 112 154 124" fill="none" stroke="#590a14" stroke-width="4" />
    <!-- Riflessi metallici -->
    <ellipse cx="74" cy="102" rx="18" ry="8" fill="#ff9e9e" opacity="0.55" transform="rotate(-14 74 102)" />
    <circle cx="52" cy="144" r="4" fill="#ffd9d9" />
    <circle cx="96" cy="142" r="4" fill="#ffd9d9" />
    <circle cx="140" cy="144" r="4" fill="#ffd9d9" />
    <!-- Bordo inferiore d'acciaio -->
    <rect x="22" y="156" width="148" height="20" rx="10" fill="url(#shellRim)" stroke="#12141a" stroke-width="5" />
    <!-- Fessura visore cyan -->
    <rect x="74" y="162" width="44" height="8" rx="4" fill="#3bf0ff" stroke="#12141a" stroke-width="2" />
  </svg>`;

  const shellRaw = await sharp(Buffer.from(shellSvg)).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      const si = (y * FRAME + x) * 4;
      const a = shellRaw[si + 3];
      if (!a) continue;
      const di = (y * sheetW + (4 * FRAME + x)) * 4;
      sheet[di] = shellRaw[si];
      sheet[di + 1] = shellRaw[si + 1];
      sheet[di + 2] = shellRaw[si + 2];
      sheet[di + 3] = a;
    }
  }

  // Frames 5..8: 4 nuovi archetipi HD Mondo 1 (spiky, charger, shield_guard, hopper)
  for (let frameIdx = 5; frameIdx < ENEMY_FRAME_COUNT; frameIdx++) {
    const svg = buildWorld1ExtraEnemySvg(frameIdx);
    const raw = await sharp(Buffer.from(svg), { density: 144 })
      .resize(FRAME, FRAME, { kernel: 'lanczos3' })
      .ensureAlpha()
      .raw()
      .toBuffer();
    for (let y = 0; y < FRAME; y++) {
      for (let x = 0; x < FRAME; x++) {
        const si = (y * FRAME + x) * 4;
        const a = raw[si + 3];
        if (!a) continue;
        const di = (y * sheetW + (frameIdx * FRAME + x)) * 4;
        sheet[di] = raw[si];
        sheet[di + 1] = raw[si + 1];
        sheet[di + 2] = raw[si + 2];
        sheet[di + 3] = a;
      }
    }
  }

  await writeSheet(
    sheet,
    sheetW,
    FRAME,
    OUT('enemies/enemies.png'),
    PREVIEW('enemies-preview.png'),
  );
}

async function generateHdInteractiveAssets() {
  const size = 64;
  // 5 frame 64x64: 0 = Blocco ? attivo oro, 1 = Blocco usato metallo, 2 = Power-up Scudo Luce,
  // 3 = Power-up Flash Fotocamera (camera_flash), 4 = Power-up Stella Sprint (star_sprint)
  const width = size * 5;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}" viewBox="0 0 ${width} ${size}">
    <defs>
      <linearGradient id="qGold" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ffe787" />
        <stop offset="50%" stop-color="#f7b529" />
        <stop offset="100%" stop-color="#c97212" />
      </linearGradient>
      <linearGradient id="qUsed" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#696380" />
        <stop offset="100%" stop-color="#3c3752" />
      </linearGradient>
      <radialGradient id="shieldGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="45%" stop-color="#5cf2ff" />
        <stop offset="100%" stop-color="#1982c4" />
      </radialGradient>
      <radialGradient id="flashGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="55%" stop-color="#fff3b0" />
        <stop offset="100%" stop-color="#ffb347" />
      </radialGradient>
      <linearGradient id="camBody" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#eef2ff" />
        <stop offset="100%" stop-color="#9aa6d6" />
      </linearGradient>
      <radialGradient id="sprintAura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff6bd" stop-opacity="0.95" />
        <stop offset="60%" stop-color="#ff9fe0" stop-opacity="0.38" />
        <stop offset="100%" stop-color="#7bf1e8" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="sprintStar" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff499" />
        <stop offset="45%" stop-color="#ffd036" />
        <stop offset="100%" stop-color="#ff8fd6" />
      </linearGradient>
    </defs>

    <!-- Frame 0: Blocco ? Attivo -->
    <g transform="translate(0,0)">
      <rect x="3" y="3" width="58" height="58" rx="8" fill="url(#qGold)" stroke="#3d1e0a" stroke-width="4" />
      <rect x="8" y="8" width="48" height="48" rx="4" fill="none" stroke="#fff2b2" stroke-width="2" opacity="0.7" />
      <circle cx="12" cy="12" r="2.5" fill="#7a3e06" />
      <circle cx="52" cy="12" r="2.5" fill="#7a3e06" />
      <circle cx="12" cy="52" r="2.5" fill="#7a3e06" />
      <circle cx="52" cy="52" r="2.5" fill="#7a3e06" />
      <text x="32" y="45" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="900" font-size="36" fill="#4a2104" opacity="0.45">?</text>
      <text x="31" y="43" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="900" font-size="36" fill="#fffdf0" stroke="#4a2104" stroke-width="2">?</text>
    </g>

    <!-- Frame 1: Blocco Usato -->
    <g transform="translate(64,0)">
      <rect x="3" y="3" width="58" height="58" rx="8" fill="url(#qUsed)" stroke="#1b1829" stroke-width="4" />
      <rect x="9" y="9" width="46" height="46" rx="4" fill="none" stroke="#857fa3" stroke-width="2" opacity="0.4" />
      <circle cx="13" cy="13" r="2.5" fill="#231f33" />
      <circle cx="51" cy="13" r="2.5" fill="#231f33" />
      <circle cx="13" cy="51" r="2.5" fill="#231f33" />
      <circle cx="51" cy="51" r="2.5" fill="#231f33" />
    </g>

    <!-- Frame 2: Power-up Scudo Luce -->
    <g transform="translate(128,0)">
      <circle cx="32" cy="32" r="26" fill="#49e2ff" opacity="0.22" />
      <path d="M 32 8 L 52 16 L 50 35 C 49 46 41 53 32 57 C 23 53 15 46 14 35 L 12 16 Z" fill="url(#shieldGlow)" stroke="#0d2942" stroke-width="3.5" stroke-linejoin="round" />
      <path d="M 32 15 L 44 20 L 43 34 C 42 41 37 46 32 49 C 27 46 22 41 21 34 L 20 20 Z" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.8" />
      <polygon points="32,21 35,28 42,29 37,34 38,41 32,37 26,41 27,34 22,29 29,28" fill="#ffffff" />
    </g>

    <!-- Frame 3: Power-up Flash Fotocamera -->
    <g transform="translate(192,0)">
      <circle cx="32" cy="32" r="27" fill="#fff3b0" opacity="0.28" />
      <rect x="9" y="20" width="46" height="31" rx="6" fill="url(#camBody)" stroke="#232042" stroke-width="3.5" />
      <rect x="17" y="14" width="16" height="9" rx="3" fill="#cfd6f5" stroke="#232042" stroke-width="3" />
      <rect x="40" y="24" width="10" height="6" rx="2" fill="#ff6b8a" stroke="#232042" stroke-width="1.5" />
      <circle cx="30" cy="36" r="11" fill="#232042" />
      <circle cx="30" cy="36" r="8" fill="#2f6fe0" />
      <circle cx="27" cy="33" r="3" fill="#ffffff" opacity="0.85" />
      <circle cx="53" cy="12" r="9" fill="url(#flashGlow)" />
      <polygon points="53,2 55,9 62,8 56,13 59,20 53,15 47,20 50,13 44,8 51,9" fill="#ffffff" stroke="#ffb347" stroke-width="1.2" />
    </g>

    <!-- Frame 4: Power-up Stella Sprint -->
    <g transform="translate(256,0)">
      <circle cx="32" cy="32" r="30" fill="url(#sprintAura)" />
      <polygon points="32,6 38.5,23.5 57,24.5 42.5,36 47.5,54 32,43.5 16.5,54 21.5,36 7,24.5 25.5,23.5" fill="url(#sprintStar)" stroke="#3d1e0a" stroke-width="3.5" stroke-linejoin="round" />
      <polygon points="32,15 36,26 47,27 38.5,34 41.5,45 32,38.5 22.5,45 25.5,34 17,27 28,26" fill="#fffce8" opacity="0.8" />
      <rect x="2" y="29" width="10" height="3" rx="1.5" fill="#7bf1e8" opacity="0.9" />
      <rect x="0" y="35" width="8" height="3" rx="1.5" fill="#ff9fe0" opacity="0.85" />
      <rect x="4" y="23" width="7" height="3" rx="1.5" fill="#fff6bd" opacity="0.85" />
    </g>
  </svg>`;

  const outFile = OUT('objects/interactive_blocks.png');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outFile);
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${size})`);
}

async function generateHdJourneyStar() {
  const size = 192;
  const frames = 4;
  const width = size * frames;
  const sparkleSets = [
    [
      { x: 34, y: 40, r: 9, c: '#6cf0ff' },
      { x: 158, y: 46, r: 7, c: '#ffffff' },
      { x: 28, y: 138, r: 7, c: '#ff85d5' },
      { x: 162, y: 142, r: 9, c: '#6cf0ff' },
    ],
    [
      { x: 26, y: 34, r: 7, c: '#ffffff' },
      { x: 164, y: 54, r: 10, c: '#6cf0ff' },
      { x: 36, y: 148, r: 9, c: '#6cf0ff' },
      { x: 154, y: 134, r: 7, c: '#ff85d5' },
    ],
    [
      { x: 40, y: 46, r: 8, c: '#ff85d5' },
      { x: 150, y: 34, r: 9, c: '#ffffff' },
      { x: 26, y: 132, r: 8, c: '#ffffff' },
      { x: 164, y: 146, r: 8, c: '#6cf0ff' },
    ],
    [
      { x: 30, y: 50, r: 10, c: '#6cf0ff' },
      { x: 162, y: 38, r: 8, c: '#ff85d5' },
      { x: 42, y: 144, r: 7, c: '#6cf0ff' },
      { x: 150, y: 150, r: 9, c: '#ffffff' },
    ],
  ];

  const starPoints = (cx, cy, outerR, innerR) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const diamond = (x, y, r, color) =>
    `<polygon points="${x},${y - r} ${x + r * 0.42},${y - r * 0.42} ${x + r},${y} ${x + r * 0.42},${y + r * 0.42} ${x},${y + r} ${x - r * 0.42},${y + r * 0.42} ${x - r},${y} ${x - r * 0.42},${y - r * 0.42}" fill="${color}" />`;

  const body = sparkleSets
    .map((sparkles, idx) => {
      const ox = idx * size;
      const cx = ox + size / 2;
      const cy = size / 2;
      const glowScale = idx % 2 === 0 ? 78 : 84;
      return `
        <g>
          <circle cx="${cx}" cy="${cy}" r="${glowScale}" fill="url(#starGlow)" opacity="${idx % 2 === 0 ? '0.68' : '0.82'}" />
          <polygon points="${starPoints(cx, cy, 66, 30)}" fill="url(#starFill)" stroke="#3d1e0a" stroke-width="5.5" stroke-linejoin="round" />
          <polygon points="${starPoints(cx, cy - 1, 52, 24)}" fill="url(#starInner)" opacity="0.88" />
          <circle cx="${cx}" cy="${cy - 4}" r="18" fill="#fffce8" opacity="0.72" />
          ${sparkles.map((s) => diamond(ox + s.x, s.y, s.r, s.c)).join('')}
        </g>`;
    })
    .join('\n');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}" viewBox="0 0 ${width} ${size}">
    <defs>
      <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff4a3" stop-opacity="0.95" />
        <stop offset="55%" stop-color="#ffd147" stop-opacity="0.38" />
        <stop offset="100%" stop-color="#ffd147" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="starFill" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fff499" />
        <stop offset="48%" stop-color="#ffd036" />
        <stop offset="100%" stop-color="#e8871a" />
      </linearGradient>
      <linearGradient id="starInner" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85" />
        <stop offset="60%" stop-color="#ffe169" stop-opacity="0.3" />
        <stop offset="100%" stop-color="#ffae2b" stop-opacity="0" />
      </linearGradient>
    </defs>
    ${body}
  </svg>`;

  const outFile = OUT('objects/journey_star.png');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outFile);
  console.log(`Generated ${path.relative(ROOT, outFile)} (${width}x${size})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
