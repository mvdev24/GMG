import type Phaser from 'phaser';
import { PHYSICS } from '@/core/Constants';
import type { EnemyKind, EnemySpawnData, EnemyThemeId } from '@/data/types';
import { audioSystem } from '@/systems/AudioSystem';
import type { Player } from './Player';
import type { ProjectileSpawnConfig } from './Projectile';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export type ShellState = 'walking' | 'shell_idle' | 'shell_sliding';
export type EnemyCollisionResult =
  | 'stomped'
  | 'kicked'
  | 'jammed'
  | 'blocked'
  | 'hurt'
  | 'ignored';

export interface GloriaPulseResult {
  outcome: 'jammed' | 'slowed' | 'disarmed';
  label: string;
}

/**
 * Data-driven registry mapping World IDs and thematic presets to HD 192x192 enemy spritesheets.
 * Ready for Worlds 3-8: register new sheets here and preload them in BootScene.
 */
export const WORLD_ENEMY_TEXTURE_KEYS: Record<number, string> = {
  1: 'enemies',
  2: 'world2_enemies',
  3: 'world3_enemies',
};

export const ENEMY_THEME_TEXTURE_KEYS: Record<EnemyThemeId, string> = {
  lockdown_tech: 'enemies',
  tuscany_borgo: 'world2_enemies',
  construction_site: 'world3_enemies',
};

export function resolveEnemyTextureKey(
  worldId: number,
  enemyTheme?: EnemyThemeId,
): string {
  if (enemyTheme && ENEMY_THEME_TEXTURE_KEYS[enemyTheme]) {
    return ENEMY_THEME_TEXTURE_KEYS[enemyTheme];
  }
  return WORLD_ENEMY_TEXTURE_KEYS[worldId] ?? 'enemies';
}

export interface EnemyContext {
  scene: Phaser.Scene;
  sprite: Phaser.Physics.Arcade.Sprite;
  body: Phaser.Physics.Arcade.Body;
  data: EnemySpawnData;
  nowMs: number;
  dtSec: number;
  timeScale: number;
  playerX: number;
  playerY: number;
  spawnProjectile: (config: ProjectileSpawnConfig) => void;
  onFloatingText: (x: number, y: number, label: string, color: string) => void;
  onDefeat: (spinOut?: boolean) => void;
}

export interface EnemyBehavior {
  readonly initialFrame: number;
  readonly scale: number;
  readonly hitbox: { w: number; h: number; ox: number; oy: number };
  readonly allowGravity: boolean;
  readonly immovable?: boolean;
  init?(ctx: EnemyContext): void;
  update(ctx: EnemyContext): void;
  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult;
  onShellHit?(ctx: EnemyContext, shellX: number): 'defeated' | 'deflected';
  isShellSliding?(): boolean;
  reverseShellDirection?(nowMs: number): boolean;
  jam?(nowMs: number, durationMs: number): boolean;
  onGloriaPulse?(nowMs: number, durationMs?: number): GloriaPulseResult | null;
  onHammerSmash?(nowMs: number, stunMs?: number): { label: string } | null;
  getFacing?(): 1 | -1;
  isVulnerableState?(nowMs: number): boolean;
  destroy?(): void;
}

function hurtPlayerFromContact(ctx: EnemyContext, player: Player): EnemyCollisionResult {
  if (player.isInvulnerable(ctx.nowMs)) return 'ignored';
  const knockDir = player.sprite.x < ctx.sprite.x ? -1 : 1;
  return player.hurt(ctx.nowMs, knockDir) ? 'hurt' : 'ignored';
}

function updateStunStarsVisual(
  stars: Phaser.GameObjects.Arc[],
  scene: Phaser.Scene,
  x: number,
  y: number,
  nowMs: number,
  active: boolean,
  color = 0xffe066,
): void {
  if (!active) {
    for (const s of stars) s.setVisible(false);
    return;
  }
  if (stars.length === 0) {
    for (let i = 0; i < 3; i++) {
      const star = scene.add
        .circle(x, y, 4.2, color, 0.95)
        .setStrokeStyle(1.4, 0x261838, 0.9)
        .setDepth(24);
      stars.push(star);
    }
  }
  const baseAngle = nowMs * 0.0085;
  for (let i = 0; i < stars.length; i++) {
    const a = baseAngle + (i * Math.PI * 2) / stars.length;
    stars[i].setVisible(true);
    stars[i].setPosition(x + Math.cos(a) * 18, y + Math.sin(a) * 6);
  }
}

function destroyStunStars(stars: Phaser.GameObjects.Arc[]): void {
  for (const s of stars) {
    if (s.active) s.destroy();
  }
  stars.length = 0;
}

/**
 * Pure helper: computes a fair, dodgeable Mario-style arc lob velocity.
 */
export function computeThrowArcVelocity(
  fromX: number,
  fromY: number,
  targetX: number,
  targetY: number,
  effectiveGravityY: number = PHYSICS.GRAVITY_Y - 480,
): { vx: number; vy: number } {
  const dx = targetX - fromX;
  const dir = dx >= 0 ? 1 : -1;
  const absDx = clamp(Math.abs(dx), 100, 340);
  const flightTimeSec = clamp(absDx / 290, 0.46, 0.88);
  const vx = dir * (absDx / flightTimeSec);
  const dy = targetY - fromY;
  // vy = (dy - 0.5 * g * t^2) / t, tuned so the arc threatens a walking player
  const rawVy = (dy - 0.5 * effectiveGravityY * flightTimeSec * flightTimeSec) / flightTimeSec;
  const vy = clamp(rawVy, -470, -280);
  return { vx, vy };
}

/**
 * Pure helper: state transitions for the Koopa-style Shell Turtle.
 */
