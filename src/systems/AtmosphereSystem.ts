import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/core/Constants';

export const FX_TEXTURES = {
  GLOW_SOFT: 'fx_glow_soft',
  LIGHT_CONE: 'fx_light_cone',
  MIST_WISP: 'fx_mist_wisp',
  DUST_PUFF: 'fx_dust_puff',
  SPARK_4PT: 'fx_spark_4pt',
  MOTE: 'fx_mote',
} as const;

/**
 * Genera una sola volta le micro-texture procedurali morbide (gradienti radiali, coni luce,
 * particelle leggere) così da mantenere 60 fps fluidi anche su iPhone Safari senza shader pesanti.
 */
export function ensureAtmosphereTextures(scene: Phaser.Scene): void {
  const textures = scene.textures;

  if (!textures.exists(FX_TEXTURES.GLOW_SOFT)) {
    const tex = textures.createCanvas(FX_TEXTURES.GLOW_SOFT, 128, 128);
    if (tex) {
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.32, 'rgba(255,255,255,0.52)');
      grad.addColorStop(0.68, 'rgba(255,255,255,0.14)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      tex.refresh();
    }
  }

  if (!textures.exists(FX_TEXTURES.LIGHT_CONE)) {
    const tex = textures.createCanvas(FX_TEXTURES.LIGHT_CONE, 96, 128);
    if (tex) {
      const ctx = tex.getContext();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(64, 0);
      ctx.lineTo(94, 128);
      ctx.lineTo(2, 128);
      ctx.closePath();
      ctx.clip();

      const grad = ctx.createLinearGradient(48, 0, 48, 128);
      grad.addColorStop(0, 'rgba(255,232,165,0.85)');
      grad.addColorStop(0.45, 'rgba(255,196,102,0.34)');
      grad.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 96, 128);
      ctx.restore();
      tex.refresh();
    }
  }

  if (!textures.exists(FX_TEXTURES.MIST_WISP)) {
    const tex = textures.createCanvas(FX_TEXTURES.MIST_WISP, 256, 96);
    if (tex) {
      const ctx = tex.getContext();
      const drawPuff = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
        g.addColorStop(0, `rgba(255,255,255,${alpha})`);
        g.addColorStop(0.6, `rgba(255,255,255,${alpha * 0.4})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawPuff(84, 52, 74, 34, 0.52);
      drawPuff(146, 44, 86, 38, 0.58);
      drawPuff(194, 56, 56, 28, 0.42);
      tex.refresh();
    }
  }

  if (!textures.exists(FX_TEXTURES.DUST_PUFF)) {
    const tex = textures.createCanvas(FX_TEXTURES.DUST_PUFF, 24, 24);
    if (tex) {
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.55, 'rgba(230,224,255,0.55)');
      grad.addColorStop(1, 'rgba(210,205,245,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 24, 24);
      tex.refresh();
    }
  }

  if (!textures.exists(FX_TEXTURES.SPARK_4PT)) {
    const tex = textures.createCanvas(FX_TEXTURES.SPARK_4PT, 24, 24);
    if (tex) {
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.4, 'rgba(255,255,255,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 24, 24);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(12, 1);
      ctx.lineTo(14.5, 9.5);
      ctx.lineTo(23, 12);
      ctx.lineTo(14.5, 14.5);
      ctx.lineTo(12, 23);
      ctx.lineTo(9.5, 14.5);
      ctx.lineTo(1, 12);
      ctx.lineTo(9.5, 9.5);
      ctx.closePath();
      ctx.fill();
      tex.refresh();
    }
  }

  if (!textures.exists(FX_TEXTURES.MOTE)) {
    const tex = textures.createCanvas(FX_TEXTURES.MOTE, 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(8, 8, 0.5, 8, 8, 7.5);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.5)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 16);
      tex.refresh();
    }
  }
}

export interface GlowPulseOptions {
  scaleTo?: number;
  alphaTo?: number;
  duration?: number;
}

/**
 * Gestisce l'atmosfera HD-2D leggera (aloni additivi morbidi, coni di luce finestre,
 * pulviscolo notturno e burst particellari poolati) progettata per 60 fps su desktop e iPhone Safari.
 */
export class AtmosphereSystem {
  private readonly scene: Phaser.Scene;
  private dustEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private moteEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    ensureAtmosphereTextures(scene);

    // Pooled one-shot dust emitter (passi, salti, atterraggi)
    this.dustEmitter = scene.add
      .particles(0, 0, FX_TEXTURES.DUST_PUFF, {
        emitting: false,
        lifespan: { min: 200, max: 360 },
        scale: { start: 0.5, end: 0.08 },
        alpha: { start: 0.65, end: 0 },
        gravityY: -35,
        tint: [0xe6e0ff, 0xc7c2eb, 0x9ea8d6],
      })
      .setDepth(19);

    // Pooled one-shot additive sparkle emitter (monete, souvenir, abilità, impatti)
    this.sparkEmitter = scene.add
      .particles(0, 0, FX_TEXTURES.SPARK_4PT, {
        emitting: false,
        lifespan: { min: 240, max: 460 },
        scale: { start: 0.65, end: 0 },
        alpha: { start: 0.95, end: 0 },
        rotate: { min: 0, max: 180 },
        blendMode: 'ADD',
      })
      .setDepth(24);
  }

  /**
   * Crea un alone di luce morbida (blend ADD) estremamente economico lato GPU.
   */
  addSoftGlow(
    x: number,
    y: number,
    radius: number,
    color: number,
    alpha: number,
    depth: number,
    pulse?: GlowPulseOptions,
  ): Phaser.GameObjects.Image {
    const scale = (radius * 2) / 128;
    const glow = this.scene.add
      .image(x, y, FX_TEXTURES.GLOW_SOFT)
      .setTint(color)
      .setAlpha(alpha)
      .setScale(scale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth);

    if (pulse) {
      this.scene.tweens.add({
        targets: glow,
        scale: scale * (pulse.scaleTo ?? 1.15),
        alpha: pulse.alphaTo ?? alpha * 0.55,
        duration: pulse.duration ?? 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
    return glow;
  }

  /**
   * Proietta un morbido fascio caldo obliquo sotto una finestra illuminata (come nel mockup 1-1).
   */
  addWindowLightCone(
    x: number,
    y: number,
    flipX = false,
    alpha = 0.14,
    depth = 3,
  ): Phaser.GameObjects.Image {
    const cone = this.scene.add
      .image(x + (flipX ? -6 : 6), y + 4, FX_TEXTURES.LIGHT_CONE)
      .setOrigin(0.5, 0)
      .setScale(0.65, 0.7)
      .setAngle(flipX ? 18 : -18)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth);
    return cone;
  }

  /**
   * Pulviscolo atmosferico leggero nell'aria, tematizzato per mondo (max ~24 particelle attive).
   */
  startAmbientMotes(worldId: number): void {
    if (this.moteEmitter) return;
    const offsetX = (GAME_WIDTH * (RENDER_SCALE - 1)) / 2;
    const offsetY = (GAME_HEIGHT * (RENDER_SCALE - 1)) / 2;

    const isTuscany = worldId === 2;
    const isConstruction = worldId === 3;
    const emitZone = new Phaser.Geom.Rectangle(0, 20, GAME_WIDTH, GAME_HEIGHT - 30);
    this.moteEmitter = this.scene.add
      .particles(offsetX, offsetY, FX_TEXTURES.MOTE, {
        emitZone: { type: 'random', source: emitZone } as Phaser.Types.GameObjects.Particles.EmitZoneData,
        frequency: isTuscany || isConstruction ? 200 : 240,
        quantity: 1,
        maxParticles: isTuscany || isConstruction ? 26 : 24,
        lifespan: { min: 4200, max: 6800 },
        speedX: isConstruction
          ? { min: -14, max: 18 }
          : isTuscany
            ? { min: -18, max: 10 }
            : { min: -12, max: 14 },
        speedY: isConstruction
          ? { min: -12, max: 8 }
          : isTuscany
            ? { min: -10, max: 6 }
            : { min: -14, max: -4 },
        scale: isTuscany || isConstruction ? { start: 0.28, end: 0.56 } : { start: 0.25, end: 0.52 },
        alpha: isTuscany || isConstruction ? [0, 0.44, 0.32, 0] : [0, 0.38, 0.3, 0],
        tint: isConstruction
          ? [0xfff4d6, 0xffcc80, 0x9be7ff, 0xffe4b8]
          : isTuscany
            ? [0xfff2b2, 0xffd166, 0xffad52, 0xffcf87]
            : [0xffe599, 0x8ce8ff, 0xd9c7ff, 0xff9ce8],
        blendMode: 'ADD',
      })
      .setScrollFactor(0)
      .setDepth(17);

    // Pre-warm iniziale così l'atmosfera è viva dal primo frame
    this.moteEmitter.fastForward(3000, 120);
  }

  /**
   * Wrapper retrocompatibile per il pulviscolo notturno del Mondo 1.
   */
  startNocturnalMotes(): void {
    this.startAmbientMotes(1);
  }

  emitWindDoubleJump(x: number, y: number): void {
    this.dustEmitter.setConfig({
      emitting: false,
      lifespan: { min: 220, max: 380 },
      speedX: { min: -85, max: 85 },
      speedY: { min: 10, max: 52 },
      gravityY: -20,
      scale: { start: 0.62, end: 0.08 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xe6fffc, 0x8bf5ec, 0xffffff],
    });
    this.dustEmitter.explode(8, x, y);

    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 200, max: 360 },
      speed: { min: 40, max: 120 },
      angle: { min: 15, max: 165 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0x7bf1e8, 0xffffff, 0xffe89e],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(6, x, y);
  }

  emitFootstepDust(x: number, y: number, moveDirX: number): void {
    const backDir = moveDirX >= 0 ? -1 : 1;
    this.dustEmitter.setConfig({
      emitting: false,
      lifespan: { min: 170, max: 280 },
      speedX: { min: backDir * 14, max: backDir * 44 },
      speedY: { min: -28, max: -8 },
      gravityY: -35,
      scale: { start: 0.36, end: 0.06 },
      alpha: { start: 0.5, end: 0 },
      tint: [0xd9d4f2, 0xb8b2db],
    });
    this.dustEmitter.explode(2, x + backDir * 6, y - 2);
  }

  emitLandingDust(x: number, y: number, strength = 1): void {
    const spread = Math.round(48 * strength);
    this.dustEmitter.setConfig({
      emitting: false,
      lifespan: { min: 220, max: 360 },
      speedX: { min: -spread, max: spread },
      speedY: { min: -42 * strength, max: -8 },
      gravityY: -35,
      scale: { start: 0.56 * Math.min(1.25, strength), end: 0.08 },
      alpha: { start: 0.72, end: 0 },
      tint: [0xede8ff, 0xc7bfe8, 0xa89ed4],
    });
    this.dustEmitter.explode(6, x, y - 2);
  }

  emitCoinSparkle(x: number, y: number): void {
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 240, max: 420 },
      speed: { min: 36, max: 110 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.58, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xfff6b8, 0xffd147, 0xffa726],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(7, x, y);
  }

  emitSouvenirBurst(x: number, y: number): void {
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 420, max: 760 },
      speed: { min: 52, max: 165 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.82, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0x6ef2ff, 0xffe478, 0xff7ad9, 0xffffff],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(16, x, y);

    const flash = this.addSoftGlow(x, y, 52, 0x6ef2ff, 0.65, 25);
    this.scene.tweens.add({
      targets: flash,
      scale: flash.scale * 2.1,
      alpha: 0,
      duration: 380,
      ease: 'Quad.Out',
      onComplete: () => flash.destroy(),
    });
  }

  emitAbilityBurst(x: number, y: number, colorHex: number): void {
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 280, max: 520 },
      speed: { min: 64, max: 175 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 0.95, end: 0 },
      tint: [colorHex, 0xffffff],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(14, x, y);
  }

  emitImpactBurst(x: number, y: number, colorHex = 0xffe066, count = 10): void {
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 180, max: 340 },
      speed: { min: 55, max: 165 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [colorHex, 0xffffff, 0xff9e66],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(count, x, y);
  }

  emitSpringLaunch(x: number, y: number): void {
    this.dustEmitter.setConfig({
      emitting: false,
      lifespan: { min: 220, max: 380 },
      speedX: { min: -75, max: 75 },
      speedY: { min: -145, max: -40 },
      gravityY: -20,
      scale: { start: 0.58, end: 0.08 },
      alpha: { start: 0.78, end: 0 },
      tint: [0xfff4b8, 0xffb3c9, 0xffffff],
    });
    this.dustEmitter.explode(7, x, y);

    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 220, max: 420 },
      speed: { min: 70, max: 195 },
      angle: { min: 215, max: 325 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffd166, 0xff5c8a, 0xffffff],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(10, x, y - 4);
  }

  emitCrumbleDebris(x: number, y: number, width: number): void {
    const count = Math.max(6, Math.min(18, Math.round(width / 16)));
    this.dustEmitter.setConfig({
      emitting: false,
      lifespan: { min: 280, max: 520 },
      speedX: { min: -48, max: 48 },
      speedY: { min: 20, max: 145 },
      gravityY: 420,
      scale: { start: 0.62, end: 0.12 },
      alpha: { start: 0.85, end: 0 },
      tint: [0xd9a875, 0xa66f46, 0x7a4e32],
    });
    for (let i = 0; i < count; i++) {
      const px = x - width / 2 + ((i + 0.5) / count) * width;
      this.dustEmitter.explode(1, px, y);
    }
  }

  /** Detriti mattoni + scintille martello per `breaker_smash` di Matteo. */
  emitBrickSmashDebris(x: number, y: number, width: number, height: number): void {
    this.dustEmitter.setConfig({
      emitting: false,
      lifespan: { min: 300, max: 560 },
      speedX: { min: -140, max: 140 },
      speedY: { min: -190, max: -30 },
      gravityY: 520,
      scale: { start: 0.78, end: 0.14 },
      alpha: { start: 0.92, end: 0 },
      tint: [0xd96b43, 0xb84828, 0xf2c299, 0x8c351c],
    });
    const puffCount = Math.max(8, Math.min(20, Math.round((width + height) / 14)));
    this.dustEmitter.explode(puffCount, x, y);

    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 200, max: 380 },
      speed: { min: 70, max: 190 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffb84d, 0xffe478, 0xffffff],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(12, x, y);
  }

  /** Scintille cianografia per il Blocco Progetto di Gloria (`blueprint_block`). */
  emitBlueprintBuild(x: number, y: number, width: number): void {
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 220, max: 420 },
      speed: { min: 40, max: 130 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.68, end: 0 },
      alpha: { start: 0.95, end: 0 },
      tint: [0x48c6ff, 0x9cf7ff, 0xffffff],
      blendMode: 'ADD',
    });
    for (let i = -1; i <= 1; i++) {
      this.sparkEmitter.explode(4, x + i * (width * 0.34), y);
    }
  }

  emitComboBurst(x: number, y: number, step: number): void {
    const count = Math.min(20, 8 + step * 3);
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 240, max: 480 },
      speed: { min: 70, max: 180 + step * 18 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.78, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: step >= 4 ? [0xfff6b8, 0xffd147, 0xff6b94, 0x7bf1e8] : [0xfff6b8, 0xffd147, 0xff9f43],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(count, x, y);
  }

  /** Lampo morbido Polaroid per la posa `matteo_photo` (Souvenir o scatto fotocamera). */
  emitPolaroidFlash(x: number, y: number): void {
    const glow = this.addSoftGlow(x, y - 6, 48, 0xfff8dc, 0.78, 27);
    this.scene.tweens.add({
      targets: glow,
      scale: glow.scale * 2.15,
      alpha: 0,
      duration: 240,
      ease: 'Quad.Out',
      onComplete: () => glow.destroy(),
    });
    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 180, max: 340 },
      speed: { min: 45, max: 120 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.65, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffffff, 0xfff3b0, 0x7bf1e8],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(8, x, y - 6);
  }

  /** Fascio orizzontale del power-up Flash Fotocamera davanti al personaggio. */
  emitCameraFlashBeam(x: number, y: number, facing: 1 | -1, rangeX: number, halfHeight: number): void {
    this.emitPolaroidFlash(x + facing * 14, y);
    const startX = x + facing * 12;
    const endX = startX + facing * rangeX;
    const beam = this.scene.add.graphics().setDepth(26);
    beam.fillStyle(0xfffbe0, 0.72);
    beam.fillPoints(
      [
        new Phaser.Geom.Point(startX, y - 14),
        new Phaser.Geom.Point(endX, y - halfHeight),
        new Phaser.Geom.Point(endX, y + halfHeight),
        new Phaser.Geom.Point(startX, y + 14),
      ],
      true,
    );
    beam.lineStyle(3, 0xffffff, 0.95);
    beam.lineBetween(startX, y - 14, endX, y - halfHeight);
    beam.lineBetween(startX, y + 14, endX, y + halfHeight);
    beam.setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: beam,
      alpha: 0,
      duration: 240,
      ease: 'Quad.Out',
      onComplete: () => beam.destroy(),
    });

    this.sparkEmitter.setConfig({
      emitting: false,
      lifespan: { min: 180, max: 340 },
      speed: { min: 110, max: 260 },
      angle: facing === 1 ? { min: -24, max: 24 } : { min: 156, max: 204 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffffff, 0xfff3b0, 0xffd166],
      blendMode: 'ADD',
    });
    this.sparkEmitter.explode(14, startX, y);
  }

  destroy(): void {
    this.dustEmitter.destroy();
    this.sparkEmitter.destroy();
    this.moteEmitter?.destroy();
    this.moteEmitter = null;
  }
}
