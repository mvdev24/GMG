import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();

// --- Minimal Pure-Node PNG Encoder (RGBA8, zero external dependencies) ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function parseHex(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
  }

  setPixel(x, y, hex) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    if (xi < 0 || xi >= this.width || yi < 0 || yi >= this.height) return;
    const rgba = parseHex(hex);
    if (rgba[3] === 0) return;
    const idx = (yi * this.width + xi) * 4;
    this.data[idx] = rgba[0];
    this.data[idx + 1] = rgba[1];
    this.data[idx + 2] = rgba[2];
    this.data[idx + 3] = rgba[3];
  }

  fillRect(x, y, w, h, hex) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.setPixel(x + dx, y + dy, hex);
      }
    }
  }

  fillCircle(cx, cy, r, hex) {
    const r2 = r * r;
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        if (dx * dx + dy * dy <= r2) {
          this.setPixel(cx + dx, cy + dy, hex);
        }
      }
    }
  }

  // Draw a sprite with dark 1px outline automatically around opaque pixels in region
  applyOutline(ox, oy, w, h, outlineHex = '#161024') {
    const copy = Buffer.from(this.data);
    const isOpaque = (x, y) => {
      if (x < ox || x >= ox + w || y < oy || y >= oy + h) return false;
      return copy[(y * this.width + x) * 4 + 3] > 0;
    };
    for (let y = oy; y < oy + h; y++) {
      for (let x = ox; x < ox + w; x++) {
        if (isOpaque(x, y)) continue;
        if (
          isOpaque(x - 1, y) ||
          isOpaque(x + 1, y) ||
          isOpaque(x, y - 1) ||
          isOpaque(x, y + 1)
        ) {
          this.setPixel(x, y, outlineHex);
        }
      }
    }
  }

  save(relPath) {
    const fullPath = path.join(ROOT, relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, encodePNG(this.width, this.height, this.data));
    console.log(`Generated ${relPath} (${this.width}x${this.height})`);
  }
}