export function nextShellStateOnPlayerHit(
  current: ShellState,
  isStomp: boolean,
): { nextState: ShellState; outcome: EnemyCollisionResult } {
  if (current === 'walking') {
    return isStomp
      ? { nextState: 'shell_idle', outcome: 'stomped' }
      : { nextState: 'walking', outcome: 'hurt' };
  }
  if (current === 'shell_idle') {
    return { nextState: 'shell_sliding', outcome: 'kicked' };
  }
  // shell_sliding
  return isStomp
    ? { nextState: 'shell_idle', outcome: 'stomped' }
    : { nextState: 'shell_sliding', outcome: 'hurt' };
}

// ---------------------------------------------------------------------------
// Pure Helpers & Constants for GP-3b Archetypes (Spiky, Charger, Shield Guard, Hopper)
// ---------------------------------------------------------------------------

export const SPIKY_GLORIA_SLOW_FACTOR = 0.38;
export const SPIKY_GLORIA_SLOW_MS = 3600;

export function computeSpikySpeedMultiplier(nowMs: number, slowedUntilMs: number): number {
  return nowMs < slowedUntilMs ? SPIKY_GLORIA_SLOW_FACTOR : 1.0;
}

export function resolveSpikyPlayerHit(params: {
  isStomp: boolean;
  isInvulnerable: boolean;
}): EnemyCollisionResult {
  if (params.isInvulnerable) return 'ignored';
  // Spiky cannot be stomped from above: hurts player (or breaks Scudo Luce in Player.hurt)
  return 'hurt';
}

export type ChargerState = 'patrol' | 'telegraph' | 'charging' | 'stunned';
export type ChargerStepEvent =
  | 'none'
  | 'start_telegraph'
  | 'start_charge'
  | 'impact_stun'
  | 'recover';

export interface ChargerFsmState {
  state: ChargerState;
  direction: 1 | -1;
  stateUntilMs: number;
  cooldownUntilMs: number;
}

export interface ChargerStepInput {
  nowMs: number;
  enemyX: number;
  enemyY: number;
  playerX: number;
  playerY: number;
  patrolMinX: number;
  patrolMaxX: number;
  blockedLeft: boolean;
  blockedRight: boolean;
  atPlatformEdge: boolean;
}

export const CHARGER_DETECT_RANGE_X = 320;
export const CHARGER_DETECT_RANGE_Y = 76;
export const CHARGER_TELEGRAPH_MS = 520;
export const CHARGER_CHARGE_SPEED = 350;
export const CHARGER_MAX_CHARGE_MS = 1600;
export const CHARGER_STUN_MS = 2500;
export const CHARGER_COOLDOWN_MS = 900;

export function createChargerFsm(facing: 1 | -1 = -1): ChargerFsmState {
  return {
    state: 'patrol',
    direction: facing,
    stateUntilMs: 0,
    cooldownUntilMs: 0,
  };
}

export function stepChargerFsm(
  fsm: ChargerFsmState,
  input: ChargerStepInput,
): { fsm: ChargerFsmState; event: ChargerStepEvent } {
  const {
    nowMs,
    enemyX,
    enemyY,
    playerX,
    playerY,
    patrolMinX,
    patrolMaxX,
    blockedLeft,
    blockedRight,
    atPlatformEdge,
  } = input;

  if (fsm.state === 'patrol') {
    let dir = fsm.direction;
    if (enemyX <= patrolMinX || blockedLeft) {
      dir = 1;
    } else if (enemyX >= patrolMaxX || blockedRight) {
      dir = -1;
    }

    const dx = playerX - enemyX;
    const dy = Math.abs(playerY - enemyY);
    const inFront = dx === 0 || Math.sign(dx) === dir;
    const playerInSight =
      nowMs >= fsm.cooldownUntilMs &&
      inFront &&
      Math.abs(dx) <= CHARGER_DETECT_RANGE_X &&
      dy <= CHARGER_DETECT_RANGE_Y;

    if (playerInSight) {
      return {
        fsm: {
          ...fsm,
          direction: dir,
          state: 'telegraph',
          stateUntilMs: nowMs + CHARGER_TELEGRAPH_MS,
        },
        event: 'start_telegraph',
      };
    }

    return {
      fsm: dir === fsm.direction ? fsm : { ...fsm, direction: dir },
      event: 'none',
    };
  }

  if (fsm.state === 'telegraph') {
    if (nowMs >= fsm.stateUntilMs) {
      return {
        fsm: {
          ...fsm,
          state: 'charging',
          stateUntilMs: nowMs + CHARGER_MAX_CHARGE_MS,
        },
        event: 'start_charge',
      };
    }
    return { fsm, event: 'none' };
  }

  if (fsm.state === 'charging') {
    const hitWall = (fsm.direction < 0 && blockedLeft) || (fsm.direction > 0 && blockedRight);
    if (hitWall || atPlatformEdge) {
      return {
        fsm: {
          ...fsm,
          state: 'stunned',
          stateUntilMs: nowMs + CHARGER_STUN_MS,
        },
        event: 'impact_stun',
      };
    }
    if (nowMs >= fsm.stateUntilMs) {
      return {
        fsm: {
          ...fsm,
          state: 'patrol',
          cooldownUntilMs: nowMs + CHARGER_COOLDOWN_MS,
        },
        event: 'none',
      };
    }
    return { fsm, event: 'none' };
  }

  // stunned
  if (nowMs >= fsm.stateUntilMs) {
    return {
      fsm: {
        state: 'patrol',
        direction: fsm.direction === 1 ? -1 : 1,
        stateUntilMs: 0,
        cooldownUntilMs: nowMs + CHARGER_COOLDOWN_MS,
      },
      event: 'recover',
    };
  }
  return { fsm, event: 'none' };
}

