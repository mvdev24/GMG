import Phaser from 'phaser';
import {
  computeParallaxChunks,
  computeParallaxOffset,
  GAME_HEIGHT,
  GAME_WIDTH,
} from '@/core/Constants';
import type { LevelDefinition } from '@/data/types';
import { ensureAtmosphereTextures, FX_TEXTURES } from '@/systems/AtmosphereSystem';

export { computeParallaxChunks, type ParallaxChunkSlice } from '@/core/Constants';

interface BakeLayerOptions {
  minX: number;
  maxX: number;
  originY: number;
  height: number;
  offsetX: number;
  offsetY: number;
  scrollFactor: number;
  depth: number;
  bakeScale?: number;
  maxChunkWidth?: number;
}

/**
 * Draws procedural parallax vector artwork ONCE onto an offscreen Graphics and bakes it
 * into static GPU RenderTexture chunks. Eliminates thousands of per-frame WebGL vertices
 * on iPhone Safari while preserving exact visual alignment with `computeParallaxOffset`.
 */
function bakeGraphicsLayer(
  scene: Phaser.Scene,
  opts: BakeLayerOptions,
  draw: (gfx: Phaser.GameObjects.Graphics) => void,
): void {
  const bakeScale = opts.bakeScale ?? 1;
  const maxChunkWidth = opts.maxChunkWidth ?? 1024;
  const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(gfx);
  gfx.setScale(bakeScale);

  const chunks = computeParallaxChunks(opts.minX, opts.maxX, maxChunkWidth);
  const texH = Math.max(1, Math.ceil(opts.height * bakeScale));

  for (const chunk of chunks) {
    const texW = Math.max(1, Math.ceil(chunk.width * bakeScale));
    const rt = scene.add
      .renderTexture(
        opts.offsetX + chunk.startX,
        opts.offsetY + opts.originY,
        texW,
        texH,
      )
      .setOrigin(0, 0)
      .setScale(1 / bakeScale)
      .setScrollFactor(opts.scrollFactor)
      .setDepth(opts.depth);

    rt.draw(gfx, -chunk.startX * bakeScale, -opts.originY * bakeScale);
  }

  gfx.destroy();
}

/**
 * Renders a pure vertical gradient strip into a tiny 32px-wide RenderTexture stretched across
 * `spanWidth`, saving VRAM and avoiding per-frame Graphics draws for sky/mist bands.
 */
function createBakedGradientBand(
  scene: Phaser.Scene,
  opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    scrollFactor: number;
    depth: number;
    drawStrip: (gfx: Phaser.GameObjects.Graphics, stripW: number) => void;
  },
): void {
  const stripW = 32;
  const texH = Math.max(2, Math.ceil(opts.height));
  const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
  opts.drawStrip(gfx, stripW);

  const rt = scene.add
    .renderTexture(opts.x, opts.y, stripW, texH)
    .setOrigin(0, 0)
    .setDisplaySize(opts.width, opts.height)
    .setScrollFactor(opts.scrollFactor)
    .setDepth(opts.depth);
  rt.draw(gfx, 0, 0);
  gfx.destroy();
}

/**
 * Costruisce il fondale HD-2D a 5 strati in parallasse per il mondo corrente.
 * Tutti gli strati vettoriali sono pre-bakati in RenderTexture statiche a chunk (<= 1024px)
 * per mantenere 60 fps fluidi anche su iPhone Safari.
 */
export function buildParallaxBackdrop(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  ensureAtmosphereTextures(scene);
  if (levelDef.worldId === 3) {
    buildWorld3ConstructionParallax(scene, levelDef);
    return;
  }
  if (levelDef.worldId === 2) {
    buildWorld2TuscanyParallax(scene, levelDef);
    return;
  }
  buildWorld1NocturnalParallax(scene, levelDef);
}