// --- Shared 16-bit Detailed Character Renderer (48x48 frames, boots at y=45) ---
function drawMatteoFrame(canvas, ox, pose) {
  const C = {
    hairDark: '#261918',
    hairMid: '#3d2824',
    hairLight: '#5e4038',
    skin: '#f7c8a1',
    skinShade: '#dc9f77',
    cheek: '#f09c8a',
    eye: '#1c243b',
    white: '#ffffff',
    jacket: '#2d827c',
    jacketLight: '#4ab5ab',
    jacketDark: '#1b5754',
    collar: '#e6be6c',
    pack: '#c97f36',
    packLight: '#e69f54',
    packDark: '#8c511f',
    roll: '#f2ce72',
    rollShade: '#c79f44',
    pants: '#2b3c69',
    pantsLight: '#3f5691',
    pantsDark: '#1c2747',
    boot: '#5c3420',
    bootLight: '#854e32',
    sole: '#261611',
  };

  const bob = pose.bob || 0;
  const oy = bob;

  // 1. Travel Backpack (behind torso on left)
  const bx = ox + 7;
  const by = oy + 19;
  canvas.fillRect(bx, by, 9, 13, C.pack);
  canvas.fillRect(bx + 1, by + 1, 5, 5, C.packLight);
  canvas.fillRect(bx, by + 10, 9, 3, C.packDark);
  // Top bedroll
  canvas.fillRect(bx + 1, by - 4, 8, 5, C.roll);
  canvas.fillRect(bx + 2, by - 3, 5, 2, '#fff0b3');
  canvas.fillRect(bx + 1, by - 1, 8, 1, C.rollShade);
  // Gold clasp
  canvas.fillRect(bx + 3, by + 5, 3, 2, C.roll);

  // 2. Legs & Boots (pose-dependent)
  const drawLeg = (lx, ly, h, forwardOffset = 0) => {
    canvas.fillRect(lx + forwardOffset, ly, 5, h, C.pants);
    canvas.fillRect(lx + forwardOffset + 1, ly, 2, h - 1, C.pantsLight);
    canvas.fillRect(lx + forwardOffset, ly + h - 2, 5, 2, C.pantsDark);
    const bootY = ly + h;
    canvas.fillRect(lx + forwardOffset - 1, bootY, 7, 4, C.boot);
    canvas.fillRect(lx + forwardOffset, bootY, 4, 2, C.bootLight);
    canvas.fillRect(lx + forwardOffset - 1, bootY + 3, 7, 1, C.sole);
  };

  if (pose.type === 'idle') {
    drawLeg(ox + 17, oy + 34, 8);
    drawLeg(ox + 25, oy + 34, 8);
  } else if (pose.type === 'run1') {
    drawLeg(ox + 15, oy + 33, 8, -1);
    drawLeg(ox + 26, oy + 32, 7, 2);
  } else if (pose.type === 'run2') {
    drawLeg(ox + 18, oy + 34, 8, 0);
    drawLeg(ox + 24, oy + 33, 7, 1);
  } else if (pose.type === 'run3') {
    drawLeg(ox + 25, oy + 33, 8, 1);
    drawLeg(ox + 16, oy + 32, 7, -1);
  } else if (pose.type === 'jump') {
    drawLeg(ox + 16, oy + 33, 6, -1);
    drawLeg(ox + 25, oy + 31, 6, 1);
  } else if (pose.type === 'fall') {
    drawLeg(ox + 16, oy + 34, 7, -1);
    drawLeg(ox + 25, oy + 34, 7, 1);
  }

  // 3. Torso (Explorer Jacket)
  canvas.fillRect(ox + 15, oy + 20, 16, 14, C.jacket);
  canvas.fillRect(ox + 16, oy + 21, 13, 4, C.jacketLight);
  canvas.fillRect(ox + 15, oy + 31, 16, 3, C.jacketDark);
  // Collar & Zipper
  canvas.fillRect(ox + 18, oy + 20, 10, 2, C.collar);
  canvas.fillRect(ox + 24, oy + 22, 2, 11, C.jacketDark);
  canvas.fillRect(ox + 24, oy + 23, 1, 9, '#d7e8e6');
  // Backpack shoulder strap
  canvas.fillRect(ox + 17, oy + 21, 2, 11, C.packDark);

  // 4. Arms
  if (pose.type === 'jump') {
    // Front arm raised high
    canvas.fillRect(ox + 30, oy + 10, 4, 12, C.jacketLight);
    canvas.fillRect(ox + 30, oy + 7, 4, 4, C.skin);
    canvas.fillRect(ox + 12, oy + 22, 4, 7, C.jacketDark);
  } else if (pose.type === 'fall') {
    canvas.fillRect(ox + 31, oy + 19, 7, 4, C.jacketLight);
    canvas.fillRect(ox + 38, oy + 19, 3, 4, C.skin);
    canvas.fillRect(ox + 9, oy + 19, 5, 4, C.jacket);
    canvas.fillRect(ox + 7, oy + 19, 3, 4, C.skin);
  } else {
    const swing = pose.armSwing || 0;
    canvas.fillRect(ox + 22 + swing, oy + 22, 5, 9, C.jacketLight);
    canvas.fillRect(ox + 23 + swing, oy + 30, 4, 3, C.skin);
  }

  // 5. Head & Hair
  // Face
  canvas.fillRect(ox + 16, oy + 8, 15, 12, C.skin);
  canvas.fillRect(ox + 16, oy + 17, 15, 3, C.skinShade);
  // Warm cheek tint
  canvas.fillRect(ox + 26, oy + 15, 3, 2, C.cheek);
  // Hair crown + tousled bangs
  canvas.fillRect(ox + 15, oy + 4, 16, 6, C.hairMid);
  canvas.fillRect(ox + 17, oy + 5, 11, 3, C.hairLight);
  canvas.fillRect(ox + 14, oy + 7, 4, 8, C.hairDark);
  canvas.fillRect(ox + 18, oy + 9, 4, 2, C.hairMid);
  canvas.fillRect(ox + 23, oy + 9, 5, 2, C.hairDark);
  // Expressive Eyes (facing right)
  canvas.fillRect(ox + 21, oy + 12, 3, 4, C.white);
  canvas.fillRect(ox + 22, oy + 12, 2, 4, C.eye);
  canvas.setPixel(ox + 22, oy + 12, C.white);

  canvas.fillRect(ox + 27, oy + 12, 3, 4, C.white);
  canvas.fillRect(ox + 28, oy + 12, 2, 4, C.eye);
  canvas.setPixel(ox + 28, oy + 12, C.white);

  canvas.applyOutline(ox, 0, 48, 48);
}