export function resolveChargerPlayerHit(
  state: ChargerState,
  isStomp: boolean,
): 'stomped' | 'blocked' | 'hurt' {
  if (state === 'stunned' && isStomp) {
    return 'stomped';
  }
  if (state === 'charging') {
    return 'hurt';
  }
  if (isStomp && (state === 'patrol' || state === 'telegraph')) {
    return 'blocked';
  }
  return 'hurt';
}

export type ShieldAttackSide = 'front' | 'back';
export const SHIELD_GUARD_DISARM_MS = 3600;

export function classifyShieldAttackSide(
  enemyX: number,
  enemyFacing: 1 | -1,
  attackerX: number,
): ShieldAttackSide {
  return (attackerX - enemyX) * enemyFacing >= 0 ? 'front' : 'back';
}

export function resolveShieldGuardPlayerHit(params: {
  enemyX: number;
  enemyFacing: 1 | -1;
  playerX: number;
  isStomp: boolean;
  isDisarmed: boolean;
}): 'stomped' | 'blocked' | 'hurt' {
  if (params.isDisarmed) {
    return params.isStomp ? 'stomped' : 'hurt';
  }
  const side = classifyShieldAttackSide(params.enemyX, params.enemyFacing, params.playerX);
  if (side === 'back') {
    return params.isStomp ? 'stomped' : 'hurt';
  }
  // Front shield blocks top stomps and hurts on direct body collision
  return params.isStomp ? 'blocked' : 'hurt';
}

export function resolveShieldGuardShellHit(params: {
  enemyX: number;
  enemyFacing: 1 | -1;
  shellX: number;
  isDisarmed: boolean;
}): 'defeated' | 'deflected' {
  if (params.isDisarmed) return 'defeated';
  const side = classifyShieldAttackSide(params.enemyX, params.enemyFacing, params.shellX);
  return side === 'front' ? 'deflected' : 'defeated';
}

export type HopperState = 'paused' | 'airborne';
export interface HopperFsmState {
  state: HopperState;
  direction: 1 | -1;
  nextHopAtMs: number;
}

export interface HopperStepInput {
  nowMs: number;
  isGrounded: boolean;
  enemyX: number;
  patrolMinX: number;
  patrolMaxX: number;
  blockedLeft: boolean;
  blockedRight: boolean;
}

export const HOPPER_PAUSE_MS = 950;
export const HOPPER_JUMP_VELOCITY = -560;
export const HOPPER_SUPER_BOUNCE_VELOCITY = -790;

export function createHopperFsm(
  facing: 1 | -1 = -1,
  nowMs = 0,
  initialDelayMs = 450,
): HopperFsmState {
  return {
    state: 'paused',
    direction: facing,
    nextHopAtMs: nowMs + initialDelayMs,
  };
}

export function stepHopperFsm(
  fsm: HopperFsmState,
  input: HopperStepInput,
): { fsm: HopperFsmState; event: 'none' | 'hop' | 'landed' } {
  const { nowMs, isGrounded, enemyX, patrolMinX, patrolMaxX, blockedLeft, blockedRight } = input;

  if (fsm.state === 'airborne') {
    if (isGrounded) {
      return {
        fsm: {
          ...fsm,
          state: 'paused',
          nextHopAtMs: nowMs + HOPPER_PAUSE_MS,
        },
        event: 'landed',
      };
    }
    return { fsm, event: 'none' };
  }

  // paused
  if (isGrounded && nowMs >= fsm.nextHopAtMs) {
    let dir = fsm.direction;
    if (enemyX <= patrolMinX + 8 || blockedLeft) {
      dir = 1;
    } else if (enemyX >= patrolMaxX - 8 || blockedRight) {
      dir = -1;
    }
    return {
      fsm: {
        state: 'airborne',
        direction: dir,
        nextHopAtMs: nowMs + HOPPER_PAUSE_MS,
      },
      event: 'hop',
    };
  }

  return { fsm, event: 'none' };
}

export function computeHopperStompBounce(isHopperAirborne: boolean): {
  bounceVelocity: number;
  isSuperBounce: boolean;
} {
  if (isHopperAirborne) {
    return {
      bounceVelocity: HOPPER_SUPER_BOUNCE_VELOCITY,
      isSuperBounce: true,
    };
  }
  return {
    bounceVelocity: PHYSICS.STOMP_BOUNCE_VELOCITY,
    isSuperBounce: false,
  };
}

// ---------------------------------------------------------------------------
// 1. Tartaruga-Guscio (Shell Turtle — Koopa-style)
// ---------------------------------------------------------------------------
export class ShellTurtleBehavior implements EnemyBehavior {
  readonly initialFrame = 0;
  readonly scale = 0.3;
  readonly hitbox = { w: 124, h: 108, ox: 34, oy: 80 };
  readonly allowGravity = true;

  private state: ShellState = 'walking';
  private direction: 1 | -1 = -1;
  private shellIdleSince = 0;
  private kickGraceUntil = 0;
  private lastDeflectAt = -99999;
  private walkPhase = 0;

  private static readonly SHELL_SLIDE_SPEED = 440;
  private static readonly SHELL_WAKE_MS = 5600;
  private static readonly KICK_GRACE_MS = 200;

  init(ctx: EnemyContext): void {
    this.direction = ctx.data.facing ?? -1;
    this.walkPhase = (ctx.data.x % 120) * 0.05;
  }

  getFacing(): 1 | -1 {
    return this.direction;
  }

  isShellSliding(): boolean {
    return this.state === 'shell_sliding';
  }

  reverseShellDirection(nowMs: number): boolean {
    if (this.state !== 'shell_sliding') return false;
    if (nowMs - this.lastDeflectAt < 140) return false;
    this.lastDeflectAt = nowMs;
    this.direction = this.direction === 1 ? -1 : 1;
    return true;
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale } = ctx;