function buildWorld1NocturnalParallax(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  const maxScrollX = Math.max(0, levelDef.width - GAME_WIDTH);

  // --- LAYER 1 (depth -30, sf 0): Cielo notturno multi-banda (baked 32px strip) ---
  const skyOff = computeParallaxOffset(0);
  createBakedGradientBand(scene, {
    x: skyOff.x,
    y: skyOff.y,
    width: GAME_WIDTH,
    height: GAME_HEIGHT + 2,
    scrollFactor: 0,
    depth: -30,
    drawStrip: (sky, w) => {
      sky.fillGradientStyle(
        levelDef.skyColors.top,
        levelDef.skyColors.top,
        0x13274a,
        0x13274a,
        1,
      );
      sky.fillRect(0, 0, w, Math.round(GAME_HEIGHT * 0.56));
      sky.fillGradientStyle(
        0x13274a,
        0x13274a,
        levelDef.skyColors.bottom,
        levelDef.skyColors.bottom,
        1,
      );
      sky.fillRect(0, Math.round(GAME_HEIGHT * 0.56), w, Math.round(GAME_HEIGHT * 0.44) + 2);
    },
  });

  // --- LAYER 2 (depth -28, sf 0.05): Cielo stellato + Luna crescente luminosa ---
  const starSf = 0.05;
  const starOff = computeParallaxOffset(starSf);
  const starSpanW = Math.ceil(GAME_WIDTH + maxScrollX * starSf + 160);

  const moonX = 695;
  const moonY = 82;
  scene.add
    .image(starOff.x + moonX, starOff.y + moonY, FX_TEXTURES.GLOW_SOFT)
    .setTint(0x9ed8ff)
    .setAlpha(0.32)
    .setScale(1.85)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScrollFactor(starSf)
    .setDepth(-29);

  bakeGraphicsLayer(
    scene,
    {
      minX: 0,
      maxX: starSpanW,
      originY: 0,
      height: 300,
      offsetX: starOff.x,
      offsetY: starOff.y,
      scrollFactor: starSf,
      depth: -28,
      bakeScale: 1.5,
      maxChunkWidth: 1024,
    },
    (starsGfx) => {
      starsGfx.fillStyle(0xcceeff, 0.22);
      starsGfx.fillCircle(moonX, moonY, 38);
      starsGfx.fillStyle(0xebf7ff, 0.98);
      starsGfx.fillCircle(moonX, moonY, 27);
      // Ritaglio crescente allineato al cielo
      starsGfx.fillStyle(levelDef.skyColors.top, 1);
      starsGfx.fillCircle(moonX - 11, moonY - 7, 23);

      // Stelle fisse + croci a 4 punte
      for (let i = 0; i < 115; i++) {
        const sx = (i * 197 + 29) % starSpanW;
        const sy = (i * 97 + 19) % 275;
        if (Phaser.Math.Distance.Between(sx, sy, moonX, moonY) < 52) continue;

        const color = i % 6 === 0 ? 0xffe6a3 : i % 3 === 0 ? 0xb8e6ff : 0xffffff;
        if (i % 9 === 0) {
          starsGfx.fillStyle(color, 0.88);
          starsGfx.fillRect(sx - 4, sy - 0.7, 8, 1.4);
          starsGfx.fillRect(sx - 0.7, sy - 4, 1.4, 8);
          starsGfx.fillStyle(0xffffff, 0.95);
          starsGfx.fillRect(sx - 1, sy - 1, 2, 2);
        } else {
          const sz = i % 4 === 0 ? 2.2 : 1.4;
          starsGfx.fillStyle(color, 0.68);
          starsGfx.fillRect(sx, sy, sz, sz);
        }
      }
    },
  );

  // 14 stelle eroine con scintillio lento (batched su depth -27)
  for (let i = 0; i < 14; i++) {
    const sx = ((i * 251 + 88) % (starSpanW - 80)) + 40;
    const sy = ((i * 67 + 24) % 190) + 16;
    if (Phaser.Math.Distance.Between(sx, sy, moonX, moonY) < 60) continue;
    const twinkle = scene.add
      .image(starOff.x + sx, starOff.y + sy, FX_TEXTURES.SPARK_4PT)
      .setTint(i % 2 === 0 ? 0xd9f4ff : 0xfff0b3)
      .setScale(0.32 + (i % 3) * 0.12)
      .setAlpha(0.85)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScrollFactor(starSf)
      .setDepth(-27);
    scene.tweens.add({
      targets: twinkle,
      alpha: 0.2,
      scale: twinkle.scale * 0.65,
      duration: 1400 + (i % 5) * 380,
      yoyo: true,
      repeat: -1,
      delay: i * 170,
      ease: 'Sine.InOut',
    });
  }

  // --- LAYER 3 (depth -24, sf 0.16): Skyline lontano (pre-baked static chunks) ---
  const farSf = 0.16;
  const farOff = computeParallaxOffset(farSf);
  const farSpanW = Math.ceil(GAME_WIDTH + maxScrollX * farSf + 240);

  bakeGraphicsLayer(
    scene,
    {
      minX: -24,
      maxX: farSpanW + 110,
      originY: 220,
      height: GAME_HEIGHT + 240 - 220,
      offsetX: farOff.x,
      offsetY: farOff.y,
      scrollFactor: farSf,
      depth: -24,
      bakeScale: 1,
      maxChunkWidth: 1024,
    },
    (farGfx) => {
      for (let bx = -20; bx < farSpanW; bx += 78) {
        const hash = Math.abs(bx * 17 + 31);
        const bw = 64 + (hash % 42);
        const bh = 165 + ((hash * 7) % 175);
        const by = GAME_HEIGHT - bh + 95;
        const shade = hash % 2 === 0 ? 0x122645 : 0x172f54;

        farGfx.fillStyle(shade, 0.96);
        farGfx.fillRect(bx, by, bw, bh + 120);

        if (hash % 3 === 0) {
          const capW = Math.round(bw * 0.54);
          const capX = bx + Math.round((bw - capW) / 2);
          farGfx.fillRect(capX, by - 18, capW, 18);
          farGfx.fillRect(capX + Math.round(capW / 2) - 1, by - 40, 2.5, 24);
          farGfx.fillStyle(0xff4d79, 0.78);
          farGfx.fillCircle(capX + Math.round(capW / 2), by - 41, 2);
        } else if (hash % 4 === 1) {
          farGfx.fillRect(bx + 14, by - 16, 16, 12);
          farGfx.fillRect(bx + 17, by - 4, 2, 4);
          farGfx.fillRect(bx + 25, by - 4, 2, 4);
        }

        for (let wy = by + 16; wy < GAME_HEIGHT + 90; wy += 19) {
          for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
            if ((wx * 3 + wy * 5 + bx) % 7 === 0) {
              farGfx.fillStyle(0xffc966, 0.42);
              farGfx.fillRect(wx, wy, 4.5, 6.5);
            }
          }
        }
      }
    },
  );

  // Fascia di foschia notturna morbida (baked 32px gradient band)
  const mistMidSf = 0.24;
  const mistMidOff = computeParallaxOffset(mistMidSf);
  const mistMidW = Math.ceil(GAME_WIDTH + maxScrollX * mistMidSf + 240);
  createBakedGradientBand(scene, {
    x: mistMidOff.x,
    y: mistMidOff.y + GAME_HEIGHT - 260,
    width: mistMidW,
    height: 380,
    scrollFactor: mistMidSf,
    depth: -21,
    drawStrip: (mistGfx, w) => {
      mistGfx.fillGradientStyle(0x2a5c8a, 0x2a5c8a, 0x19375c, 0x19375c, 0, 0, 0.46, 0.46);
      mistGfx.fillRect(0, 0, w, 380);
    },
  });

  // --- LAYER 4 (depth -18, sf 0.42): Palazzi intermedi con finestre e fili (pre-baked chunks) ---
  const midSf = 0.42;
  const midOff = computeParallaxOffset(midSf);
  const midSpanW = Math.ceil(GAME_WIDTH + maxScrollX * midSf + 300);

  bakeGraphicsLayer(
    scene,
    {
      minX: 0,
      maxX: midSpanW + 160,
      originY: 260,
      height: GAME_HEIGHT + 300 - 260,
      offsetX: midOff.x,
      offsetY: midOff.y,
      scrollFactor: midSf,
      depth: -18,
      bakeScale: 1,
      maxChunkWidth: 1024,
    },
    (midGfx) => {
      const midBuildings: Array<{ x: number; y: number; w: number; h: number }> = [];
      for (let bx = 10; bx < midSpanW; bx += 156) {
        const hash = Math.abs(bx * 13 + 7);
        const bw = 112 + (hash % 42);
        const bh = 180 + ((hash * 5) % 135);
        const by = GAME_HEIGHT - bh + 128;
        midBuildings.push({ x: bx, y: by, w: bw, h: bh });

        const bodyCol = hash % 2 === 0 ? 0x1d1d42 : 0x241e47;
        midGfx.fillStyle(bodyCol, 0.98);
        midGfx.fillRect(bx, by, bw, bh + 160);

        midGfx.fillStyle(0x4a467d, 0.85);
        midGfx.fillRect(bx - 2, by, bw + 4, 4.5);
        midGfx.fillStyle(0x111026, 0.8);
        midGfx.fillRect(bx, by + 4.5, bw, 4);

        if (hash % 3 === 0) {
          midGfx.fillStyle(0x191838, 1);
          midGfx.fillRect(bx + 18, by - 22, 34, 22);
          midGfx.fillStyle(0x454175, 0.75);
          midGfx.fillRect(bx + 16, by - 23, 38, 3);
        }

        const antX = bx + bw - 30;
        midGfx.fillStyle(0x3a4973, 1);
        midGfx.fillRect(antX, by - 32, 2.5, 32);
        midGfx.fillRect(antX - 10, by - 24, 22, 2.2);
        midGfx.fillRect(antX - 6, by - 16, 14, 2);
        midGfx.fillStyle(0xff5288, 0.9);
        midGfx.fillCircle(antX + 1.2, by - 33, 2);

        midGfx.fillStyle(0x171533, 1);
        midGfx.fillRect(bx + 10, by - 14, 10, 14);
        midGfx.fillStyle(0x433d70, 0.8);
        midGfx.fillRect(bx + 8, by - 16, 14, 3);

        for (let wy = by + 22; wy < GAME_HEIGHT + 130; wy += 30) {
          for (let wx = bx + 16; wx < bx + bw - 22; wx += 26) {
            const lit = (wx * 3 + wy * 7 + hash) % 4 === 0;
            if (lit) {
              midGfx.fillStyle(0xffb84d, 0.14);
              midGfx.fillRect(wx - 4, wy - 4, 20, 24);
              midGfx.fillStyle(0xffcf6e, 0.86);
              midGfx.fillRect(wx, wy, 12, 16);
              midGfx.fillStyle(0xfff4bd, 0.75);
              midGfx.fillRect(wx + 2, wy + 2, 8, 6);
              midGfx.fillStyle(0x331d47, 0.85);
              midGfx.fillRect(wx + 5.5, wy, 1.4, 16);
              midGfx.fillRect(wx, wy + 7.5, 12, 1.4);
            } else {
              midGfx.fillStyle(0x0f142e, 0.88);
              midGfx.fillRect(wx, wy, 12, 16);
              midGfx.fillStyle(0x3b598a, 0.14);
              midGfx.fillRect(wx + 1, wy + 1, 5, 7);
            }
          }
        }
      }

      // Fili stesi / cavi catenari tra palazzi intermedi adiacenti
      midGfx.lineStyle(1.4, 0x101326, 0.9);
      for (let i = 0; i < midBuildings.length - 1; i++) {
        if (i % 2 !== 0) continue;
        const a = midBuildings[i];
        const b = midBuildings[i + 1];
        const x1 = a.x + a.w;
        const x2 = b.x;
        if (x2 - x1 < 12 || x2 - x1 > 70) continue;
        const y1 = Math.max(a.y, b.y) + 18;
        const y2 = y1 + 4;
        const sag = 10;

        const steps = 6;
        for (let s = 0; s < steps; s++) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          const px0 = Phaser.Math.Linear(x1, x2, t0);
          const px1 = Phaser.Math.Linear(x1, x2, t1);
          const py0 = Phaser.Math.Linear(y1, y2, t0) + Math.sin(t0 * Math.PI) * sag;
          const py1 = Phaser.Math.Linear(y1, y2, t1) + Math.sin(t1 * Math.PI) * sag;
          midGfx.lineBetween(px0, py0, px1, py1);

          if (s >= 1 && s <= 4) {
            midGfx.fillStyle(0x161936, 0.92);
            midGfx.fillRect(px0 + 1, py0 + 1, 5, s % 2 === 0 ? 8 : 6);
          }
        }
      }
    },
  );

  // --- LAYER 5 (depth -14, sf 0.58): Foschia bassa morbida + sbuffi di nebbia ---
  const nearMistSf = 0.58;
  const nearMistOff = computeParallaxOffset(nearMistSf);
  const nearMistW = Math.ceil(GAME_WIDTH + maxScrollX * nearMistSf + 300);

  createBakedGradientBand(scene, {
    x: nearMistOff.x,
    y: nearMistOff.y + GAME_HEIGHT - 165,
    width: nearMistW,
    height: 300,
    scrollFactor: nearMistSf,
    depth: -14,
    drawStrip: (lowMist, w) => {
      lowMist.fillGradientStyle(0x2d6494, 0x2d6494, 0x142947, 0x142947, 0, 0, 0.34, 0.34);
      lowMist.fillRect(0, 0, w, 300);
    },
  });

  const wispSpacing = 480;
  for (let wx = 120; wx < nearMistW; wx += wispSpacing) {
    const wy = GAME_HEIGHT - 60 + ((wx * 7) % 90);
    const wisp = scene.add
      .image(nearMistOff.x + wx, nearMistOff.y + wy, FX_TEXTURES.MIST_WISP)
      .setTint(0x4b87bd)
      .setAlpha(0.16)
      .setScale(1.6 + ((wx / wispSpacing) % 2) * 0.45, 1.15)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScrollFactor(nearMistSf)
      .setDepth(-13);
    scene.tweens.add({
      targets: wisp,
      x: wisp.x + 48,
      alpha: 0.08,
      duration: 5200 + (wx % 1800),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }
}

/**
 * Mondo 2: "The First Escape" (Toscana al tramonto dorato)
 * Parallasse HD-2D a 5 strati pre-bakati in RenderTexture statiche.
 */
function buildWorld2TuscanyParallax(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  const maxScrollX = Math.max(0, levelDef.width - GAME_WIDTH);

  // --- LAYER 1 (depth -30, sf 0): Cielo tramonto dorato multi-banda ---
  const skyOff = computeParallaxOffset(0);
  const band1H = Math.round(GAME_HEIGHT * 0.34);
  const band2H = Math.round(GAME_HEIGHT * 0.34);
  const band3H = GAME_HEIGHT - band1H - band2H + 2;

  createBakedGradientBand(scene, {
    x: skyOff.x,
    y: skyOff.y,
    width: GAME_WIDTH,
    height: GAME_HEIGHT + 2,
    scrollFactor: 0,
    depth: -30,
    drawStrip: (sky, w) => {
      sky.fillGradientStyle(
        levelDef.skyColors.top,
        levelDef.skyColors.top,
        0x8a3d52,
        0x8a3d52,
        1,
      );
      sky.fillRect(0, 0, w, band1H);

      sky.fillGradientStyle(0x8a3d52, 0x8a3d52, 0xd9733d, 0xd9733d, 1);
      sky.fillRect(0, band1H, w, band2H);

      sky.fillGradientStyle(
        0xd9733d,
        0xd9733d,
        levelDef.skyColors.bottom,
        levelDef.skyColors.bottom,
        1,
      );
      sky.fillRect(0, band1H + band2H, w, band3H);
    },
  });

  // --- LAYER 2 (depth -28, sf 0.05): Sole dorato al tramonto + nubi lunghe ---
  const sunSf = 0.05;
  const sunOff = computeParallaxOffset(sunSf);
  const sunSpanW = Math.ceil(GAME_WIDTH + maxScrollX * sunSf + 180);

  const sunX = 685;
  const sunY = 178;

  scene.add
    .image(sunOff.x + sunX, sunOff.y + sunY, FX_TEXTURES.GLOW_SOFT)
    .setTint(0xffb852)
    .setAlpha(0.45)
    .setScale(3.4)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScrollFactor(sunSf)
    .setDepth(-29);

  scene.add
    .image(sunOff.x + sunX, sunOff.y + sunY, FX_TEXTURES.GLOW_SOFT)
    .setTint(0xfff1b8)
    .setAlpha(0.38)
    .setScale(1.7)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScrollFactor(sunSf)
    .setDepth(-29);

  bakeGraphicsLayer(
    scene,
    {
      minX: 0,
      maxX: sunSpanW + 190,
      originY: 0,
      height: 260,
      offsetX: sunOff.x,
      offsetY: sunOff.y,
      scrollFactor: sunSf,
      depth: -28,
      bakeScale: 1.5,
      maxChunkWidth: 1024,
    },
    (skyDetails) => {
      skyDetails.fillStyle(0xffde82, 0.34);
      skyDetails.fillCircle(sunX, sunY, 58);
      skyDetails.fillStyle(0xfff3c4, 0.96);
      skyDetails.fillCircle(sunX, sunY, 39);

      for (let i = 0; i < 36; i++) {
        const sx = (i * 211 + 43) % sunSpanW;
        const sy = (i * 53 + 14) % 125;
        skyDetails.fillStyle(0xfff0cc, i % 3 === 0 ? 0.55 : 0.32);
        skyDetails.fillRect(sx, sy, 2, 2);
      }

      for (let cx = 40; cx < sunSpanW; cx += 210) {
        const cy = 78 + ((cx * 7) % 105);
        const cw = 110 + ((cx * 3) % 80);
        skyDetails.fillStyle(0xff9e66, 0.28);
        skyDetails.fillRoundedRect(cx, cy, cw, 16, 8);
        skyDetails.fillStyle(0xffdf99, 0.34);
        skyDetails.fillRoundedRect(cx + 16, cy + 5, cw * 0.72, 9, 4.5);
      }
    },
  );

  // --- LAYER 3 (depth -24, sf 0.16): Colline toscane lontane + borghi (pre-baked chunks) ---
  const farSf = 0.16;
  const farOff = computeParallaxOffset(farSf);
  const farSpanW = Math.ceil(GAME_WIDTH + maxScrollX * farSf + 260);

  const sampleFarHillY = (x: number): number =>
    GAME_HEIGHT -
    185 +
    Math.sin(x * 0.0042) * 44 +
    Math.cos(x * 0.0085 + 1.1) * 18;

  bakeGraphicsLayer(
    scene,
    {
      minX: -24,
      maxX: farSpanW + 24,
      originY: 220,
      height: GAME_HEIGHT + 170 - 220,
      offsetX: farOff.x,
      offsetY: farOff.y,
      scrollFactor: farSf,
      depth: -24,
      bakeScale: 1,
      maxChunkWidth: 1024,
    },
    (farHills) => {
      farHills.fillStyle(0x6b3a4f, 0.95);
      farHills.beginPath();
      farHills.moveTo(-20, GAME_HEIGHT + 160);
      for (let x = -20; x <= farSpanW; x += 24) {
        farHills.lineTo(x, sampleFarHillY(x));
      }
      farHills.lineTo(farSpanW, GAME_HEIGHT + 160);
      farHills.closePath();
      farHills.fillPath();

      for (let vx = 140; vx < farSpanW - 80; vx += 310) {
        const vy = sampleFarHillY(vx);
        farHills.fillStyle(0x522a3e, 0.98);
        farHills.fillRect(vx - 18, vy - 18, 36, 22);
        farHills.fillTriangle(vx - 21, vy - 18, vx, vy - 29, vx + 21, vy - 18);
        if (Math.floor(vx / 310) % 2 === 0) {
          farHills.fillRect(vx + 18, vy - 34, 10, 38);
          farHills.fillTriangle(vx + 16, vy - 34, vx + 23, vy - 44, vx + 30, vy - 34);
        }
        farHills.fillStyle(0xffd275, 0.6);
        farHills.fillRect(vx - 6, vy - 12, 4, 5);
        farHills.fillRect(vx + 4, vy - 12, 4, 5);

        drawCypressSilhouette(farHills, vx - 30, vy + 2, 26, 7, 0x452236);
        drawCypressSilhouette(farHills, vx - 40, vy + 4, 22, 6, 0x452236);
      }
    },
  );

  // Fascia di foschia dorata tra colline lontane e intermedie (baked 32px gradient band)
  const mistMidSf = 0.24;
  const mistMidOff = computeParallaxOffset(mistMidSf);
  const mistMidW = Math.ceil(GAME_WIDTH + maxScrollX * mistMidSf + 260);
  createBakedGradientBand(scene, {
    x: mistMidOff.x,
    y: mistMidOff.y + GAME_HEIGHT - 255,
    width: mistMidW,
    height: 380,
    scrollFactor: mistMidSf,
    depth: -21,
    drawStrip: (mistGfx, w) => {
      mistGfx.fillGradientStyle(0xffbc6e, 0xffbc6e, 0xd46d3d, 0xd46d3d, 0, 0, 0.36, 0.36);
      mistGfx.fillRect(0, 0, w, 380);
    },
  });

  // --- LAYER 4 (depth -18, sf 0.38): Colline intermedie + cipressi + casali (pre-baked chunks) ---
  const midSf = 0.38;
  const midOff = computeParallaxOffset(midSf);
  const midSpanW = Math.ceil(GAME_WIDTH + maxScrollX * midSf + 320);

  const sampleMidHillY = (x: number): number =>
    GAME_HEIGHT -
    108 +
    Math.sin(x * 0.0054 + 0.8) * 38 +
    Math.cos(x * 0.011) * 16;

  bakeGraphicsLayer(
    scene,
    {
      minX: -24,
      maxX: midSpanW + 24,
      originY: 280,
      height: GAME_HEIGHT + 190 - 280,
      offsetX: midOff.x,
      offsetY: midOff.y,
      scrollFactor: midSf,
      depth: -18,
      bakeScale: 1,
      maxChunkWidth: 1024,
    },
    (midHills) => {
      midHills.fillStyle(0x523934, 0.98);
      midHills.beginPath();
      midHills.moveTo(-20, GAME_HEIGHT + 180);
      for (let x = -20; x <= midSpanW; x += 22) {
        midHills.lineTo(x, sampleMidHillY(x));
      }
      midHills.lineTo(midSpanW, GAME_HEIGHT + 180);
      midHills.closePath();
      midHills.fillPath();

      midHills.lineStyle(2.5, 0xe89b52, 0.52);
      midHills.beginPath();
      for (let x = -20; x <= midSpanW; x += 22) {
        const hy = sampleMidHillY(x);
        if (x === -20) midHills.moveTo(x, hy);
        else midHills.lineTo(x, hy);
      }
      midHills.strokePath();

      for (let hx = 70; hx < midSpanW - 60; hx += 250) {
        const hash = Math.abs(hx * 11 + 19);
        const hy = sampleMidHillY(hx);

        if (hash % 2 === 0) {
          const cw = 66;
          const ch = 36;
          midHills.fillStyle(0x472d2b, 1);
          midHills.fillRect(hx - cw / 2, hy - ch + 8, cw, ch + 12);
          midHills.fillStyle(0x8c3b28, 1);
          midHills.fillTriangle(
            hx - cw / 2 - 6,
            hy - ch + 10,
            hx,
            hy - ch - 8,
            hx + cw / 2 + 6,
            hy - ch + 10,
          );
          midHills.fillStyle(0xffd26e, 0.85);
          midHills.fillRect(hx - 18, hy - 14, 9, 11);
          midHills.fillRect(hx + 9, hy - 14, 9, 11);
          midHills.fillStyle(0xffb84d, 0.18);
          midHills.fillRect(hx - 21, hy - 17, 15, 17);
          midHills.fillRect(hx + 6, hy - 17, 15, 17);

          drawCypressSilhouette(midHills, hx - 46, hy + 8, 52, 13, 0x262126);
          drawCypressSilhouette(midHills, hx + 48, hy + 10, 44, 11, 0x262126);
        } else {
          for (let c = 0; c < 4; c++) {
            const cx = hx + c * 24;
            const cy = sampleMidHillY(cx);
            const h = 44 + ((c + hash) % 3) * 11;
            drawCypressSilhouette(midHills, cx, cy + 8, h, 12, 0x292129);
          }
        }
      }
    },
  );

  // --- LAYER 5 (depth -14, sf 0.56): Foschia dorata bassa + sbuffi caldi fluttuanti ---
  const nearMistSf = 0.56;
  const nearMistOff = computeParallaxOffset(nearMistSf);
  const nearMistW = Math.ceil(GAME_WIDTH + maxScrollX * nearMistSf + 300);

  createBakedGradientBand(scene, {
    x: nearMistOff.x,
    y: nearMistOff.y + GAME_HEIGHT - 155,
    width: nearMistW,
    height: 300,
    scrollFactor: nearMistSf,
    depth: -14,
    drawStrip: (lowMist, w) => {
      lowMist.fillGradientStyle(0xffbe6b, 0xffbe6b, 0x6e3528, 0x6e3528, 0, 0, 0.28, 0.28);
      lowMist.fillRect(0, 0, w, 300);
    },
  });

  const wispSpacing = 480;
  for (let wx = 110; wx < nearMistW; wx += wispSpacing) {
    const wy = GAME_HEIGHT - 64 + ((wx * 7) % 85);
    const wisp = scene.add
      .image(nearMistOff.x + wx, nearMistOff.y + wy, FX_TEXTURES.MIST_WISP)
      .setTint(0xffb866)
      .setAlpha(0.18)
      .setScale(1.6 + ((wx / wispSpacing) % 2) * 0.45, 1.1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScrollFactor(nearMistSf)
      .setDepth(-13);
    scene.tweens.add({
      targets: wisp,
      x: wisp.x + 44,
      alpha: 0.08,
      duration: 5400 + (wx % 1800),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }
}

function drawCypressSilhouette(
  gfx: Phaser.GameObjects.Graphics,
  x: number,
  baseY: number,
  height: number,
  width: number,
  color: number,
): void {
  gfx.fillStyle(0x21151a, 1);
  gfx.fillRect(x - 1.6, baseY - 10, 3.2, 12);
  gfx.fillStyle(color, 0.98);
  gfx.fillEllipse(x, baseY - height * 0.48, width, height * 0.78);
  gfx.fillTriangle(
    x - width * 0.42,
    baseY - height * 0.56,
    x,
    baseY - height,
    x + width * 0.42,
    baseY - height * 0.56,
  );
}

/**
 * Mondo 3: "Building Our World" (Cantiere luminoso & Casa in Ristrutturazione)
 * Parallasse HD-2D a 5 strati pre-bakati in RenderTexture statiche (chunk <= 1024px)
 * per garantire 60 fps fluidi anche su iPhone Safari.
 */
function buildWorld3ConstructionParallax(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  const maxScrollX = Math.max(0, levelDef.width - GAME_WIDTH);

  // --- LAYER 1 (depth -30, sf 0): Cielo azzurro/arancio luminoso da cantiere ---
  const skyOff = computeParallaxOffset(0);
  const band1H = Math.round(GAME_HEIGHT * 0.42);
  const band2H = Math.round(GAME_HEIGHT * 0.34);
  const band3H = GAME_HEIGHT - band1H - band2H + 2;

  createBakedGradientBand(scene, {
    x: skyOff.x,
    y: skyOff.y,
    width: GAME_WIDTH,
    height: GAME_HEIGHT + 2,
    scrollFactor: 0,
    depth: -30,
    drawStrip: (sky, w) => {
      sky.fillGradientStyle(
        levelDef.skyColors.top,
        levelDef.skyColors.top,
        0x3b86b8,
        0x3b86b8,
        1,
      );
      sky.fillRect(0, 0, w, band1H);

      sky.fillGradientStyle(0x3b86b8, 0x3b86b8, 0x8bc2db, 0x8bc2db, 1);
      sky.fillRect(0, band1H, w, band2H);

      sky.fillGradientStyle(
        0x8bc2db,
        0x8bc2db,
        levelDef.skyColors.bottom,
        levelDef.skyColors.bottom,
        1,
      );
      sky.fillRect(0, band1H + band2H, w, band3H);
    },
  });

  // --- LAYER 2 (depth -28, sf 0.05): Sole luminoso & nuvole morbide ---
  const cloudSf = 0.05;
  const cloudOff = computeParallaxOffset(cloudSf);
  const cloudSpanW = Math.ceil(GAME_WIDTH + maxScrollX * cloudSf + 200);

  const sunX = 720;
  const sunY = 122;

  scene.add
    .image(cloudOff.x + sunX, cloudOff.y + sunY, FX_TEXTURES.GLOW_SOFT)
    .setTint(0xffdf99)
    .setAlpha(0.42)
    .setScale(3.1)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScrollFactor(cloudSf)
    .setDepth(-29);

  bakeGraphicsLayer(
    scene,
    {
      minX: 0,
      maxX: cloudSpanW + 180,
      originY: 0,
      height: 280,
      offsetX: cloudOff.x,
      offsetY: cloudOff.y,
      scrollFactor: cloudSf,
      depth: -28,
      bakeScale: 1.5,
      maxChunkWidth: 1024,
    },
    (skyGfx) => {
      skyGfx.fillStyle(0xfff0b8, 0.34);
      skyGfx.fillCircle(sunX, sunY, 52);
      skyGfx.fillStyle(0xfffbe0, 0.96);
      skyGfx.fillCircle(sunX, sunY, 32);

      // Soft bright daytime clouds
      for (let cx = 24; cx < cloudSpanW; cx += 190) {
        const hash = Math.abs(cx * 7 + 13);
        const cy = 58 + (hash % 120);
        const cw = 92 + (hash % 64);
        skyGfx.fillStyle(0xffffff, 0.42);
        skyGfx.fillRoundedRect(cx, cy + 10, cw, 20, 10);
        skyGfx.fillCircle(cx + cw * 0.3, cy + 10, 16);
        skyGfx.fillCircle(cx + cw * 0.58, cy + 6, 20);
        skyGfx.fillCircle(cx + cw * 0.8, cy + 12, 14);
        skyGfx.fillStyle(0xffe6bd, 0.25);
        skyGfx.fillRoundedRect(cx + 8, cy + 20, cw - 16, 8, 4);
      }
    },
  );

  // --- LAYER 3 (depth -24, sf 0.16): Gru da cantiere & tetti in silhouette ---
  const farSf = 0.16;
  const farOff = computeParallaxOffset(farSf);
  const farSpanW = Math.ceil(GAME_WIDTH + maxScrollX * farSf + 280);

  bakeGraphicsLayer(
    scene,
    {
      minX: -24,
      maxX: farSpanW + 120,
      originY: 130,
      height: GAME_HEIGHT + 210 - 130,
      offsetX: farOff.x,
      offsetY: farOff.y,
      scrollFactor: farSf,
      depth: -24,
      bakeScale: 1,
      maxChunkWidth: 1024,
    },
    (farGfx) => {
      // Distant cranes in silhouette
      for (let gx = 90; gx < farSpanW; gx += 320) {
        const hash = Math.abs(gx * 11 + 5);
        const topY = 178 + (hash % 55);
        const mastW = 14;
        const armLeft = 58;
        const armRight = 142 + (hash % 36);

        // Crane lattice mast
        farGfx.fillStyle(0x3a5d7c, 0.9);
        farGfx.fillRect(gx - mastW / 2, topY, mastW, GAME_HEIGHT + 160 - topY);
        farGfx.lineStyle(2, 0x5c85a8, 0.72);
        for (let y = topY + 6; y < GAME_HEIGHT + 120; y += 18) {
          farGfx.lineBetween(gx - 6, y, gx + 6, y + 16);
          farGfx.lineBetween(gx + 6, y, gx - 6, y + 16);
        }

        // Top jib arm & counterweight
        farGfx.fillStyle(0x2e4e6b, 0.94);
        farGfx.fillRect(gx - armLeft, topY, armLeft + armRight, 9);
        farGfx.fillRect(gx - armLeft, topY + 7, 22, 13);
        farGfx.fillTriangle(gx - 8, topY, gx, topY - 24, gx + 8, topY);
        // Guy cables
        farGfx.lineStyle(1.6, 0x2a4863, 0.85);
        farGfx.lineBetween(gx, topY - 22, gx - armLeft + 6, topY);
        farGfx.lineBetween(gx, topY - 22, gx + armRight - 14, topY);
        // Trolley & hanging hook
        const hookX = gx + armRight * 0.65;
        farGfx.fillStyle(0xe89948, 0.85);
        farGfx.fillRect(hookX - 6, topY + 8, 12, 7);
        farGfx.lineStyle(1.6, 0x263f57, 0.85);
        farGfx.lineBetween(hookX, topY + 15, hookX, topY + 76);
        farGfx.fillRect(hookX - 4, topY + 74, 8, 8);
      }

      // Distant pitched roofs & apartment blocks
      for (let bx = -16; bx < farSpanW; bx += 96) {
        const hash = Math.abs(bx * 19 + 29);
        const bw = 72 + (hash % 40);
        const bh = 145 + ((hash * 5) % 130);
        const by = GAME_HEIGHT - bh + 95;
        const bodyCol = hash % 2 === 0 ? 0x3b5873 : 0x476580;

        farGfx.fillStyle(bodyCol, 0.95);
        farGfx.fillRect(bx, by, bw, bh + 120);
        // Pitched terracotta-tinted silhouette roof
        farGfx.fillStyle(0x5c474a, 0.92);
        farGfx.fillTriangle(bx - 5, by, bx + bw / 2, by - 24, bx + bw + 5, by);

        // Subtle warm windows
        for (let wy = by + 18; wy < GAME_HEIGHT + 70; wy += 24) {
          for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
            if ((wx + wy + hash) % 3 === 0) {
              farGfx.fillStyle(0xffe19c, 0.45);
              farGfx.fillRect(wx, wy, 7, 10);
            }
          }
        }
      }
    },
  );

  // Warm sunlit haze band between far and mid layers
  const mistMidSf = 0.24;
  const mistMidOff = computeParallaxOffset(mistMidSf);
  const mistMidW = Math.ceil(GAME_WIDTH + maxScrollX * mistMidSf + 260);
  createBakedGradientBand(scene, {
    x: mistMidOff.x,
    y: mistMidOff.y + GAME_HEIGHT - 255,
    width: mistMidW,
    height: 380,
    scrollFactor: mistMidSf,
    depth: -21,
    drawStrip: (mistGfx, w) => {
      mistGfx.fillGradientStyle(0xffd296, 0xffd296, 0xd48e59, 0xd48e59, 0, 0, 0.34, 0.34);
      mistGfx.fillRect(0, 0, w, 380);
    },
  });

  // --- LAYER 4 (depth -18, sf 0.38): Case in ristrutturazione & impalcature ---
  const midSf = 0.38;
  const midOff = computeParallaxOffset(midSf);
  const midSpanW = Math.ceil(GAME_WIDTH + maxScrollX * midSf + 320);

  bakeGraphicsLayer(
    scene,
    {
      minX: -12,
      maxX: midSpanW + 140,
      originY: 220,
      height: GAME_HEIGHT + 250 - 220,
      offsetX: midOff.x,
      offsetY: midOff.y,
      scrollFactor: midSf,
      depth: -18,
      bakeScale: 1,
      maxChunkWidth: 1024,
    },
    (midGfx) => {
      for (let bx = 8; bx < midSpanW; bx += 168) {
        const hash = Math.abs(bx * 13 + 7);
        const bw = 118 + (hash % 40);
        const bh = 170 + ((hash * 7) % 120);
        const by = GAME_HEIGHT - bh + 128;

        // Warm brick/stucco house under renovation
        const wallCol = hash % 2 === 0 ? 0x6b453b : 0x5c4b47;
        midGfx.fillStyle(wallCol, 0.98);
        midGfx.fillRect(bx, by, bw, bh + 160);

        // Pitched gable roof with chimney
        midGfx.fillStyle(0x8c422c, 1);
        midGfx.fillTriangle(bx - 8, by + 2, bx + bw / 2, by - 32, bx + bw + 8, by + 2);
        midGfx.fillStyle(0x52312a, 1);
        midGfx.fillRect(bx + bw - 30, by - 34, 14, 24);

        // Bright new windows
        for (let wy = by + 22; wy < GAME_HEIGHT + 110; wy += 34) {
          for (let wx = bx + 16; wx < bx + bw - 24; wx += 30) {
            const lit = (wx + wy + hash) % 3 !== 0;
            midGfx.fillStyle(0xeae3d5, 0.9);
            midGfx.fillRect(wx - 2, wy - 2, 18, 22);
            if (lit) {
              midGfx.fillStyle(0xffe18a, 0.88);
              midGfx.fillRect(wx, wy, 14, 18);
              midGfx.fillStyle(0xffffff, 0.55);
              midGfx.fillRect(wx + 2, wy + 2, 5, 7);
            } else {
              midGfx.fillStyle(0x5684ab, 0.8);
              midGfx.fillRect(wx, wy, 14, 18);
            }
          }
        }

        // Exterior metal scaffolding grid on every second building
        if (hash % 2 === 0) {
          midGfx.lineStyle(2.2, 0xc7d7e6, 0.72);
          for (let sx = bx - 6; sx <= bx + bw + 6; sx += 38) {
            midGfx.lineBetween(sx, by - 8, sx, GAME_HEIGHT + 130);
          }
          for (let sy = by + 10; sy < GAME_HEIGHT + 120; sy += 38) {
            midGfx.lineBetween(bx - 8, sy, bx + bw + 8, sy);
            midGfx.fillStyle(0xd99b52, 0.85);
            midGfx.fillRect(bx - 6, sy - 3, bw + 12, 4);
          }
          // Diagonal cross-braces
          midGfx.lineStyle(1.4, 0x9bb2c7, 0.55);
          for (let sy = by + 10; sy < GAME_HEIGHT + 80; sy += 38) {
            midGfx.lineBetween(bx - 6, sy, bx + 32, sy + 38);
            midGfx.lineBetween(bx + 32, sy, bx - 6, sy + 38);
          }
        }
      }
    },
  );

  // --- LAYER 5 (depth -14, sf 0.56): Foschia calda da cantiere + sbuffi ---
  const nearMistSf = 0.56;
  const nearMistOff = computeParallaxOffset(nearMistSf);
  const nearMistW = Math.ceil(GAME_WIDTH + maxScrollX * nearMistSf + 300);

  createBakedGradientBand(scene, {
    x: nearMistOff.x,
    y: nearMistOff.y + GAME_HEIGHT - 155,
    width: nearMistW,
    height: 300,
    scrollFactor: nearMistSf,
    depth: -14,
    drawStrip: (lowMist, w) => {
      lowMist.fillGradientStyle(0xffe0a8, 0xffe0a8, 0x9c623c, 0x9c623c, 0, 0, 0.24, 0.24);
      lowMist.fillRect(0, 0, w, 300);
    },
  });

  const wispSpacing = 500;
  for (let wx = 120; wx < nearMistW; wx += wispSpacing) {
    const wy = GAME_HEIGHT - 62 + ((wx * 7) % 80);
    const wisp = scene.add
      .image(nearMistOff.x + wx, nearMistOff.y + wy, FX_TEXTURES.MIST_WISP)
      .setTint(0xffdca3)
      .setAlpha(0.16)
      .setScale(1.55 + ((wx / wispSpacing) % 2) * 0.4, 1.05)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScrollFactor(nearMistSf)
      .setDepth(-13);
    scene.tweens.add({
      targets: wisp,
      x: wisp.x + 42,
      alpha: 0.07,
      duration: 5200 + (wx % 1600),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }
}