function drawGloriaFrame(canvas, ox, pose) {
  const C = {
    hairDark: '#61251c',
    hairMid: '#8a3929',
    hairLight: '#bd573e',
    skin: '#fae0c5',
    skinShade: '#e2ab87',
    cheek: '#f5989d',
    eye: '#262142',
    white: '#ffffff',
    scarf: '#fff0d1',
    scarfShade: '#e3c798',
    coat: '#d6456a',
    coatLight: '#f57695',
    coatDark: '#992647',
    map: '#f7e7bb',
    mapShade: '#d1b577',
    gold: '#ffd147',
    skirt: '#2f3566',
    skirtLight: '#454e8f',
    skirtDark: '#1f2347',
    boot: '#4f2724',
    bootLight: '#7a3f3b',
    sole: '#241212',
  };

  const bob = pose.bob || 0;
  const oy = bob;

  // 1. Flowing chestnut hair back layer
  canvas.fillRect(ox + 12, oy + 7, 7, 16, C.hairDark);
  canvas.fillRect(ox + 13, oy + 8, 4, 12, C.hairMid);

  // 2. Adventure Map Scroll carried on side/back
  const mx = ox + 7;
  const my = oy + 21;
  canvas.fillRect(mx, my, 8, 11, C.map);
  canvas.fillRect(mx + 1, my + 1, 5, 4, '#fff8db');
  canvas.fillRect(mx, my + 9, 8, 2, C.mapShade);
  // Gold ribbon & seal around map
  canvas.fillRect(mx, my + 4, 8, 2, C.gold);
  canvas.fillRect(mx + 3, my + 3, 3, 4, '#ff5964');

  // 3. Legs & Boots
  const drawLeg = (lx, ly, h, forwardOffset = 0) => {
    canvas.fillRect(lx + forwardOffset, ly, 4, h, C.skirtDark);
    const bootY = ly + h;
    canvas.fillRect(lx + forwardOffset - 1, bootY, 6, 4, C.boot);
    canvas.fillRect(lx + forwardOffset, bootY, 4, 2, C.bootLight);
    canvas.fillRect(lx + forwardOffset - 1, bootY + 3, 6, 1, C.sole);
  };

  if (pose.type === 'idle') {
    drawLeg(ox + 18, oy + 36, 6);
    drawLeg(ox + 25, oy + 36, 6);
  } else if (pose.type === 'run1') {
    drawLeg(ox + 16, oy + 35, 6, -1);
    drawLeg(ox + 26, oy + 34, 5, 2);
  } else if (pose.type === 'run2') {
    drawLeg(ox + 19, oy + 36, 6, 0);
    drawLeg(ox + 24, oy + 35, 5, 1);
  } else if (pose.type === 'run3') {
    drawLeg(ox + 25, oy + 35, 6, 1);
    drawLeg(ox + 17, oy + 34, 5, -1);
  } else if (pose.type === 'jump') {
    drawLeg(ox + 16, oy + 34, 5, -1);
    drawLeg(ox + 25, oy + 32, 5, 1);
  } else if (pose.type === 'fall') {
    drawLeg(ox + 16, oy + 35, 6, -1);
    drawLeg(ox + 25, oy + 35, 6, 1);
  }

  // Skirt / Indigo trousers flare
  canvas.fillRect(ox + 15, oy + 31, 16, 6, C.skirt);
  canvas.fillRect(ox + 16, oy + 32, 12, 3, C.skirtLight);
  canvas.fillRect(ox + 15, oy + 35, 16, 2, C.skirtDark);

  // 4. Coral Coat & Cream Scarf
  canvas.fillRect(ox + 15, oy + 20, 16, 12, C.coat);
  canvas.fillRect(ox + 16, oy + 21, 13, 4, C.coatLight);
  canvas.fillRect(ox + 15, oy + 29, 16, 3, C.coatDark);
  // Scarf
  canvas.fillRect(ox + 16, oy + 18, 14, 4, C.scarf);
  canvas.fillRect(ox + 18, oy + 21, 5, 3, C.scarfShade);
  // Gold coat buttons
  canvas.setPixel(ox + 25, oy + 24, C.gold);
  canvas.setPixel(ox + 25, oy + 27, C.gold);

  // 5. Arms
  if (pose.type === 'jump') {
    canvas.fillRect(ox + 30, oy + 10, 4, 12, C.coatLight);
    canvas.fillRect(ox + 30, oy + 7, 4, 4, C.skin);
  } else if (pose.type === 'fall') {
    canvas.fillRect(ox + 31, oy + 19, 7, 4, C.coatLight);
    canvas.fillRect(ox + 38, oy + 19, 3, 4, C.skin);
    canvas.fillRect(ox + 9, oy + 19, 5, 4, C.coat);
    canvas.fillRect(ox + 7, oy + 19, 3, 4, C.skin);
  } else {
    const swing = pose.armSwing || 0;
    canvas.fillRect(ox + 22 + swing, oy + 22, 5, 8, C.coatLight);
    canvas.fillRect(ox + 23 + swing, oy + 29, 4, 3, C.skin);
  }

  // 6. Head & Hair
  canvas.fillRect(ox + 16, oy + 7, 15, 12, C.skin);
  canvas.fillRect(ox + 16, oy + 16, 15, 3, C.skinShade);
  canvas.fillRect(ox + 26, oy + 14, 3, 2, C.cheek);
  // Hair crown + side swoop
  canvas.fillRect(ox + 14, oy + 3, 17, 6, C.hairMid);
  canvas.fillRect(ox + 17, oy + 4, 12, 3, C.hairLight);
  canvas.fillRect(ox + 13, oy + 6, 5, 11, C.hairMid);
  canvas.fillRect(ox + 25, oy + 7, 6, 3, C.hairDark);
  // Eyes
  canvas.fillRect(ox + 21, oy + 11, 3, 4, C.white);
  canvas.fillRect(ox + 22, oy + 11, 2, 4, C.eye);
  canvas.setPixel(ox + 22, oy + 11, C.white);

  canvas.fillRect(ox + 27, oy + 11, 3, 4, C.white);
  canvas.fillRect(ox + 28, oy + 11, 2, 4, C.eye);
  canvas.setPixel(ox + 28, oy + 11, C.white);

  canvas.applyOutline(ox, 0, 48, 48);
}