    if (this.state === 'walking') {
      if (sprite.x <= data.patrolMinX || body.blocked.left) {
        this.direction = 1;
      } else if (sprite.x >= data.patrolMaxX || body.blocked.right) {
        this.direction = -1;
      }
      body.setVelocityX(this.direction * data.speed * timeScale);
      // Sheet faces right by default -> flipX when going left
      sprite.setFlipX(this.direction < 0);
      this.walkPhase += dtSec * timeScale * 9;
      sprite.setAngle(Math.sin(this.walkPhase) * 3.2);
      return;
    }

    if (this.state === 'shell_idle') {
      body.setVelocityX(0);
      const idleElapsed = nowMs - this.shellIdleSince;
      if (idleElapsed >= ShellTurtleBehavior.SHELL_WAKE_MS) {
        this.state = 'walking';
        sprite.setFrame(0);
        sprite.setAngle(0);
        ctx.onFloatingText(sprite.x, sprite.y - 24, '!', '#ffd166');
      } else if (idleElapsed >= ShellTurtleBehavior.SHELL_WAKE_MS - 1200) {
        // Wobble warning before popping back out
        sprite.setAngle(Math.sin(nowMs * 0.055) * 9);
      } else {
        sprite.setAngle(0);
      }
      return;
    }

    // shell_sliding
    if (body.blocked.left) {
      this.direction = 1;
      audioSystem.playBlockBump();
    } else if (body.blocked.right) {
      this.direction = -1;
      audioSystem.playBlockBump();
    }
    body.setVelocityX(this.direction * ShellTurtleBehavior.SHELL_SLIDE_SPEED * timeScale);
    sprite.setAngle(Math.sin(nowMs * 0.04) * 5);
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    const { sprite, body, nowMs } = ctx;

    if (this.state === 'shell_sliding' && nowMs < this.kickGraceUntil) {
      return 'ignored';
    }

    const { nextState, outcome } = nextShellStateOnPlayerHit(this.state, isStomp);

    if (outcome === 'stomped') {
      this.state = nextState;
      this.shellIdleSince = nowMs;
      sprite.setFrame(4);
      sprite.setAngle(0);
      body.setVelocityX(0);
      player.bounceFromStomp();
      audioSystem.playStomp();
      ctx.onFloatingText(sprite.x, sprite.y - 24, 'GUSCIO!', '#ff8585');
      return 'stomped';
    }

    if (outcome === 'kicked') {
      this.state = 'shell_sliding';
      this.direction = player.sprite.x <= sprite.x ? 1 : -1;
      this.kickGraceUntil = nowMs + ShellTurtleBehavior.KICK_GRACE_MS;
      body.setVelocityX(this.direction * ShellTurtleBehavior.SHELL_SLIDE_SPEED);
      if (isStomp) {
        player.bounceFromStomp();
      }
      audioSystem.playShellKick();
      ctx.onFloatingText(sprite.x, sprite.y - 24, 'CALCIO!', '#ffd166');
      return 'kicked';
    }

    return hurtPlayerFromContact(ctx, player);
  }
}

// ---------------------------------------------------------------------------
// 2. Lanciatore (Thrower — arc projectiles)
// ---------------------------------------------------------------------------
export class ThrowerBehavior implements EnemyBehavior {
  readonly initialFrame = 1;
  readonly scale = 0.34;
  readonly hitbox = { w: 92, h: 144, ox: 50, oy: 45 };
  readonly allowGravity = true;

  private direction: 1 | -1 = -1;
  private nextFireAt = 0;
  private isTelegraphing = false;
  private walkPhase = 0;

  init(ctx: EnemyContext): void {
    this.direction = ctx.data.facing ?? -1;
    const interval = ctx.data.fireIntervalMs ?? 2300;
    this.nextFireAt = ctx.nowMs + (ctx.data.initialDelayMs ?? interval * 0.6);
  }

  getFacing(): 1 | -1 {
    return this.direction;
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale, playerX, playerY } = ctx;
    if (timeScale < 1) {
      this.nextFireAt += (1 - timeScale) * dtSec * 1000;
    }
    const distX = Math.abs(playerX - sprite.x);
    const distY = Math.abs(playerY - sprite.y);
    const inRange = distX <= 520 && distY <= 280;

    // Short patrol or hold position
    if (data.patrolMaxX - data.patrolMinX > 16 && !this.isTelegraphing) {
      if (sprite.x <= data.patrolMinX || body.blocked.left) {
        this.direction = 1;
      } else if (sprite.x >= data.patrolMaxX || body.blocked.right) {
        this.direction = -1;
      }
      body.setVelocityX(this.direction * data.speed * timeScale);
      this.walkPhase += dtSec * timeScale * 8;
      sprite.setAngle(Math.sin(this.walkPhase) * 2.5);
    } else {
      body.setVelocityX(0);
      sprite.setAngle(0);
    }

    // Face player when in range
    const faceDir: 1 | -1 = inRange ? (playerX >= sprite.x ? 1 : -1) : this.direction;
    sprite.setFlipX(faceDir < 0);

    if (!inRange) {
      if (this.isTelegraphing) {
        this.isTelegraphing = false;
        sprite.clearTint();
      }
      return;
    }

    const timeToFire = this.nextFireAt - nowMs;
    if (timeToFire <= 320 && timeToFire > 0) {
      if (!this.isTelegraphing) {
        this.isTelegraphing = true;
        sprite.setTint(0xb5f8ff);
      }
    } else if (timeToFire <= 0) {
      this.isTelegraphing = false;
      sprite.clearTint();
      const interval = data.fireIntervalMs ?? 2300;
      this.nextFireAt = nowMs + interval;

      const launchX = sprite.x + faceDir * 18;
      const launchY = sprite.y - 16;
      const { vx, vy } = computeThrowArcVelocity(launchX, launchY, playerX, playerY);
      ctx.spawnProjectile({
        kind: 'arc',
        x: launchX,
        y: launchY,
        vx,
        vy,
      });

      // Small throw recoil hop
      if (body.blocked.down) {
        body.setVelocityY(-140);
      }
    }
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    if (isStomp) {
      ctx.onDefeat(false);
      player.bounceFromStomp();
      return 'stomped';
    }
    return hurtPlayerFromContact(ctx, player);
  }
}

