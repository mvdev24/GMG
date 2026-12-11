import Phaser from 'phaser';
import { EventBus } from '@/core/EventBus';
import type { BossData, BossKind, CharacterId } from '@/data/types';
import { AtmosphereSystem } from '@/systems/AtmosphereSystem';
import { audioSystem } from '@/systems/AudioSystem';
import {
  applyBossAbilityHit,
  applyBossStompHit,
  awakenBossFsm,
  type BossFsmState,
  type BossVariantConfig,
  createBossFsm,
  getBossVariantConfig,
  stepBossFsm,
} from './BossFsm';
import type { Player } from './Player';
import type { ProjectileSpawnConfig } from './Projectile';

export * from './BossFsm';

// ---------------------------------------------------------------------------
// Procedural HD Textures for World Boss Variants (128x128 RGBA)
// ---------------------------------------------------------------------------
function drawLockdownBufferTexture(ctx: CanvasRenderingContext2D): void {
  // Outer shadow aura
  const aura = ctx.createRadialGradient(64, 66, 12, 64, 66, 60);
  aura.addColorStop(0, 'rgba(128, 42, 224, 0.35)');
  aura.addColorStop(0.7, 'rgba(255, 59, 127, 0.16)');
  aura.addColorStop(1, 'rgba(15, 10, 30, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 128, 128);

  // Twin router/signal horns on top
  ctx.fillStyle = '#2d2354';
  ctx.strokeStyle = '#120d26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(36, 32);
  ctx.lineTo(24, 10);
  ctx.lineTo(44, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(92, 32);
  ctx.lineTo(104, 10);
  ctx.lineTo(84, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horn tips glowing crimson
  ctx.fillStyle = '#ff4d79';
  ctx.beginPath();
  ctx.arc(24, 10, 4.5, 0, Math.PI * 2);
  ctx.arc(104, 10, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Dark armored CRT / Blackout core chassis
  ctx.fillStyle = '#1d163b';
  ctx.strokeStyle = '#6c56b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, 26, 84, 78, 22);
  ctx.fill();
  ctx.stroke();

  // Inner dark screen visor
  ctx.fillStyle = '#0d091c';
  ctx.beginPath();
  ctx.roundRect(30, 34, 68, 54, 14);
  ctx.fill();

  // Segmented buffering ring in center-top
  const segCount = 8;
  for (let i = 0; i < segCount; i++) {
    const a = (i / segCount) * Math.PI * 2 - Math.PI / 2;
    const rx = 64 + Math.cos(a) * 18;
    const ry = 54 + Math.sin(a) * 14;
    ctx.fillStyle = i < 5 ? '#ff4d88' : 'rgba(130, 115, 195, 0.35)';
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Angry pixel-art eyes
  ctx.fillStyle = '#ff3864';
  ctx.fillRect(42, 56, 14, 9);
  ctx.fillRect(72, 56, 14, 9);
  ctx.fillStyle = '#fff3f8';
  ctx.fillRect(47, 58, 5, 5);
  ctx.fillRect(77, 58, 5, 5);

  // Jagged buffer waveform mouth
  ctx.strokeStyle = '#49e2ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 76);
  ctx.lineTo(50, 72);
  ctx.lineTo(58, 79);
  ctx.lineTo(66, 71);
  ctx.lineTo(74, 78);
  ctx.lineTo(84, 74);
  ctx.stroke();

  // Bottom shadow thrusters
  ctx.fillStyle = '#ff5e7e';
  ctx.fillRect(38, 104, 14, 8);
  ctx.fillRect(76, 104, 14, 8);
}

function drawTuscanSentinelTexture(ctx: CanvasRenderingContext2D): void {
  // Warm sunset golden-terracotta aura
  const aura = ctx.createRadialGradient(64, 66, 12, 64, 66, 60);
  aura.addColorStop(0, 'rgba(255, 196, 86, 0.42)');
  aura.addColorStop(0.65, 'rgba(217, 107, 56, 0.2)');
  aura.addColorStop(1, 'rgba(45, 22, 18, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 128, 128);

  // Terracotta battlement crown / merlons on top (Tuscan tower motif)
  ctx.fillStyle = '#b94e2c';
  ctx.strokeStyle = '#472115';
  ctx.lineWidth = 3;
  const merlons = [28, 54, 80];
  for (const mx of merlons) {
    ctx.beginPath();
    ctx.roundRect(mx, 12, 20, 18, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Sun-gold crest jewel in center merlon
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(64, 21, 5, 0, Math.PI * 2);
  ctx.fill();

  // Carved Tuscan limestone & sandstone monolith body
  ctx.fillStyle = '#7c6554';
  ctx.strokeStyle = '#3d281e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(20, 26, 88, 78, 18);
  ctx.fill();
  ctx.stroke();

  // Terracotta shoulder plates & gold trim
  ctx.fillStyle = '#c85a32';
  ctx.beginPath();
  ctx.roundRect(14, 38, 16, 42, 6);
  ctx.roundRect(98, 38, 16, 42, 6);
  ctx.fill();
  ctx.stroke();

  // Inner carved stone arch visor
  ctx.fillStyle = '#31211b';
  ctx.beginPath();
  ctx.roundRect(30, 36, 68, 54, 14);
  ctx.fill();
  ctx.strokeStyle = '#e5a94c';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Golden sun-dial rays above eyes
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    const angle = -Math.PI / 2 + i * 0.38;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(angle) * 11, 52 + Math.sin(angle) * 11);
    ctx.lineTo(64 + Math.cos(angle) * 18, 52 + Math.sin(angle) * 18);
    ctx.stroke();
  }

  // Fierce glowing amber eyes
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(40, 56, 16, 9);
  ctx.fillRect(72, 56, 16, 9);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(46, 58, 5, 5);
  ctx.fillRect(78, 58, 5, 5);

  // Carved stone rune mouth glowing warm gold
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 76);
  ctx.lineTo(54, 76);
  ctx.lineTo(64, 71);
  ctx.lineTo(74, 76);
  ctx.lineTo(86, 76);
  ctx.stroke();

  // Hovering terracotta-gold levitation embers at base
  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(36, 104, 16, 8);
  ctx.fillRect(76, 104, 16, 8);
  ctx.fillStyle = '#ffe599';
  ctx.fillRect(40, 106, 8, 4);
  ctx.fillRect(80, 106, 8, 4);
}

function drawRenovationForemanTexture(ctx: CanvasRenderingContext2D): void {
  // Warm construction amber + blueprint cyan outer aura
  const aura = ctx.createRadialGradient(64, 66, 12, 64, 66, 60);
  aura.addColorStop(0, 'rgba(255, 179, 71, 0.44)');
  aura.addColorStop(0.65, 'rgba(72, 198, 255, 0.2)');
  aura.addColorStop(1, 'rgba(20, 34, 52, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 128, 128);

  // Yellow safety hard-hat dome on top
  ctx.fillStyle = '#f6b93b';
  ctx.strokeStyle = '#3d2608';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 34, 32, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hard-hat center rib & brim
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(58, 4, 12, 24, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e58e26';
  ctx.beginPath();
  ctx.roundRect(22, 28, 84, 9, 4);
  ctx.fill();
  ctx.stroke();

  // Bright cyan-white foreman headlamp on hard-hat
  ctx.fillStyle = '#1b3554';
  ctx.beginPath();
  ctx.roundRect(54, 15, 20, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#7bf1ff';
  ctx.beginPath();
  ctx.arc(64, 21.5, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Armored steel-grey & safety-orange chassis
  ctx.fillStyle = '#4b5b6e';
  ctx.strokeStyle = '#1e2733';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(20, 36, 88, 68, 16);
  ctx.fill();
  ctx.stroke();

  // Safety-orange & caution-striped crane/bumper shoulders
  ctx.fillStyle = '#ff7f32';
  ctx.beginPath();
  ctx.roundRect(12, 44, 16, 40, 5);
  ctx.roundRect(100, 44, 16, 40, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#222831';
  ctx.fillRect(14, 52, 12, 5);
  ctx.fillRect(14, 66, 12, 5);
  ctx.fillRect(102, 52, 12, 5);
  ctx.fillRect(102, 66, 12, 5);

  // Blueprint-blue tactical visor screen
  ctx.fillStyle = '#102840';
  ctx.beginPath();
  ctx.roundRect(30, 44, 68, 48, 12);
  ctx.fill();
  ctx.strokeStyle = '#48c6ff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Subtle blueprint grid lines inside visor
  ctx.strokeStyle = 'rgba(72, 198, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(46, 46);
  ctx.lineTo(46, 90);
  ctx.moveTo(64, 46);
  ctx.lineTo(64, 90);
  ctx.moveTo(82, 46);
  ctx.lineTo(82, 90);
  ctx.moveTo(32, 68);
  ctx.lineTo(96, 68);
  ctx.stroke();

  // Fierce glowing safety-amber eyes with bright highlights
  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(40, 56, 16, 10);
  ctx.fillRect(72, 56, 16, 10);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(46, 58, 5, 5);
  ctx.fillRect(78, 58, 5, 5);

  // Sawtooth crane-grill mouth glowing blueprint cyan
  ctx.strokeStyle = '#7bf1ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 78);
  ctx.lineTo(50, 74);
  ctx.lineTo(58, 80);
  ctx.lineTo(64, 74);
  ctx.lineTo(70, 80);
  ctx.lineTo(78, 74);
  ctx.lineTo(86, 78);
  ctx.stroke();

  // Bottom caution bar & orange/cyan hover thrusters
  ctx.fillStyle = '#f6b93b';
  ctx.fillRect(34, 96, 60, 6);
  ctx.fillStyle = '#222831';
  for (let sx = 38; sx < 90; sx += 12) {
    ctx.fillRect(sx, 96, 5, 6);
  }

  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(36, 104, 16, 8);
  ctx.fillRect(76, 104, 16, 8);
  ctx.fillStyle = '#7bf1ff';
  ctx.fillRect(40, 106, 8, 4);
  ctx.fillRect(80, 106, 8, 4);
}

function ensureBossTexture(scene: Phaser.Scene, kind: BossKind): string {
  const key = `boss_${kind}`;
  if (scene.textures.exists(key)) return key;

  const tex = scene.textures.createCanvas(key, 128, 128);
  if (!tex) return key;
  const ctx = tex.getContext();

  if (kind === 'tuscan_sentinel') {
    drawTuscanSentinelTexture(ctx);
  } else if (kind === 'renovation_foreman') {
    drawRenovationForemanTexture(ctx);
  } else {
    drawLockdownBufferTexture(ctx);
  }

  tex.refresh();
  return key;
}

export interface BossCallbacks {
  spawnProjectile: (config: ProjectileSpawnConfig) => void;
  onFloatingText: (x: number, y: number, label: string, color: string) => void;
  onBarrierOpened: () => void;
  onDefeated: () => void;
  onAwakened?: () => void;
  onResetToDormant?: () => void;
}

export class Boss {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public readonly data: BossData;
  public readonly variant: BossVariantConfig;
  public fsm: BossFsmState;

  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly callbacks: BossCallbacks;
  private readonly baseY: number;
  private readonly shieldRing: Phaser.GameObjects.Arc;
  private readonly auraGlow: Phaser.GameObjects.Image;
  private readonly barrierVisuals: Phaser.GameObjects.Rectangle[] = [];
  private readonly barrierZone: Phaser.GameObjects.Zone;
  private barrierOpen = false;
  private hoverSeed = 0;

  private static readonly BOSS_SCALE = 0.72;

  constructor(
    scene: Phaser.Scene,
    data: BossData,
    atmosphere: AtmosphereSystem,
    solidBodies: Phaser.Physics.Arcade.StaticGroup,
    callbacks: BossCallbacks,
  ) {
    this.scene = scene;
    this.data = data;
    this.variant = getBossVariantConfig(data.kind);
    this.atmosphere = atmosphere;
    this.callbacks = callbacks;
    this.baseY = data.y;
    this.fsm = createBossFsm(data.maxHp);

    const textureKey = ensureBossTexture(scene, data.kind);
    this.sprite = scene.physics.add.sprite(data.x, data.y, textureKey);
    this.sprite.setScale(Boss.BOSS_SCALE);
    this.sprite.setDepth(19);
    this.sprite.setData('bossInstance', this);

    const body = this.body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(86, 84);
    body.setOffset(21, 22);

    this.auraGlow = this.atmosphere.addSoftGlow(
      data.x,
      data.y,
      74,
      this.variant.palette.auraColor,
      0.28,
      17,
      {
        scaleTo: 1.18,
        alphaTo: 0.16,
        duration: 1100,
      },
    );

    this.shieldRing = scene.add
      .circle(data.x, data.y, 56, 0x49e2ff, 0.14)
      .setStrokeStyle(3.5, 0x7ef9ff, 0.92)
      .setDepth(21)
      .setVisible(false);

    // Arena exit barrier sealing Journey Star until Boss is defeated
    this.barrierZone = scene.add.zone(
      data.barrierX + data.barrierWidth / 2,
      data.barrierY + data.barrierHeight / 2,
      data.barrierWidth,
      data.barrierHeight,
    );
    solidBodies.add(this.barrierZone);

    const segCount = Math.max(2, Math.ceil(data.barrierHeight / 32));
    for (let i = 0; i < segCount; i++) {
      const seg = scene.add
        .rectangle(
          data.barrierX + data.barrierWidth / 2,
          data.barrierY + i * 32 + 16,
          data.barrierWidth - 4,
          28,
          this.variant.palette.barrierFill,
          0.32,
        )
        .setStrokeStyle(2, this.variant.palette.barrierStroke, 0.9)
        .setDepth(14);
      scene.tweens.add({
        targets: seg,
        alpha: 0.65,
        duration: 500 + (i % 3) * 140,
        yoyo: true,
        repeat: -1,
      });
      this.barrierVisuals.push(seg);
    }
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  isDefeated(): boolean {
    return this.fsm.state === 'defeated';
  }

  isActiveBattle(): boolean {
    return this.fsm.state !== 'dormant' && this.fsm.state !== 'defeated';
  }

  resetToDormant(): void {
    if (this.isDefeated()) return;
    this.fsm = createBossFsm(this.data.maxHp);
    this.sprite.setPosition(this.data.x, this.baseY);
    this.sprite.setAngle(0);
    this.sprite.clearTint();
    this.body.setVelocity(0, 0);
    this.shieldRing.setVisible(false);
    this.auraGlow.setPosition(this.data.x, this.baseY);
    this.emitHud(false);
    this.callbacks.onResetToDormant?.();
  }

  update(nowMs: number, dtSec: number, playerX: number, playerY: number, timeScale = 1): void {
    if (this.fsm.state === 'defeated') return;

    if (this.fsm.state === 'dormant') {
      // Gentle hover while waiting for player
      this.hoverSeed += dtSec;
      const idleY = this.baseY + Math.sin(this.hoverSeed * 2.2) * 8;
      this.sprite.setY(idleY);
      this.auraGlow.setPosition(this.sprite.x, idleY);

      if (playerX >= this.data.triggerX) {
        this.fsm = awakenBossFsm(this.fsm, nowMs);
        audioSystem.playAbility();
        this.callbacks.onAwakened?.();
        this.scene.cameras.main.shake(180, 0.005);
        EventBus.emit('dialogue:show', {
          lines: this.data.introDialogue,
          autoCloseMs: 5200,
        });
        this.emitHud(true);
      }
      return;
    }

    const prevState = this.fsm.state;
    const step = stepBossFsm(this.fsm, nowMs);
    this.fsm = step.fsm;
    const phaseIdx = (this.fsm.phase - 1) as 0 | 1 | 2;

    // Handle discrete FSM transitions/actions
    if (step.action === 'fire_volley') {
      this.firePattern(playerX, playerY);
    } else if (step.action === 'start_charge') {
      const chargeDir: 1 | -1 = playerX >= this.sprite.x ? 1 : -1;
      this.fsm = { ...this.fsm, facing: chargeDir };
      const chargeSpeed = this.variant.attack.chargeSpeeds[phaseIdx] * timeScale;
      this.body.setVelocityX(chargeDir * chargeSpeed);
      audioSystem.playShellKick();
      this.callbacks.onFloatingText(
        this.sprite.x,
        this.sprite.y - 54,
        'SCATTO!',
        this.variant.palette.chargeLabelColor,
      );
    } else if (step.action === 'enter_vulnerable' || step.action === 'shield_overload') {
      this.body.setVelocity(0, 0);
      this.sprite.clearTint();
      if (step.action === 'shield_overload') {
        this.callbacks.onFloatingText(this.sprite.x, this.sprite.y - 54, 'SOVRACCARICO!', '#ffd166');
      } else {
        this.callbacks.onFloatingText(this.sprite.x, this.sprite.y - 54, 'STORDITO!', '#49e2ff');
      }
    } else if (step.action === 'shield_phase_started') {
      this.body.setVelocity(0, 0);
      audioSystem.playShieldUp();
      const hintLine =
        this.fsm.shieldKind === 'glitch_wall'
          ? {
              speaker: 'Matteo',
              portrait: 'matteo' as const,
              emotion: 'determined' as const,
              text: this.variant.shields.matteoDialogue,
            }
          : {
              speaker: 'Gloria',
              portrait: 'gloria' as const,
              emotion: 'determined' as const,
              text: this.variant.shields.gloriaDialogue,
            };
      EventBus.emit('dialogue:show', { lines: [hintLine], autoCloseMs: 4600 });
    }

    if (prevState !== this.fsm.state || step.action !== 'none') {
      this.emitHud(true);
    }

    this.applyStateMotionAndVisuals(nowMs, dtSec, playerX, timeScale);
  }

  private applyStateMotionAndVisuals(
    nowMs: number,
    dtSec: number,
    playerX: number,
    timeScale: number,
  ): void {
    const s = this.fsm.state;
    const midX = (this.data.arenaMinX + this.data.arenaMaxX) / 2;
    const halfSpan = (this.data.arenaMaxX - this.data.arenaMinX) / 2 - 44;
    const phaseIdx = (this.fsm.phase - 1) as 0 | 1 | 2;

    if (s === 'intro') {
      this.sprite.setTint(this.variant.palette.introTint);
      this.sprite.setY(this.baseY + Math.sin(nowMs * 0.012) * 10);
      this.shieldRing.setVisible(false);
    } else if (s === 'patrol_cast') {
      this.sprite.clearTint();
      this.shieldRing.setVisible(false);
      const patrolSpeed = this.variant.attack.patrolSpeeds[phaseIdx];
      const targetX = midX + Math.sin(nowMs * 0.0014 * patrolSpeed) * halfSpan;
      // Dip slightly lower periodically so pure Mario stomp is also possible mid-patrol!
      const dip = Math.sin(nowMs * 0.0026) * 28;
      const targetY = this.baseY - 12 + dip;
      const vx = Phaser.Math.Clamp((targetX - this.sprite.x) * 3.2, -240, 240) * timeScale;
      const vy = Phaser.Math.Clamp((targetY - this.sprite.y) * 4.0, -160, 160) * timeScale;
      this.body.setVelocity(vx, vy);
      this.sprite.setFlipX(playerX < this.sprite.x);
      this.sprite.setAngle(Phaser.Math.Clamp(vx * 0.03, -8, 8));
    } else if (s === 'telegraph_charge') {
      this.shieldRing.setVisible(false);
      // Drop to ground dash level & flash warning tint
      const targetY = this.baseY + 26;
      const vy = Phaser.Math.Clamp((targetY - this.sprite.y) * 6, -240, 240) * timeScale;
      this.body.setVelocity(0, vy);
      this.sprite.setFlipX(playerX < this.sprite.x);
      this.sprite.setTint(
        Math.floor(nowMs / 80) % 2 === 0
          ? this.variant.palette.chargeTint
          : this.variant.palette.chargeFlashAltTint,
      );
      this.sprite.setAngle(Math.sin(nowMs * 0.05) * 6);
    } else if (s === 'charging') {
      this.shieldRing.setVisible(false);
      this.sprite.setTint(this.variant.palette.chargeTint);
      const targetY = this.baseY + 26;
      const vy = Phaser.Math.Clamp((targetY - this.sprite.y) * 6, -200, 200) * timeScale;
      this.body.setVelocityY(vy);
      const chargeSpeed = this.variant.attack.chargeSpeeds[phaseIdx] * timeScale;
      this.body.setVelocityX(this.fsm.facing * chargeSpeed);
      if (this.sprite.x <= this.data.arenaMinX + 44) {
        this.fsm = { ...this.fsm, facing: 1 };
        this.body.setVelocityX(chargeSpeed);
        this.scene.cameras.main.shake(90, 0.004);
      } else if (this.sprite.x >= this.data.arenaMaxX - 44) {
        this.fsm = { ...this.fsm, facing: -1 };
        this.body.setVelocityX(-chargeSpeed);
        this.scene.cameras.main.shake(90, 0.004);
      }
      this.sprite.setFlipX(this.body.velocity.x < 0);
      this.sprite.setAngle(this.body.velocity.x >= 0 ? 9 : -9);
    } else if (s === 'shielded') {
      // Hover mid-arena while protected by Glitch Wall / Stone Armor or Signal Lock / Sun Seal
      const targetX = midX + Math.sin(nowMs * 0.0018) * (halfSpan * 0.45);
      const targetY = this.baseY - 26 + Math.sin(nowMs * 0.004) * 10;
      this.body.setVelocity(
        Phaser.Math.Clamp((targetX - this.sprite.x) * 2.8, -160, 160) * timeScale,
        Phaser.Math.Clamp((targetY - this.sprite.y) * 3.5, -140, 140) * timeScale,
      );
      this.sprite.setAngle(0);
      this.sprite.setFlipX(playerX < this.sprite.x);
      const isGlitch = this.fsm.shieldKind === 'glitch_wall';
      const shieldColor = isGlitch ? 0x48e8d8 : 0xf57693;
      this.shieldRing
        .setVisible(true)
        .setPosition(this.sprite.x, this.sprite.y)
        .setFillStyle(shieldColor, 0.16)
        .setStrokeStyle(3.5, shieldColor, 0.92)
        .setScale(1 + Math.sin(nowMs * 0.009) * 0.07);
      this.sprite.setTint(isGlitch ? 0x9ef7ee : 0xffb3c9);
    } else if (s === 'vulnerable') {
      this.shieldRing.setVisible(false);
      // Drop low so both Matteo and Gloria can comfortably jump & stomp!
      const targetY = this.baseY + 24;
      const vy = Phaser.Math.Clamp((targetY - this.sprite.y) * 5, -220, 220);
      this.body.setVelocity(0, vy);
      this.sprite.setTint(Math.floor(nowMs / 110) % 2 === 0 ? 0x7ef9ff : 0xffffff);
      this.sprite.setAngle(Math.sin(nowMs * 0.025) * 10);
    } else if (s === 'hurt') {
      this.shieldRing.setVisible(false);
      this.body.setVelocity(0, 0);
      this.sprite.setTint(Math.floor(nowMs / 65) % 2 === 0 ? 0xffffff : 0xff4d6d);
      this.sprite.setAngle(Math.sin(nowMs * 0.05) * 14);
    }

    void dtSec;
    this.auraGlow.setPosition(this.sprite.x, this.sprite.y);
  }

  private firePattern(playerX: number, playerY: number): void {
    const dir = playerX >= this.sprite.x ? 1 : -1;
    const muzzleX = this.sprite.x + dir * 28;
    const muzzleY = this.sprite.y + 8;
    const atk = this.variant.attack;

    if (this.fsm.phase === 1) {
      // Single dodgeable arc packet (higher & faster for Tuscan Sentinel)
      this.callbacks.spawnProjectile({
        kind: 'arc',
        x: muzzleX,
        y: muzzleY,
        vx: dir * atk.arcVx,
        vy: atk.arcVy,
      });
      if (atk.highArcVolley) {
        // Secondary lofted arc that rewards Double Jump or Tactical Map timing
        this.callbacks.spawnProjectile({
          kind: 'arc',
          x: muzzleX,
          y: muzzleY - 12,
          vx: dir * (atk.arcVx * 0.62),
          vy: atk.arcVy - 40,
        });
      }
    } else if (this.fsm.phase === 2) {
      // Arc packet + low linear bolt
      this.callbacks.spawnProjectile({
        kind: 'arc',
        x: muzzleX,
        y: muzzleY - 6,
        vx: dir * (atk.arcVx + 20),
        vy: atk.arcVy - 15,
      });
      this.callbacks.spawnProjectile({
        kind: 'linear',
        x: muzzleX,
        y: Math.min(this.baseY + 34, playerY + 4),
        vx: dir * atk.linearVx,
        vy: 0,
      });
    } else {
      // Phase 3: double arc spread + fast linear bolt
      this.callbacks.spawnProjectile({
        kind: 'arc',
        x: muzzleX,
        y: muzzleY - 10,
        vx: dir * atk.phase3SpreadVx[0],
        vy: atk.phase3SpreadVy[0],
      });
      this.callbacks.spawnProjectile({
        kind: 'arc',
        x: muzzleX,
        y: muzzleY - 10,
        vx: dir * atk.phase3SpreadVx[1],
        vy: atk.phase3SpreadVy[1],
      });
      this.callbacks.spawnProjectile({
        kind: 'linear',
        x: muzzleX,
        y: this.baseY + 26,
        vx: dir * atk.linearPhase3Vx,
        vy: 0,
      });
    }
  }

  handleAbilityPulse(characterId: CharacterId, x: number, y: number, radius: number, nowMs: number): boolean {
    if (!this.isActiveBattle()) return false;
    const dist = Phaser.Math.Distance.Between(x, y, this.sprite.x, this.sprite.y);
    if (dist > radius + 48) return false;

    const result = applyBossAbilityHit(this.fsm, characterId, nowMs);
    if (!result.hit) return false;

    this.fsm = result.fsm;
    this.atmosphere.emitAbilityBurst(
      this.sprite.x,
      this.sprite.y,
      characterId === 'matteo' ? 0x48e8d8 : 0xf57693,
    );

    if (result.shieldBroken) {
      audioSystem.playSouvenir();
      this.shieldRing.setVisible(false);
      this.scene.cameras.main.shake(120, 0.005);
      const msg =
        characterId === 'matteo'
          ? this.variant.shields.matteoBrokenText
          : this.variant.shields.gloriaBrokenText;
      this.callbacks.onFloatingText(
        this.sprite.x,
        this.sprite.y - 58,
        msg,
        characterId === 'matteo' ? '#48e8d8' : '#f57693',
      );
    } else {
      audioSystem.playBlockBump();
      const hint =
        this.fsm.shieldKind === 'glitch_wall'
          ? 'SCUDO 50%! (Matteo [E] spacca!)'
          : 'SCUDO 50%! (Gloria [E] cracca!)';
      this.callbacks.onFloatingText(this.sprite.x, this.sprite.y - 54, hint, '#ffd166');
    }

    this.emitHud(true);
    return true;
  }

  handlePlayerCollision(player: Player, nowMs: number): 'damaged' | 'defeated' | 'bounced' | 'hurt_player' | 'ignored' {
    if (this.fsm.state === 'dormant' || this.fsm.state === 'defeated') return 'ignored';

    const pBody = player.body;
    const bBody = this.body;
    const isStomp = pBody.velocity.y > 0 && pBody.bottom <= bBody.center.y + 20;

    const result = applyBossStompHit(this.fsm, nowMs, isStomp);

    if (result.outcome === 'ignored') {
      return 'ignored';
    }

    if (result.outcome === 'bounced_off_shield') {
      player.bounceFromStomp();
      audioSystem.playBlockBump();
      const shieldMsg =
        this.fsm.shieldKind === 'glitch_wall' ? 'USA MATTEO [E]!' : 'USA GLORIA [E]!';
      this.callbacks.onFloatingText(this.sprite.x, this.sprite.y - 58, shieldMsg, '#ffd166');
      return 'bounced';
    }

    if (result.outcome === 'damaged') {
      this.fsm = result.fsm;
      player.bounceFromStomp();
      audioSystem.playStomp();
      this.atmosphere.emitImpactBurst(this.sprite.x, this.sprite.y - 24, 0xffe066, 16);
      this.callbacks.onFloatingText(
        this.sprite.x,
        this.sprite.y - 58,
        `COLPO! (${this.fsm.hp}/${this.fsm.maxHp})`,
        '#ffd166',
      );
      this.scene.cameras.main.shake(110, 0.005);
      this.emitHud(true);
      return 'damaged';
    }

    if (result.outcome === 'defeated') {
      this.fsm = result.fsm;
      player.bounceFromStomp();
      this.triggerDefeatSequence();
      return 'defeated';
    }

    // hurt_player
    if (player.isInvulnerable(nowMs)) return 'ignored';
    const knockDir = player.sprite.x < this.sprite.x ? -1 : 1;
    return player.hurt(nowMs, knockDir) ? 'hurt_player' : 'ignored';
  }

  private triggerDefeatSequence(): void {
    this.body.setVelocity(0, 0);
    this.body.enable = false;
    this.shieldRing.setVisible(false);
    audioSystem.playSouvenir();
    this.scene.cameras.main.shake(260, 0.008);
    this.atmosphere.emitSouvenirBurst(this.sprite.x, this.sprite.y);
    this.callbacks.onFloatingText(
      this.sprite.x,
      this.sprite.y - 64,
      this.variant.palette.defeatBanner,
      '#ffd166',
    );

    this.emitHud(false);

    // Dissolve boss sprite
    this.scene.tweens.add({
      targets: [this.sprite, this.auraGlow],
      y: this.sprite.y - 56,
      angle: 360,
      alpha: 0,
      scale: 0.2,
      duration: 680,
      ease: 'Quad.Out',
      onComplete: () => {
        this.sprite.destroy();
        this.auraGlow.destroy();
      },
    });

    this.openArenaBarrier();
    EventBus.emit('dialogue:show', {
      lines: this.data.defeatDialogue,
      autoCloseMs: 5600,
    });
    this.callbacks.onDefeated();
  }

  private openArenaBarrier(): void {
    if (this.barrierOpen) return;
    this.barrierOpen = true;
    const bBody = this.barrierZone.body as Phaser.Physics.Arcade.StaticBody | undefined;
    if (bBody) {
      bBody.enable = false;
    }
    this.barrierVisuals.forEach((seg, idx) => {
      this.scene.tweens.killTweensOf(seg);
      this.scene.tweens.add({
        targets: seg,
        alpha: 0,
        scaleX: 0.1,
        duration: 280,
        delay: idx * 35,
        onComplete: () => seg.destroy(),
      });
    });
    this.callbacks.onBarrierOpened();
  }

  private emitHud(active: boolean): void {
    const shieldHint =
      this.fsm.state === 'shielded'
        ? this.fsm.shieldKind === 'glitch_wall'
          ? this.variant.shields.matteoLabel
          : this.variant.shields.gloriaLabel
        : this.fsm.state === 'vulnerable'
          ? 'Stordito: salta sopra!'
          : undefined;

    EventBus.emit('boss:update', {
      active,
      name: this.data.name,
      subtitle: this.data.subtitle,
      hp: this.fsm.hp,
      maxHp: this.fsm.maxHp,
      phase: this.fsm.phase,
      shieldActive: this.fsm.state === 'shielded',
      shieldHint,
    });
  }
}