const CHARACTER_POSES = [
  { type: 'idle', bob: 0, armSwing: 0 },
  { type: 'idle', bob: 1, armSwing: 0 },
  { type: 'run1', bob: 0, armSwing: 3 },
  { type: 'run2', bob: 1, armSwing: 0 },
  { type: 'run3', bob: 0, armSwing: -3 },
  { type: 'run2', bob: 1, armSwing: 0 },
  { type: 'jump', bob: -1, armSwing: 0 },
  { type: 'fall', bob: 0, armSwing: 0 },
];

function generateMatteo() {
  const canvas = new PixelCanvas(48 * 8, 48);
  CHARACTER_POSES.forEach((pose, idx) => drawMatteoFrame(canvas, idx * 48, pose));
  canvas.save('public/assets/characters/matteo.png');
}

function generateGloria() {
  const canvas = new PixelCanvas(48 * 8, 48);
  CHARACTER_POSES.forEach((pose, idx) => drawGloriaFrame(canvas, idx * 48, pose));
  canvas.save('public/assets/characters/gloria.png');
}

// --- 3. World 1 Tileset (16 tiles x 32x32 = 512x32) ---
function generateWorld1Tiles() {
  const canvas = new PixelCanvas(32 * 16, 32);

  // Tile 0: Rooftop Night Brick Top
  let ox = 0;
  canvas.fillRect(ox, 0, 32, 32, '#292247');
  canvas.fillRect(ox, 0, 32, 6, '#7568b0');
  canvas.fillRect(ox, 0, 32, 2, '#a396de');
  canvas.fillRect(ox, 6, 32, 2, '#473e73');
  for (let x = 2; x < 32; x += 8) {
    canvas.fillRect(ox + x, 2, 2, 3, '#c3b8f7');
  }
  const drawBricks = (bx) => {
    for (let y = 10; y < 30; y += 7) {
      const shift = ((y - 10) / 7) % 2 === 0 ? 1 : 6;
      for (let x = shift; x < 30; x += 12) {
        canvas.fillRect(bx + x, y, 10, 5, '#3b3263');
        canvas.fillRect(bx + x, y, 10, 1, '#4f4482');
      }
    }
  };
  drawBricks(ox);

  // Tile 1: Apartment Brick Wall
  ox = 32;
  canvas.fillRect(ox, 0, 32, 32, '#211b3b');
  for (let y = 2; y < 30; y += 7) {
    const shift = ((y - 2) / 7) % 2 === 0 ? 1 : 7;
    for (let x = shift; x < 30; x += 12) {
      canvas.fillRect(ox + x, y, 10, 5, '#2f2754');
      canvas.fillRect(ox + x, y, 10, 1, '#40356e');
    }
  }

  // Tile 2: Glowing Lockdown Window
  ox = 64;
  canvas.fillRect(ox, 0, 32, 32, '#211b3b');
  canvas.fillRect(ox + 3, 3, 26, 26, '#120e24');
  canvas.fillRect(ox + 5, 5, 10, 10, '#ffe082');
  canvas.fillRect(ox + 6, 6, 4, 4, '#fff7cc');
  canvas.fillRect(ox + 17, 5, 10, 10, '#ffb74d');
  canvas.fillRect(ox + 5, 17, 10, 10, '#ffb74d');
  canvas.fillRect(ox + 17, 17, 10, 10, '#ffe89c');
  canvas.fillRect(ox + 2, 28, 28, 3, '#4c4178');

  // Tile 3: Chat-Bubble Platform
  ox = 96;
  canvas.fillRect(ox + 1, 2, 30, 26, '#104959');
  canvas.fillRect(ox + 2, 3, 28, 24, '#24a5bd');
  canvas.fillRect(ox + 3, 3, 26, 5, '#72e9fa');
  canvas.fillRect(ox + 2, 24, 28, 3, '#17758a');
  // Typing dots
  for (let i = 0; i < 3; i++) {
    canvas.fillRect(ox + 8 + i * 6, 13, 4, 4, '#ffffff');
    canvas.fillRect(ox + 8 + i * 6, 16, 4, 1, '#b8f5ff');
  }

  // Tile 4: Streaming Bar Platform
  ox = 128;
  canvas.fillRect(ox, 4, 32, 24, '#291736');
  canvas.fillRect(ox + 2, 6, 28, 20, '#a6264b');
  canvas.fillRect(ox + 2, 6, 28, 4, '#ff6389');
  canvas.fillRect(ox + 4, 15, 24, 4, '#47182d');
  canvas.fillRect(ox + 4, 15, 16, 4, '#ffd966');
  canvas.fillRect(ox + 18, 13, 5, 8, '#ffffff');

  // Tile 5: Fire-Escape Steel Girder
  ox = 160;
  canvas.fillRect(ox, 2, 32, 6, '#6a7d9e');
  canvas.fillRect(ox, 2, 32, 2, '#adc3eb');
  canvas.fillRect(ox, 24, 32, 6, '#485670');
  for (let i = 0; i < 32; i += 8) {
    canvas.fillRect(ox + i, 8, 3, 16, '#5f7191');
    canvas.fillRect(ox + i + 4, 10, 2, 12, '#869cc2');
  }

  // Tile 6: Secret Cracked Brick (Matteo)
  ox = 192;
  canvas.fillRect(ox, 0, 32, 32, '#2d2452');
  canvas.fillRect(ox + 2, 2, 28, 28, '#3f3470');
  for (let i = 0; i < 18; i++) {
    canvas.fillRect(ox + 7 + i, 5 + i, 2, 2, i % 3 === 0 ? '#7ae8ff' : '#18122b');
    canvas.fillRect(ox + 22 - i, 8 + Math.floor(i * 0.8), 2, 2, '#7ae8ff');
  }

  // Tile 7: Holographic Link Bridge (Gloria)
  ox = 224;
  canvas.fillRect(ox, 6, 32, 20, '#6e1c55');
  canvas.fillRect(ox, 8, 32, 4, '#ff85d8');
  canvas.fillRect(ox, 12, 32, 10, '#c43b98');
  for (let x = 2; x < 30; x += 6) {
    canvas.fillRect(ox + x, 14, 3, 4, '#ffe066');
  }

  // Tile 8: Hazard Lag Spikes (sharp triangular pixel spikes)
  ox = 256;
  for (let sx = 0; sx < 32; sx += 8) {
    for (let row = 0; row < 20; row++) {
      const w = Math.max(2, Math.floor(((row + 2) / 20) * 8));
      const xStart = ox + sx + Math.floor((8 - w) / 2);
      const col = row < 3 ? '#ffffff' : row < 10 ? '#ff4778' : '#b81d48';
      canvas.fillRect(xStart, 12 + row, w, 1, col);
    }
  }

  // Tile 9: Terminal Off
  ox = 288;
  canvas.fillRect(ox + 6, 4, 20, 28, '#2b304a');
  canvas.fillRect(ox + 8, 6, 16, 12, '#141729');
  canvas.fillRect(ox + 11, 10, 4, 4, '#7d5a8a');

  // Tile 10: Terminal On
  ox = 320;
  canvas.fillRect(ox + 6, 4, 20, 28, '#3d456b');
  canvas.fillRect(ox + 8, 6, 16, 12, '#22f2d0');
  canvas.fillRect(ox + 10, 8, 12, 4, '#ffffff');

  // Tile 11: Rooftop Antenna
  ox = 352;
  canvas.fillRect(ox + 14, 4, 4, 28, '#7d88a8');
  canvas.fillRect(ox + 6, 8, 20, 4, '#a8b7db');
  canvas.fillRect(ox + 10, 16, 12, 4, '#8b99bd');
  canvas.fillRect(ox + 14, 1, 4, 4, '#ff5964');

  // Tile 12: Balcony Railing
  ox = 384;
  canvas.fillRect(ox, 12, 32, 4, '#6e799c');
  canvas.fillRect(ox, 28, 32, 4, '#454d69');
  for (let x = 2; x < 32; x += 8) {
    canvas.fillRect(ox + x, 16, 3, 12, '#545f82');
  }

  // Tile 13: Unlit Window
  ox = 416;
  canvas.fillRect(ox, 0, 32, 32, '#211b3b');
  canvas.fillRect(ox + 5, 5, 22, 22, '#110d21');
  canvas.fillRect(ox + 8, 8, 6, 6, '#231e42');

  // Tile 14: Signpost
  ox = 448;
  canvas.fillRect(ox + 14, 18, 4, 14, '#754c29');
  canvas.fillRect(ox + 4, 4, 24, 16, '#c78a4b');
  canvas.fillRect(ox + 6, 6, 20, 12, '#f5d79b');
  canvas.fillRect(ox + 9, 9, 14, 2, '#754c29');
  canvas.fillRect(ox + 9, 13, 10, 2, '#754c29');

  // Tile 15: Checkpoint Lantern
  ox = 480;
  canvas.fillRect(ox + 14, 10, 4, 22, '#687394');
  canvas.fillRect(ox + 10, 2, 12, 10, '#ffe066');
  canvas.fillRect(ox + 12, 4, 8, 6, '#ffffff');

  canvas.save('public/assets/worlds/world1_tiles.png');
}