// ---------------------------------------------------------------------------
// 3. Torretta Fissa (Fixed Turret — periodic linear plasma bolts)
// ---------------------------------------------------------------------------
export class TurretBehavior implements EnemyBehavior {
  readonly initialFrame = 2;
  readonly scale = 0.3;
  readonly hitbox = { w: 128, h: 112, ox: 32, oy: 77 };
  readonly allowGravity = true;

  private facing: 1 | -1 = -1;
  private nextFireAt = 0;
  private jammedUntil = 0;
  private charging = false;

  private static readonly BOLT_SPEED = 290;

  init(ctx: EnemyContext): void {
    this.facing = ctx.data.facing ?? -1;
    ctx.sprite.setFlipX(this.facing < 0);
    const interval = ctx.data.fireIntervalMs ?? 2400;
    this.nextFireAt = ctx.nowMs + (ctx.data.initialDelayMs ?? interval * 0.5);
  }

  getFacing(): 1 | -1 {
    return this.facing;
  }

  jam(nowMs: number, durationMs: number): boolean {
    this.jammedUntil = Math.max(this.jammedUntil, nowMs + durationMs);
    this.charging = false;
    return true;
  }

  onGloriaPulse(nowMs: number, durationMs = 4500): GloriaPulseResult | null {
    this.jam(nowMs, durationMs);
    return { outcome: 'jammed', label: 'TORRETTA JAM!' };
  }

  onHammerSmash(nowMs: number): { label: string } | null {
    this.jam(nowMs, 4500);
    return { label: 'STORDITA!' };
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale, playerX, playerY } = ctx;
    if (timeScale < 1) {
      this.nextFireAt += (1 - timeScale) * dtSec * 1000;
    }
    body.setVelocityX(0);
    sprite.setFlipX(this.facing < 0);

    if (nowMs < this.jammedUntil) {
      sprite.setTint(0x6d748c);
      sprite.setAngle(Math.sin(nowMs * 0.04) * 2);
      return;
    }

    sprite.setAngle(0);
    const distX = Math.abs(playerX - sprite.x);
    const distY = Math.abs(playerY - sprite.y);
    const inRange = distX <= 640 && distY <= 300;

    if (!inRange) {
      if (this.charging) {
        this.charging = false;
        sprite.clearTint();
      }
      return;
    }

    const timeToFire = this.nextFireAt - nowMs;
    if (timeToFire <= 360 && timeToFire > 0) {
      if (!this.charging) {
        this.charging = true;
        sprite.setTint(0xffc978);
      }
    } else if (timeToFire <= 0) {
      this.charging = false;
      sprite.clearTint();
      const interval = data.fireIntervalMs ?? 2400;
      this.nextFireAt = nowMs + interval;

      const muzzleX = sprite.x + this.facing * 26;
      // Altezza busto: colpisce chi cammina in piedi, ma si può schivare accucciandosi!
      const muzzleY = body.bottom - 36;
      ctx.spawnProjectile({
        kind: 'linear',
        x: muzzleX,
        y: muzzleY,
        vx: this.facing * TurretBehavior.BOLT_SPEED,
        vy: 0,
      });

      // Muzzle flash
      const flash = ctx.scene.add.circle(muzzleX, muzzleY, 10, 0xffae42, 0.85).setDepth(22);
      ctx.scene.tweens.add({
        targets: flash,
        scale: 1.8,
        alpha: 0,
        duration: 140,
        onComplete: () => flash.destroy(),
      });
    } else {
      sprite.clearTint();
    }
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    if (isStomp) {
      this.jam(ctx.nowMs, 4500);
      player.bounceFromStomp();
      audioSystem.playStomp();
      ctx.onFloatingText(ctx.sprite.x, ctx.sprite.y - 26, 'DISATTIVATA!', '#49e2ff');
      return 'jammed';
    }
    return hurtPlayerFromContact(ctx, player);
  }
}

// ---------------------------------------------------------------------------
// 4. Drone Volante / Corvo-Vespone (Lag Drone — aerial patrol + gentle dive swoop)
// ---------------------------------------------------------------------------
export class DroneBehavior implements EnemyBehavior {
  readonly initialFrame = 3;
  readonly scale = 0.28;
  readonly hitbox = { w: 116, h: 102, ox: 38, oy: 45 };
  readonly allowGravity = false;

  private direction: 1 | -1 = -1;
  private baseY = 0;
  private hoverPhase = 0;
  private swoopOffset = 0;

  init(ctx: EnemyContext): void {
    this.direction = ctx.data.facing ?? -1;
    this.baseY = ctx.data.y;
    this.hoverPhase = (ctx.data.x % 200) * 0.03;
  }

  getFacing(): 1 | -1 {
    return this.direction;
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, dtSec, timeScale, playerX, playerY } = ctx;
    if (sprite.x <= data.patrolMinX) {
      this.direction = 1;
    } else if (sprite.x >= data.patrolMaxX) {
      this.direction = -1;
    }

    body.setVelocityX(this.direction * data.speed * timeScale);
    sprite.setFlipX(this.direction < 0);
    sprite.setAngle(this.direction * 6);

    // Subtle swoop when player passes underneath
    const nearX = Math.abs(playerX - sprite.x) < 115;
    const playerBelow = playerY > this.baseY + 24 && playerY < this.baseY + 190;
    const targetSwoop = nearX && playerBelow ? 38 : 0;
    this.swoopOffset = lerp(this.swoopOffset, targetSwoop, Math.min(1, dtSec * timeScale * 4));

