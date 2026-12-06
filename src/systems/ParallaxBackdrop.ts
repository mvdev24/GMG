import Phaser from 'phaser';
import { computeParallaxOffset, GAME_HEIGHT, GAME_WIDTH } from '@/core/Constants';
import type { LevelDefinition } from '@/data/types';
import { ensureAtmosphereTextures, FX_TEXTURES } from '@/systems/AtmosphereSystem';

/**
 * Costruisce il fondale HD-2D a 5 strati in parallasse per il mondo corrente.
 * Progettato per estendersi facilmente per i Mondi 2–8 tramite `levelDef.worldId`.
 */
export function buildParallaxBackdrop(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  ensureAtmosphereTextures(scene);
  if (levelDef.worldId === 2) {
    buildWorld2TuscanyParallax(scene, levelDef);
    return;
  }
  buildWorld1NocturnalParallax(scene, levelDef);
}

function buildWorld1NocturnalParallax(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  const maxScrollX = Math.max(0, levelDef.width - GAME_WIDTH);

  // --- LAYER 1 (depth -30, sf 0): Cielo notturno multi-banda ---
  const skyOff = computeParallaxOffset(0);
  const sky = scene.add
    .graphics()
    .setPosition(skyOff.x, skyOff.y)
    .setScrollFactor(0)
    .setDepth(-30);
  // Banda superiore profonda -> fascia intermedia -> orizzonte blu-ottanio morbido
  sky.fillGradientStyle(
    levelDef.skyColors.top,
    levelDef.skyColors.top,
    0x13274a,
    0x13274a,
    1,
  );
  sky.fillRect(0, 0, GAME_WIDTH, Math.round(GAME_HEIGHT * 0.56));
  sky.fillGradientStyle(
    0x13274a,
    0x13274a,
    levelDef.skyColors.bottom,
    levelDef.skyColors.bottom,
    1,
  );
  sky.fillRect(0, Math.round(GAME_HEIGHT * 0.56), GAME_WIDTH, Math.round(GAME_HEIGHT * 0.44) + 2);

  // --- LAYER 2 (depth -28, sf 0.05): Cielo stellato + Luna crescente luminosa ---
  const starSf = 0.05;
  const starOff = computeParallaxOffset(starSf);
  const starSpanW = Math.ceil(GAME_WIDTH + maxScrollX * starSf + 160);

  const starsGfx = scene.add
    .graphics()
    .setPosition(starOff.x, starOff.y)
    .setScrollFactor(starSf)
    .setDepth(-28);

  // Luna crescente azzurro-ghiaccio (come in style-test-level-1-1.jpg)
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

  // 14 stelle eroine con scintillio lento (leggerissimo)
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

  // --- LAYER 3 (depth -24, sf 0.16): Skyline lontano + foschia blu-ottanio ---
  const farSf = 0.16;
  const farOff = computeParallaxOffset(farSf);
  const farSpanW = Math.ceil(GAME_WIDTH + maxScrollX * farSf + 240);

  const farGfx = scene.add
    .graphics()
    .setPosition(farOff.x, farOff.y)
    .setScrollFactor(farSf)
    .setDepth(-24);

  for (let bx = -20; bx < farSpanW; bx += 78) {
    const hash = Math.abs(bx * 17 + 31);
    const bw = 64 + (hash % 42);
    const bh = 165 + ((hash * 7) % 175);
    const by = GAME_HEIGHT - bh + 95;
    const shade = hash % 2 === 0 ? 0x122645 : 0x172f54;

    farGfx.fillStyle(shade, 0.96);
    farGfx.fillRect(bx, by, bw, bh + 120);

    // Sommità a gradoni / guglie + luce rossa aerea
    if (hash % 3 === 0) {
      const capW = Math.round(bw * 0.54);
      const capX = bx + Math.round((bw - capW) / 2);
      farGfx.fillRect(capX, by - 18, capW, 18);
      farGfx.fillRect(capX + Math.round(capW / 2) - 1, by - 40, 2.5, 24);
      farGfx.fillStyle(0xff4d79, 0.78);
      farGfx.fillCircle(capX + Math.round(capW / 2), by - 41, 2);
    } else if (hash % 4 === 1) {
      // Serbatoio idrico silhouette
      farGfx.fillRect(bx + 14, by - 16, 16, 12);
      farGfx.fillRect(bx + 17, by - 4, 2, 4);
      farGfx.fillRect(bx + 25, by - 4, 2, 4);
    }

    // Finestre lontane calde puntiformi
    for (let wy = by + 16; wy < GAME_HEIGHT + 90; wy += 19) {
      for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
        if ((wx * 3 + wy * 5 + bx) % 7 === 0) {
          farGfx.fillStyle(0xffc966, 0.42);
          farGfx.fillRect(wx, wy, 4.5, 6.5);
        }
      }
    }
  }

  // Fascia di foschia notturna morbida tra skyline lontano e palazzi intermedi
  const mistMidSf = 0.24;
  const mistMidOff = computeParallaxOffset(mistMidSf);
  const mistMidW = Math.ceil(GAME_WIDTH + maxScrollX * mistMidSf + 240);
  const mistGfx = scene.add
    .graphics()
    .setPosition(mistMidOff.x, mistMidOff.y)
    .setScrollFactor(mistMidSf)
    .setDepth(-21);
  mistGfx.fillGradientStyle(0x2a5c8a, 0x2a5c8a, 0x19375c, 0x19375c, 0, 0, 0.46, 0.46);
  mistGfx.fillRect(0, GAME_HEIGHT - 260, mistMidW, 380);

  // --- LAYER 4 (depth -18, sf 0.42): Palazzi intermedi con finestre calde, antenne e fili stesi ---
  const midSf = 0.42;
  const midOff = computeParallaxOffset(midSf);
  const midSpanW = Math.ceil(GAME_WIDTH + maxScrollX * midSf + 300);

  const midGfx = scene.add
    .graphics()
    .setPosition(midOff.x, midOff.y)
    .setScrollFactor(midSf)
    .setDepth(-18);

  const midBuildings: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (let bx = 10; bx < midSpanW; bx += 156) {
    const hash = Math.abs(bx * 13 + 7);
    const bw = 112 + (hash % 42);
    const bh = 180 + ((hash * 5) % 135);
    const by = GAME_HEIGHT - bh + 128;
    midBuildings.push({ x: bx, y: by, w: bw, h: bh });

    // Corpo palazzo viola-indaco notturno (palette style-test-level-1-1.jpg)
    const bodyCol = hash % 2 === 0 ? 0x1d1d42 : 0x241e47;
    midGfx.fillStyle(bodyCol, 0.98);
    midGfx.fillRect(bx, by, bw, bh + 160);

    // Cornicione superiore con luce lunare + ombra sotto
    midGfx.fillStyle(0x4a467d, 0.85);
    midGfx.fillRect(bx - 2, by, bw + 4, 4.5);
    midGfx.fillStyle(0x111026, 0.8);
    midGfx.fillRect(bx, by + 4.5, bw, 4);

    // Dettagli sul tetto: casotto scale / camino / antenna TV
    if (hash % 3 === 0) {
      midGfx.fillStyle(0x191838, 1);
      midGfx.fillRect(bx + 18, by - 22, 34, 22);
      midGfx.fillStyle(0x454175, 0.75);
      midGfx.fillRect(bx + 16, by - 23, 38, 3);
    }
    // Antenna TV a treppiede
    const antX = bx + bw - 30;
    midGfx.fillStyle(0x3a4973, 1);
    midGfx.fillRect(antX, by - 32, 2.5, 32);
    midGfx.fillRect(antX - 10, by - 24, 22, 2.2);
    midGfx.fillRect(antX - 6, by - 16, 14, 2);
    midGfx.fillStyle(0xff5288, 0.9);
    midGfx.fillCircle(antX + 1.2, by - 33, 2);

    // Camino piccolo
    midGfx.fillStyle(0x171533, 1);
    midGfx.fillRect(bx + 10, by - 14, 10, 14);
    midGfx.fillStyle(0x433d70, 0.8);
    midGfx.fillRect(bx + 8, by - 16, 14, 3);

    // Finestre calde con bagliore morbido & finestre spente
    for (let wy = by + 22; wy < GAME_HEIGHT + 130; wy += 30) {
      for (let wx = bx + 16; wx < bx + bw - 22; wx += 26) {
        const lit = (wx * 3 + wy * 7 + hash) % 4 === 0;
        if (lit) {
          // Alone caldo morbido
          midGfx.fillStyle(0xffb84d, 0.14);
          midGfx.fillRect(wx - 4, wy - 4, 20, 24);
          midGfx.fillStyle(0xffcf6e, 0.86);
          midGfx.fillRect(wx, wy, 12, 16);
          midGfx.fillStyle(0xfff4bd, 0.75);
          midGfx.fillRect(wx + 2, wy + 2, 8, 6);
          // Traversa centrale finestra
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

  // Fili stesi / cavi catenari tra palazzi intermedi adiacenti (dettaglio iconico del mockup!)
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

    // Catenaria approssimata a 6 segmenti
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const px0 = Phaser.Math.Linear(x1, x2, t0);
      const px1 = Phaser.Math.Linear(x1, x2, t1);
      const py0 = Phaser.Math.Linear(y1, y2, t0) + Math.sin(t0 * Math.PI) * sag;
      const py1 = Phaser.Math.Linear(y1, y2, t1) + Math.sin(t1 * Math.PI) * sag;
      midGfx.lineBetween(px0, py0, px1, py1);

      // Piccoli panni stesi silhouette
      if (s >= 1 && s <= 4) {
        midGfx.fillStyle(0x161936, 0.92);
        midGfx.fillRect(px0 + 1, py0 + 1, 5, s % 2 === 0 ? 8 : 6);
      }
    }
  }

  // --- LAYER 5 (depth -14, sf 0.58): Foschia bassa morbida + sbuffi di nebbia che fluttuano ---
  const nearMistSf = 0.58;
  const nearMistOff = computeParallaxOffset(nearMistSf);
  const nearMistW = Math.ceil(GAME_WIDTH + maxScrollX * nearMistSf + 300);

  const lowMist = scene.add
    .graphics()
    .setPosition(nearMistOff.x, nearMistOff.y)
    .setScrollFactor(nearMistSf)
    .setDepth(-14);
  lowMist.fillGradientStyle(0x2d6494, 0x2d6494, 0x142947, 0x142947, 0, 0, 0.34, 0.34);
  lowMist.fillRect(0, GAME_HEIGHT - 165, nearMistW, 300);

  // Nuvole di foschia morbide distribuite lungo il livello (poche sprite -> 60 fps garantiti)
  const wispSpacing = 440;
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
 * Parallasse HD-2D a 5 strati allineata a RENDER_SCALE = 2:
 *  1. Cielo multi-banda viola-prugna -> arancio -> oro caldo + sole al tramonto
 *  2. Nubi lunghe pesca/dorate e fascia luminosa d'orizzonte
 *  3. Colline toscane lontane con borghi/casali e campanili in silhouette
 *  4. Colline intermedie terra di Siena/oliva con filari di cipressi e casali dalle finestre calde
 *  5. Foschia dorata morbida e sbuffi caldi animati
 */
function buildWorld2TuscanyParallax(scene: Phaser.Scene, levelDef: LevelDefinition): void {
  const maxScrollX = Math.max(0, levelDef.width - GAME_WIDTH);

  // --- LAYER 1 (depth -30, sf 0): Cielo tramonto dorato multi-banda ---
  const skyOff = computeParallaxOffset(0);
  const sky = scene.add
    .graphics()
    .setPosition(skyOff.x, skyOff.y)
    .setScrollFactor(0)
    .setDepth(-30);

  // Banda alta: viola tramonto -> corallo-arancio -> oro luminoso
  const band1H = Math.round(GAME_HEIGHT * 0.34);
  const band2H = Math.round(GAME_HEIGHT * 0.34);
  const band3H = GAME_HEIGHT - band1H - band2H + 2;

  sky.fillGradientStyle(
    levelDef.skyColors.top,
    levelDef.skyColors.top,
    0x8a3d52,
    0x8a3d52,
    1,
  );
  sky.fillRect(0, 0, GAME_WIDTH, band1H);

  sky.fillGradientStyle(0x8a3d52, 0x8a3d52, 0xd9733d, 0xd9733d, 1);
  sky.fillRect(0, band1H, GAME_WIDTH, band2H);

  sky.fillGradientStyle(
    0xd9733d,
    0xd9733d,
    levelDef.skyColors.bottom,
    levelDef.skyColors.bottom,
    1,
  );
  sky.fillRect(0, band1H + band2H, GAME_WIDTH, band3H);

  // --- LAYER 2 (depth -28, sf 0.05): Sole dorato al tramonto + nubi lunghe ---
  const sunSf = 0.05;
  const sunOff = computeParallaxOffset(sunSf);
  const sunSpanW = Math.ceil(GAME_WIDTH + maxScrollX * sunSf + 180);

  const sunX = 685;
  const sunY = 178;

  // Doppio alone morbido additivo del sole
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

  const skyDetails = scene.add
    .graphics()
    .setPosition(sunOff.x, sunOff.y)
    .setScrollFactor(sunSf)
    .setDepth(-28);

  // Disco solare caldo
  skyDetails.fillStyle(0xffde82, 0.34);
  skyDetails.fillCircle(sunX, sunY, 58);
  skyDetails.fillStyle(0xfff3c4, 0.96);
  skyDetails.fillCircle(sunX, sunY, 39);

  // Prime stelle tenui nella parte alta viola del cielo
  for (let i = 0; i < 36; i++) {
    const sx = (i * 211 + 43) % sunSpanW;
    const sy = (i * 53 + 14) % 125;
    skyDetails.fillStyle(0xfff0cc, i % 3 === 0 ? 0.55 : 0.32);
    skyDetails.fillRect(sx, sy, 2, 2);
  }

  // Nubi lunghe del tramonto tinte di pesca/oro
  for (let cx = 40; cx < sunSpanW; cx += 210) {
    const cy = 78 + ((cx * 7) % 105);
    const cw = 110 + ((cx * 3) % 80);
    skyDetails.fillStyle(0xff9e66, 0.28);
    skyDetails.fillRoundedRect(cx, cy, cw, 16, 8);
    skyDetails.fillStyle(0xffdf99, 0.34);
    skyDetails.fillRoundedRect(cx + 16, cy + 5, cw * 0.72, 9, 4.5);
  }

  // --- LAYER 3 (depth -24, sf 0.16): Colline toscane lontane + borghi/casali sulla cresta ---
  const farSf = 0.16;
  const farOff = computeParallaxOffset(farSf);
  const farSpanW = Math.ceil(GAME_WIDTH + maxScrollX * farSf + 260);

  const farHills = scene.add
    .graphics()
    .setPosition(farOff.x, farOff.y)
    .setScrollFactor(farSf)
    .setDepth(-24);

  const sampleFarHillY = (x: number): number =>
    GAME_HEIGHT -
    185 +
    Math.sin(x * 0.0042) * 44 +
    Math.cos(x * 0.0085 + 1.1) * 18;

  // Catena collinare lontana in malva-tramonto
  farHills.fillStyle(0x6b3a4f, 0.95);
  farHills.beginPath();
  farHills.moveTo(-20, GAME_HEIGHT + 160);
  for (let x = -20; x <= farSpanW; x += 24) {
    farHills.lineTo(x, sampleFarHillY(x));
  }
  farHills.lineTo(farSpanW, GAME_HEIGHT + 160);
  farHills.closePath();
  farHills.fillPath();

  // Casali e campanili lontani sulle sommità
  for (let vx = 140; vx < farSpanW - 80; vx += 310) {
    const vy = sampleFarHillY(vx);
    // Piccolo borgo / casale
    farHills.fillStyle(0x522a3e, 0.98);
    farHills.fillRect(vx - 18, vy - 18, 36, 22);
    farHills.fillTriangle(vx - 21, vy - 18, vx, vy - 29, vx + 21, vy - 18);
    // Torretta / campanile sul borgo alternato
    if (Math.floor(vx / 310) % 2 === 0) {
      farHills.fillRect(vx + 18, vy - 34, 10, 38);
      farHills.fillTriangle(vx + 16, vy - 34, vx + 23, vy - 44, vx + 30, vy - 34);
    }
    // Finestrella calda minuscola
    farHills.fillStyle(0xffd275, 0.6);
    farHills.fillRect(vx - 6, vy - 12, 4, 5);
    farHills.fillRect(vx + 4, vy - 12, 4, 5);

    // Coppia di cipressi lontani accanto al casale
    drawCypressSilhouette(farHills, vx - 30, vy + 2, 26, 7, 0x452236);
    drawCypressSilhouette(farHills, vx - 40, vy + 4, 22, 6, 0x452236);
  }

  // Fascia di foschia dorata tra colline lontane e intermedie
  const mistMidSf = 0.24;
  const mistMidOff = computeParallaxOffset(mistMidSf);
  const mistMidW = Math.ceil(GAME_WIDTH + maxScrollX * mistMidSf + 260);
  const mistGfx = scene.add
    .graphics()
    .setPosition(mistMidOff.x, mistMidOff.y)
    .setScrollFactor(mistMidSf)
    .setDepth(-21);
  mistGfx.fillGradientStyle(0xffbc6e, 0xffbc6e, 0xd46d3d, 0xd46d3d, 0, 0, 0.36, 0.36);
  mistGfx.fillRect(0, GAME_HEIGHT - 255, mistMidW, 380);

  // --- LAYER 4 (depth -18, sf 0.38): Colline intermedie + filari di cipressi + casali toscani ---
  const midSf = 0.38;
  const midOff = computeParallaxOffset(midSf);
  const midSpanW = Math.ceil(GAME_WIDTH + maxScrollX * midSf + 320);

  const midHills = scene.add
    .graphics()
    .setPosition(midOff.x, midOff.y)
    .setScrollFactor(midSf)
    .setDepth(-18);

  const sampleMidHillY = (x: number): number =>
    GAME_HEIGHT -
    108 +
    Math.sin(x * 0.0054 + 0.8) * 38 +
    Math.cos(x * 0.011) * 16;

  // Collina intermedia (oliva-bronzo al tramonto)
  midHills.fillStyle(0x523934, 0.98);
  midHills.beginPath();
  midHills.moveTo(-20, GAME_HEIGHT + 180);
  for (let x = -20; x <= midSpanW; x += 22) {
    midHills.lineTo(x, sampleMidHillY(x));
  }
  midHills.lineTo(midSpanW, GAME_HEIGHT + 180);
  midHills.closePath();
  midHills.fillPath();

  // Sottile cresta illuminata dal sole radente
  midHills.lineStyle(2.5, 0xe89b52, 0.52);
  midHills.beginPath();
  for (let x = -20; x <= midSpanW; x += 22) {
    const hy = sampleMidHillY(x);
    if (x === -20) midHills.moveTo(x, hy);
    else midHills.lineTo(x, hy);
  }
  midHills.strokePath();

  // Filari di cipressi e casali toscani in silhouette sul piano intermedio
  for (let hx = 70; hx < midSpanW - 60; hx += 250) {
    const hash = Math.abs(hx * 11 + 19);
    const hy = sampleMidHillY(hx);

    if (hash % 2 === 0) {
      // Casale toscano con tetto in terracotta e finestre calde
      const cw = 66;
      const ch = 36;
      midHills.fillStyle(0x472d2b, 1);
      midHills.fillRect(hx - cw / 2, hy - ch + 8, cw, ch + 12);
      // Tetto a due falde terracotta
      midHills.fillStyle(0x8c3b28, 1);
      midHills.fillTriangle(
        hx - cw / 2 - 6,
        hy - ch + 10,
        hx,
        hy - ch - 8,
        hx + cw / 2 + 6,
        hy - ch + 10,
      );
      // Luce dorata sulle finestre del casale
      midHills.fillStyle(0xffd26e, 0.85);
      midHills.fillRect(hx - 18, hy - 14, 9, 11);
      midHills.fillRect(hx + 9, hy - 14, 9, 11);
      midHills.fillStyle(0xffb84d, 0.18);
      midHills.fillRect(hx - 21, hy - 17, 15, 17);
      midHills.fillRect(hx + 6, hy - 17, 15, 17);

      // Cipressi attorno al casale
      drawCypressSilhouette(midHills, hx - 46, hy + 8, 52, 13, 0x262126);
      drawCypressSilhouette(midHills, hx + 48, hy + 10, 44, 11, 0x262126);
    } else {
      // Viale di 3-4 cipressi toscani iconici in silhouette
      for (let c = 0; c < 4; c++) {
        const cx = hx + c * 24;
        const cy = sampleMidHillY(cx);
        const h = 44 + ((c + hash) % 3) * 11;
        drawCypressSilhouette(midHills, cx, cy + 8, h, 12, 0x292129);
      }
    }
  }

  // --- LAYER 5 (depth -14, sf 0.56): Foschia dorata bassa + sbuffi caldi fluttuanti ---
  const nearMistSf = 0.56;
  const nearMistOff = computeParallaxOffset(nearMistSf);
  const nearMistW = Math.ceil(GAME_WIDTH + maxScrollX * nearMistSf + 300);

  const lowMist = scene.add
    .graphics()
    .setPosition(nearMistOff.x, nearMistOff.y)
    .setScrollFactor(nearMistSf)
    .setDepth(-14);
  lowMist.fillGradientStyle(0xffbe6b, 0xffbe6b, 0x6e3528, 0x6e3528, 0, 0, 0.28, 0.28);
  lowMist.fillRect(0, GAME_HEIGHT - 155, nearMistW, 300);

  const wispSpacing = 430;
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
  // Tronco
  gfx.fillStyle(0x21151a, 1);
  gfx.fillRect(x - 1.6, baseY - 10, 3.2, 12);
  // Chioma affusolata da cipresso toscano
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