// --- 4. Enemies Spritesheet (4 frames x 48x48 = 192x48) ---
function generateEnemies() {
  const canvas = new PixelCanvas(48 * 4, 48);

  const drawBug = (ox, legShift) => {
    // Antennae
    canvas.fillRect(ox + 14, 6, 2, 7, '#22142b');
    canvas.fillRect(ox + 32, 6, 2, 7, '#22142b');
    canvas.fillCircle(ox + 15, 5, 3, '#ffd166');
    canvas.fillCircle(ox + 33, 5, 3, '#ffd166');
    // Body shell
    canvas.fillRect(ox + 10, 13, 28, 19, '#d92b4c');
    canvas.fillRect(ox + 12, 15, 24, 5, '#ff6988');
    canvas.fillRect(ox + 10, 27, 28, 5, '#8c1832');
    // Eyes
    canvas.fillRect(ox + 14, 18, 8, 6, '#ffffff');
    canvas.fillRect(ox + 26, 18, 8, 6, '#ffffff');
    canvas.fillRect(ox + 18, 19, 4, 4, '#181226');
    canvas.fillRect(ox + 30, 19, 4, 4, '#181226');
    // Glitch stripe
    canvas.fillRect(ox + 19, 27, 10, 3, '#ffd166');
    // Legs
    canvas.fillRect(ox + 12 + legShift, 32, 4, 8, '#181226');
    canvas.fillRect(ox + 22, 32, 4, 7, '#181226');
    canvas.fillRect(ox + 32 - legShift, 32, 4, 8, '#181226');
    canvas.applyOutline(ox, 0, 48, 48);
  };

  drawBug(0, -2);
  drawBug(48, 2);

  // Frame 2: Squished Bug
  const sq = 96;
  canvas.fillRect(sq + 8, 32, 32, 8, '#b82140');
  canvas.fillRect(sq + 10, 33, 28, 3, '#ff6988');
  canvas.fillRect(sq + 16, 35, 16, 3, '#ffd166');
  canvas.applyOutline(sq, 0, 48, 48);

  // Frame 3: Floating Lag Drone
  const dr = 144;
  canvas.fillRect(dr + 7, 6, 12, 4, '#58d5f7');
  canvas.fillRect(dr + 29, 6, 12, 4, '#58d5f7');
  canvas.fillRect(dr + 12, 10, 2, 4, '#2b2040');
  canvas.fillRect(dr + 34, 10, 2, 4, '#2b2040');
  canvas.fillCircle(dr + 24, 22, 11, '#d92b4c');
  canvas.fillCircle(dr + 24, 22, 6, '#ffd166');
  canvas.fillCircle(dr + 24, 22, 3, '#ffffff');
  canvas.fillRect(dr + 18, 33, 4, 5, '#ffd166');
  canvas.fillRect(dr + 26, 33, 4, 5, '#ffd166');
  canvas.applyOutline(dr, 0, 48, 48);

  canvas.save('public/assets/enemies/enemies.png');
}