    this.hoverPhase += dtSec * timeScale * 4.2;
    const hoverY = this.baseY + Math.sin(this.hoverPhase) * 16 + this.swoopOffset;
    sprite.setY(hoverY);
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    if (isStomp) {
      ctx.onDefeat(false);
      player.bounceFromStomp();
      return 'stomped';
    }
    return hurtPlayerFromContact(ctx, player);
  }
}

// ---------------------------------------------------------------------------
// 5. Spinoso (Spiky — non-stompable, shell-defeatable, slowable by Gloria [E])
// ---------------------------------------------------------------------------
export class SpikyBehavior implements EnemyBehavior {
  readonly initialFrame = 5;
  readonly scale = 0.29;
  readonly hitbox = { w: 122, h: 102, ox: 35, oy: 84 };
  readonly allowGravity = true;

  private direction: 1 | -1 = -1;
  private slowedUntil = 0;
  private walkPhase = 0;

  init(ctx: EnemyContext): void {
    this.direction = ctx.data.facing ?? -1;
    this.walkPhase = (ctx.data.x % 120) * 0.05;
  }

  getFacing(): 1 | -1 {
    return this.direction;
  }

  onGloriaPulse(nowMs: number, durationMs = SPIKY_GLORIA_SLOW_MS): GloriaPulseResult | null {
    this.slowedUntil = Math.max(this.slowedUntil, nowMs + durationMs);
    return { outcome: 'slowed', label: 'RALLENTATO!' };
  }

  onHammerSmash(nowMs: number, stunMs = SPIKY_GLORIA_SLOW_MS): { label: string } | null {
    this.slowedUntil = Math.max(this.slowedUntil, nowMs + stunMs);
    return { label: 'SBALZATO!' };
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale } = ctx;
    if (sprite.x <= data.patrolMinX || body.blocked.left) {
      this.direction = 1;
    } else if (sprite.x >= data.patrolMaxX || body.blocked.right) {
      this.direction = -1;
    }

    const slowMult = computeSpikySpeedMultiplier(nowMs, this.slowedUntil);
    const effectiveScale = timeScale * slowMult;
    body.setVelocityX(this.direction * data.speed * effectiveScale);
    sprite.setFlipX(this.direction < 0);
    this.walkPhase += dtSec * effectiveScale * 10;
    sprite.setAngle(Math.sin(this.walkPhase) * 3.5);

    if (slowMult < 1) {
      sprite.setTint(0x9be8ff);
    } else {
      sprite.clearTint();
    }
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    const outcome = resolveSpikyPlayerHit({
      isStomp,
      isInvulnerable: player.isInvulnerable(ctx.nowMs),
    });
    if (outcome === 'ignored') return 'ignored';

    if (isStomp) {
      ctx.onFloatingText(ctx.sprite.x, ctx.sprite.y - 26, 'SPINE!', '#ff5983');
    }
    return hurtPlayerFromContact(ctx, player);
  }
}

// ---------------------------------------------------------------------------
// 6. Caricatore (Charger — patrol -> sightline telegraph -> charge -> 2.5s stun)
// ---------------------------------------------------------------------------
export class ChargerBehavior implements EnemyBehavior {
  readonly initialFrame = 6;
  readonly scale = 0.32;
  readonly hitbox = { w: 128, h: 108, ox: 32, oy: 78 };
  readonly allowGravity = true;

  private fsm: ChargerFsmState = createChargerFsm(-1);
  private walkPhase = 0;
  private stunStars: Phaser.GameObjects.Arc[] = [];

  init(ctx: EnemyContext): void {
    this.fsm = createChargerFsm(ctx.data.facing ?? -1);
    this.walkPhase = (ctx.data.x % 110) * 0.04;
  }

  getFacing(): 1 | -1 {
    return this.fsm.direction;
  }

  isVulnerableState(): boolean {
    return this.fsm.state === 'stunned';
  }

  onHammerSmash(nowMs: number, stunMs = CHARGER_STUN_MS): { label: string } | null {
    this.fsm = {
      ...this.fsm,
      state: 'stunned',
      stateUntilMs: Math.max(this.fsm.stateUntilMs, nowMs + Math.max(stunMs, CHARGER_STUN_MS)),
    };
    return { label: 'STORDITO!' };
  }

  destroy(): void {
    destroyStunStars(this.stunStars);
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale, playerX, playerY } = ctx;
    if (timeScale < 1 && this.fsm.state !== 'patrol') {
      this.fsm = {
        ...this.fsm,
        stateUntilMs: this.fsm.stateUntilMs + (1 - timeScale) * dtSec * 1000,
      };
    }

    const atPlatformEdge =
      (this.fsm.direction < 0 && sprite.x <= data.patrolMinX + 4) ||
      (this.fsm.direction > 0 && sprite.x >= data.patrolMaxX - 4);

    const step = stepChargerFsm(this.fsm, {
      nowMs,
      enemyX: sprite.x,
      enemyY: sprite.y,
      playerX,
      playerY,
      patrolMinX: data.patrolMinX,
      patrolMaxX: data.patrolMaxX,
      blockedLeft: body.blocked.left,
      blockedRight: body.blocked.right,
      atPlatformEdge,
    });
    this.fsm = step.fsm;

    if (step.event === 'start_telegraph') {
      ctx.onFloatingText(sprite.x, sprite.y - 30, 'GRRR!', '#ffae42');
      this.spawnSnortPuff(ctx);
      audioSystem.playBlockBump();
    } else if (step.event === 'start_charge') {
      audioSystem.playShellKick();
    } else if (step.event === 'impact_stun') {
      ctx.onFloatingText(sprite.x, sprite.y - 30, 'STORDITO!', '#ffe066');
      audioSystem.playBlockBump();
      ctx.scene.cameras.main.shake(60, 0.0035);
      // Small recoil hop on impact
      if (body.blocked.down) {
        body.setVelocityY(-180);
      }
    }