// --- 5. Collectibles Spritesheet (9 frames x 32x32 = 288x32) ---
function generateCollectibles() {
  const canvas = new PixelCanvas(32 * 9, 32);

  // Coins 0-3 (different widths for smooth spin)
  const widths = [18, 12, 5, 12];
  widths.forEach((w, idx) => {
    const ox = idx * 32 + Math.floor((32 - w) / 2);
    canvas.fillRect(ox, 5, w, 22, '#ffd166');
    if (w >= 10) {
      canvas.fillRect(ox + 2, 7, w - 4, 18, '#f4a236');
      canvas.fillRect(ox + 3, 7, 3, 14, '#fff7cc');
    } else {
      canvas.fillRect(ox + 1, 7, 2, 16, '#fff7cc');
    }
    canvas.applyOutline(idx * 32, 0, 32, 32);
  });

  // Frame 4: Souvenir Polaroid Memory
  const sv = 4 * 32;
  canvas.fillRect(sv + 4, 4, 24, 24, '#ffffff');
  canvas.fillRect(sv + 6, 6, 20, 14, '#49e2ff');
  canvas.fillRect(sv + 8, 14, 16, 6, '#ff70c8');
  canvas.fillRect(sv + 10, 8, 4, 4, '#ffd166');
  canvas.fillRect(sv + 9, 23, 14, 3, '#ffd166');
  canvas.applyOutline(sv, 0, 32, 32);

  // Frame 5: Pixel Heart
  const ht = 5 * 32;
  canvas.fillCircle(ht + 11, 12, 6, '#ff3b6b');
  canvas.fillCircle(ht + 21, 12, 6, '#ff3b6b');
  for (let row = 0; row < 12; row++) {
    const span = 22 - row * 2;
    if (span > 0) {
      canvas.fillRect(ht + 16 - Math.floor(span / 2), 14 + row, span, 1, '#ff3b6b');
    }
  }
  canvas.fillRect(ht + 9, 9, 3, 4, '#ffffff');
  canvas.applyOutline(ht, 0, 32, 32);

  // Frame 6 & 7: Terminal Off / On
  for (const [idx, active] of [
    [6, false],
    [7, true],
  ]) {
    const ox = idx * 32;
    canvas.fillRect(ox + 6, 4, 20, 14, '#484a70');
    canvas.fillRect(ox + 8, 6, 16, 10, active ? '#3be8b0' : '#262742');
    canvas.fillRect(ox + 10, 9, 4, 4, active ? '#ffffff' : '#ff70c8');
    canvas.fillRect(ox + 18, 9, 4, 4, active ? '#ffffff' : '#ff70c8');
    canvas.fillRect(ox + 12, 18, 8, 9, '#393b5e');
    canvas.fillRect(ox + 7, 26, 18, 3, '#484a70');
    canvas.applyOutline(ox, 0, 32, 32);
  }

  // Frame 8: Secret Compass Spark
  const sp = 8 * 32;
  canvas.fillRect(sp + 14, 4, 4, 24, '#49e2ff');
  canvas.fillRect(sp + 4, 14, 24, 4, '#49e2ff');
  canvas.fillCircle(sp + 16, 16, 5, '#ffd166');
  canvas.fillCircle(sp + 16, 16, 2, '#ffffff');

  canvas.save('public/assets/objects/collectibles.png');
}