    sprite.setFlipX(this.fsm.direction < 0);

    if (this.fsm.state === 'patrol') {
      body.setVelocityX(this.fsm.direction * data.speed * timeScale);
      sprite.clearTint();
      this.walkPhase += dtSec * timeScale * 8;
      sprite.setAngle(Math.sin(this.walkPhase) * 2.8);
    } else if (this.fsm.state === 'telegraph') {
      body.setVelocityX(0);
      sprite.setTint(0xffb36b);
      sprite.setAngle(-this.fsm.direction * 9 + Math.sin(nowMs * 0.08) * 3);
    } else if (this.fsm.state === 'charging') {
      body.setVelocityX(this.fsm.direction * CHARGER_CHARGE_SPEED * timeScale);
      sprite.setTint(0xff7854);
      sprite.setAngle(this.fsm.direction * 7);
    } else {
      // stunned (2.5s with orbiting stars)
      body.setVelocityX(0);
      sprite.setTint(0x9ea8c8);
      sprite.setAngle(Math.sin(nowMs * 0.03) * 6);
    }

    updateStunStarsVisual(
      this.stunStars,
      ctx.scene,
      sprite.x,
      body.top - 10,
      nowMs,
      this.fsm.state === 'stunned',
      0xffe066,
    );
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    const outcome = resolveChargerPlayerHit(this.fsm.state, isStomp);
    if (outcome === 'stomped') {
      this.destroy();
      ctx.onDefeat(false);
      player.bounceFromStomp();
      return 'stomped';
    }
    if (outcome === 'blocked') {
      player.bounceFromStomp(-440);
      audioSystem.playBlockBump();
      ctx.onFloatingText(ctx.sprite.x, ctx.sprite.y - 28, 'CORAZZATO!', '#ffb36b');
      return 'blocked';
    }
    return hurtPlayerFromContact(ctx, player);
  }

  private spawnSnortPuff(ctx: EnemyContext): void {
    const px = ctx.sprite.x + this.fsm.direction * 22;
    const py = ctx.sprite.y - 4;
    for (let i = 0; i < 2; i++) {
      const puff = ctx.scene.add
        .circle(px, py - i * 6, 6 + i * 2, 0xfff0d4, 0.85)
        .setDepth(23);
      ctx.scene.tweens.add({
        targets: puff,
        x: px + this.fsm.direction * (16 + i * 10),
        y: py - 14 - i * 8,
        scale: 1.7,
        alpha: 0,
        duration: 280,
        ease: 'Quad.Out',
        onComplete: () => puff.destroy(),
      });
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Scudato (Shield Guard — blocks front stomps & shells, weak behind or Gloria [E])
// ---------------------------------------------------------------------------
export class ShieldGuardBehavior implements EnemyBehavior {
  readonly initialFrame = 7;
  readonly scale = 0.33;
  readonly hitbox = { w: 112, h: 138, ox: 40, oy: 49 };
  readonly allowGravity = true;

  private direction: 1 | -1 = -1;
  private disarmedUntil = 0;
  private walkPhase = 0;
  private stunStars: Phaser.GameObjects.Arc[] = [];

  init(ctx: EnemyContext): void {
    this.direction = ctx.data.facing ?? -1;
    this.walkPhase = (ctx.data.x % 90) * 0.05;
  }

  getFacing(): 1 | -1 {
    return this.direction;
  }

  isVulnerableState(nowMs: number): boolean {
    return nowMs < this.disarmedUntil;
  }

  destroy(): void {
    destroyStunStars(this.stunStars);
  }

  onGloriaPulse(nowMs: number, durationMs = SHIELD_GUARD_DISARM_MS): GloriaPulseResult | null {
    this.disarmedUntil = Math.max(this.disarmedUntil, nowMs + durationMs);
    return { outcome: 'disarmed', label: 'SCUDO DISARMATO!' };
  }

  onHammerSmash(nowMs: number, stunMs = SHIELD_GUARD_DISARM_MS): { label: string } | null {
    this.disarmedUntil = Math.max(
      this.disarmedUntil,
      nowMs + Math.max(stunMs, SHIELD_GUARD_DISARM_MS),
    );
    return { label: 'SCUDO ROTTO!' };
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale } = ctx;
    const disarmed = nowMs < this.disarmedUntil;

    if (disarmed) {
      body.setVelocityX(0);
      sprite.setTint(0x9ca6c4);
      sprite.setAngle(Math.sin(nowMs * 0.032) * 5);
    } else {
      if (data.patrolMaxX - data.patrolMinX > 12) {
        if (sprite.x <= data.patrolMinX || body.blocked.left) {
          this.direction = 1;
        } else if (sprite.x >= data.patrolMaxX || body.blocked.right) {
          this.direction = -1;
        }
        body.setVelocityX(this.direction * data.speed * timeScale);
        this.walkPhase += dtSec * timeScale * 6.5;
        sprite.setAngle(Math.sin(this.walkPhase) * 1.8);
      } else {
        body.setVelocityX(0);
        sprite.setAngle(0);
      }
      sprite.clearTint();
    }

    sprite.setFlipX(this.direction < 0);
    updateStunStarsVisual(
      this.stunStars,
      ctx.scene,
      sprite.x,
      body.top - 10,
      nowMs,
      disarmed,
      0x7bf1e8,
    );
  }

  onShellHit(ctx: EnemyContext, shellX: number): 'defeated' | 'deflected' {
    const disarmed = ctx.nowMs < this.disarmedUntil;
    const res = resolveShieldGuardShellHit({
      enemyX: ctx.sprite.x,
      enemyFacing: this.direction,
      shellX,
      isDisarmed: disarmed,
    });
    if (res === 'deflected') {
      audioSystem.playBlockBump();
      ctx.onFloatingText(ctx.sprite.x, ctx.sprite.y - 28, 'RESPINTO!', '#7bf1e8');
      return 'deflected';
    }
    this.destroy();
    return 'defeated';
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    const disarmed = ctx.nowMs < this.disarmedUntil;
    const outcome = resolveShieldGuardPlayerHit({
      enemyX: ctx.sprite.x,
      enemyFacing: this.direction,
      playerX: player.sprite.x,
      isStomp,
      isDisarmed: disarmed,
    });

    if (outcome === 'stomped') {
      this.destroy();
      ctx.onDefeat(false);
      player.bounceFromStomp();
      return 'stomped';
    }

    if (outcome === 'blocked') {
      player.bounceFromStomp(-420);
      player.body.setVelocityX(this.direction * 220);
      audioSystem.playBlockBump();
      ctx.onFloatingText(ctx.sprite.x, ctx.sprite.y - 28, 'SCUDO!', '#49e2ff');
      return 'blocked';
    }

    return hurtPlayerFromContact(ctx, player);
  }
}

// ---------------------------------------------------------------------------
// 8. Salterino (Hopper — pauses & parabolic hops; mid-air stomp grants super-bounce)
// ---------------------------------------------------------------------------
export class HopperBehavior implements EnemyBehavior {
  readonly initialFrame = 8;
  readonly scale = 0.3;
  readonly hitbox = { w: 112, h: 108, ox: 40, oy: 78 };
  readonly allowGravity = true;

  private fsm: HopperFsmState = createHopperFsm(-1);

  init(ctx: EnemyContext): void {
    const delay = ctx.data.initialDelayMs ?? 350 + (ctx.data.x % 400);
    this.fsm = createHopperFsm(ctx.data.facing ?? -1, ctx.nowMs, delay);
  }

  getFacing(): 1 | -1 {
    return this.fsm.direction;
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, timeScale } = ctx;
    if (timeScale < 1 && this.fsm.state === 'paused') {
      this.fsm = {
        ...this.fsm,
        nextHopAtMs: this.fsm.nextHopAtMs + (1 - timeScale) * dtSec * 1000,
      };
    }

    const isGrounded = body.blocked.down || body.touching.down;
    const step = stepHopperFsm(this.fsm, {
      nowMs,
      isGrounded,
      enemyX: sprite.x,
      patrolMinX: data.patrolMinX,
      patrolMaxX: data.patrolMaxX,
      blockedLeft: body.blocked.left,
      blockedRight: body.blocked.right,
    });
    this.fsm = step.fsm;

    if (step.event === 'hop') {
      body.setVelocityY(HOPPER_JUMP_VELOCITY);
      body.setVelocityX(this.fsm.direction * Math.max(115, data.speed) * timeScale);
      sprite.setScale(this.scale * 0.9, this.scale * 1.12);
      ctx.scene.tweens.add({
        targets: sprite,
        scaleX: this.scale,
        scaleY: this.scale,
        duration: 180,
        ease: 'Quad.Out',
      });
    } else if (step.event === 'landed') {
      body.setVelocityX(0);
      sprite.setScale(this.scale * 1.15, this.scale * 0.85);
      ctx.scene.tweens.add({
        targets: sprite,
        scaleX: this.scale,
        scaleY: this.scale,
        duration: 160,
        ease: 'Back.Out',
      });
    } else if (this.fsm.state === 'airborne') {
      if (body.blocked.left) {
        this.fsm = { ...this.fsm, direction: 1 };
      } else if (body.blocked.right) {
        this.fsm = { ...this.fsm, direction: -1 };
      }
      body.setVelocityX(this.fsm.direction * Math.max(115, data.speed) * timeScale);
      sprite.setAngle(clamp(body.velocity.y * 0.025 * this.fsm.direction, -14, 14));
    } else {
      body.setVelocityX(0);
      const timeUntilHop = this.fsm.nextHopAtMs - nowMs;
      // Anticipation crouch just before jumping
      if (timeUntilHop > 0 && timeUntilHop < 200) {
        sprite.setAngle(0);
        sprite.setScale(this.scale * 1.08, this.scale * 0.92);
      } else {
        sprite.setAngle(0);
        sprite.setScale(this.scale, this.scale);
      }
    }

    sprite.setFlipX(this.fsm.direction < 0);
  }

  onPlayerCollision(
    ctx: EnemyContext,
    player: Player,
    isStomp: boolean,
  ): EnemyCollisionResult {
    if (isStomp) {
      const isAirborne =
        this.fsm.state === 'airborne' || !(ctx.body.blocked.down || ctx.body.touching.down);
      const { bounceVelocity, isSuperBounce } = computeHopperStompBounce(isAirborne);
      ctx.onDefeat(false);
      player.bounceFromStomp(bounceVelocity);
      if (isSuperBounce) {
        audioSystem.playSpring();
        ctx.onFloatingText(ctx.sprite.x, ctx.sprite.y - 34, 'SUPER SALTO!', '#7bf1e8');
      }
      return 'stomped';
    }
    return hurtPlayerFromContact(ctx, player);
  }
}

export function createEnemyBehavior(kind: EnemyKind): EnemyBehavior {
  switch (kind) {
    case 'shell_turtle':
      return new ShellTurtleBehavior();
    case 'thrower':
      return new ThrowerBehavior();
    case 'turret':
      return new TurretBehavior();
    case 'lag_drone':
      return new DroneBehavior();
    case 'spiky':
      return new SpikyBehavior();
    case 'charger':
      return new ChargerBehavior();
    case 'shield_guard':
      return new ShieldGuardBehavior();
    case 'hopper':
      return new HopperBehavior();
  }
}