// --- 6. Journey Star Spritesheet (4 frames x 48x48 = 192x48) ---
function generateJourneyStar() {
  const canvas = new PixelCanvas(48 * 4, 48);

  const sparklePos = [
    [
      [8, 8, '#49e2ff'],
      [39, 10, '#ffffff'],
      [6, 32, '#ff85d5'],
      [41, 34, '#49e2ff'],
    ],
    [
      [6, 6, '#ffffff'],
      [41, 12, '#49e2ff'],
      [4, 30, '#49e2ff'],
      [43, 36, '#ff85d5'],
    ],
    [
      [10, 10, '#ff85d5'],
      [37, 6, '#ffffff'],
      [8, 36, '#ffffff'],
      [39, 30, '#49e2ff'],
    ],
    [
      [5, 11, '#49e2ff'],
      [42, 8, '#ff85d5'],
      [10, 34, '#49e2ff'],
      [38, 37, '#ffffff'],
    ],
  ];

  for (let i = 0; i < 4; i++) {
    const ox = i * 48;
    const cx = ox + 24;
    const cy = 24;

    // 5-point star polygon fill
    const outerR = 19;
    const innerR = 8.5;
    const pts = [];
    for (let p = 0; p < 10; p++) {
      const ang = -Math.PI / 2 + (p * Math.PI) / 5;
      const r = p % 2 === 0 ? outerR : innerR;
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }

    for (let y = 2; y < 46; y++) {
      for (let x = ox + 2; x < ox + 46; x++) {
        // point-in-polygon raycast
        let inside = false;
        for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
          const xi = pts[a][0];
          const yi = pts[a][1];
          const xj = pts[b][0];
          const yj = pts[b][1];
          const intersect =
            yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
          if (intersect) inside = !inside;
        }
        if (inside) {
          const dist = Math.hypot(x - cx, y - cy);
          const hex = dist < 5 ? '#fffce0' : dist < 11 ? '#ffd447' : '#f09d26';
          canvas.setPixel(x, y, hex);
        }
      }
    }

    canvas.applyOutline(ox, 0, 48, 48, '#361b0e');

    for (const [sx, sy, col] of sparklePos[i]) {
      canvas.fillRect(ox + sx, sy, 3, 3, col);
    }
  }

  canvas.save('public/assets/objects/journey_star.png');
}

// --- 7. Tiled-Compatible JSON Export for Level 1-1 (32x32 grid) ---
function generateTiledMetadata() {
  const tiledMap = {
    compressionlevel: -1,
    height: 27,
    infinite: false,
    layers: [
      {
        id: 1,
        name: 'Objects',
        type: 'objectgroup',
        visible: true,
        opacity: 1,
        x: 0,
        y: 0,
        objects: [
          { id: 1, name: 'PlayerSpawn', type: 'spawn', x: 144, y: 676, width: 48, height: 48 },
          {
            id: 2,
            name: 'Souvenir_Streaming',
            type: 'souvenir',
            x: 2368,
            y: 496,
            width: 32,
            height: 32,
          },
          {
            id: 3,
            name: 'Mechanism_SyncBridge',
            type: 'mechanism',
            x: 3328,
            y: 544,
            width: 32,
            height: 32,
          },
          {
            id: 4,
            name: 'Souvenir_FirstMessage',
            type: 'souvenir',
            x: 4144,
            y: 320,
            width: 32,
            height: 32,
          },
          {
            id: 5,
            name: 'Souvenir_Calendar',
            type: 'souvenir',
            x: 5472,
            y: 320,
            width: 32,
            height: 32,
          },
          {
            id: 6,
            name: 'JourneyStar',
            type: 'journey_star',
            x: 6224,
            y: 428,
            width: 48,
            height: 48,
          },
        ],
      },
    ],
    nextlayerid: 2,
    nextobjectid: 7,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    tiledversion: '1.10.2',
    tileheight: 32,
    tilesets: [
      {
        columns: 16,
        firstgid: 1,
        image: '../assets/worlds/world1_tiles.png',
        imageheight: 32,
        imagewidth: 512,
        margin: 0,
        name: 'world1_tiles',
        spacing: 0,
        tilecount: 16,
        tileheight: 32,
        tilewidth: 32,
      },
    ],
    tilewidth: 32,
    type: 'map',
    version: '1.10',
    width: 200,
  };

  const outPath = path.join(ROOT, 'public/maps/world1_level1.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(tiledMap, null, 2));
  console.log('Generated public/maps/world1_level1.json');
}

// NOTA: matteo.png, gloria.png, ui/portraits.png e objects/journey_star.png NON sono più procedurali:
// derivano da `npm run process:art` (scripts/process-ai-art.mjs).
generateWorld1Tiles();
generateEnemies();
generateCollectibles();
generateTiledMetadata();
