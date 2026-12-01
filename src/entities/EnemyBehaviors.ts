import type Phaser from 'phaser';
import { PHYSICS } from '@/core/Constants';
import type { EnemyKind, EnemySpawnData } from '@/data/types';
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
export type EnemyCollisionResult = 'stomped' | 'kicked' | 'jammed' | 'hurt' | 'ignored';

export interface EnemyContext {
  scene: Phaser.Scene;
  sprite: Phaser.Physics.Arcade.Sprite;
  body: Phaser.Physics.Arcade.Body;
  data: EnemySpawnData;
  nowMs: number;
  dtSec: number;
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
  isShellSliding?(): boolean;
  jam?(nowMs: number, durationMs: number): boolean;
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
  private walkPhase = 0;

  private static readonly SHELL_SLIDE_SPEED = 440;
  private static readonly SHELL_WAKE_MS = 5600;
  private static readonly KICK_GRACE_MS = 200;

  init(ctx: EnemyContext): void {
    this.direction = ctx.data.facing ?? -1;
    this.walkPhase = (ctx.data.x % 120) * 0.05;
  }

  isShellSliding(): boolean {
    return this.state === 'shell_sliding';
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec } = ctx;

    if (this.state === 'walking') {
      if (sprite.x <= data.patrolMinX || body.blocked.left) {
        this.direction = 1;
      } else if (sprite.x >= data.patrolMaxX || body.blocked.right) {
        this.direction = -1;
      }
      body.setVelocityX(this.direction * data.speed);
      // Sheet faces right by default -> flipX when going left
      sprite.setFlipX(this.direction < 0);
      this.walkPhase += dtSec * 9;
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
    body.setVelocityX(this.direction * ShellTurtleBehavior.SHELL_SLIDE_SPEED);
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

    // hurt
    if (player.isInvulnerable(nowMs)) return 'ignored';
    const knockDir = player.sprite.x < sprite.x ? -1 : 1;
    return player.hurt(nowMs, knockDir) ? 'hurt' : 'ignored';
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

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, playerX, playerY } = ctx;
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
      body.setVelocityX(this.direction * data.speed);
      this.walkPhase += dtSec * 8;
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
    if (player.isInvulnerable(ctx.nowMs)) return 'ignored';
    const knockDir = player.sprite.x < ctx.sprite.x ? -1 : 1;
    return player.hurt(ctx.nowMs, knockDir) ? 'hurt' : 'ignored';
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

  jam(nowMs: number, durationMs: number): boolean {
    this.jammedUntil = Math.max(this.jammedUntil, nowMs + durationMs);
    this.charging = false;
    return true;
  }

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, playerX, playerY } = ctx;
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
    if (player.isInvulnerable(ctx.nowMs)) return 'ignored';
    const knockDir = player.sprite.x < ctx.sprite.x ? -1 : 1;
    return player.hurt(ctx.nowMs, knockDir) ? 'hurt' : 'ignored';
  }
}

// ---------------------------------------------------------------------------
// 4. Drone Volante (Lag Drone — aerial patrol + gentle dive swoop)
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

  update(ctx: EnemyContext): void {
    const { sprite, body, data, nowMs, dtSec, playerX, playerY } = ctx;
    if (sprite.x <= data.patrolMinX) {
      this.direction = 1;
    } else if (sprite.x >= data.patrolMaxX) {
      this.direction = -1;
    }

    body.setVelocityX(this.direction * data.speed);
    sprite.setFlipX(this.direction < 0);
    sprite.setAngle(this.direction * 6);

    // Subtle swoop when player passes underneath
    const nearX = Math.abs(playerX - sprite.x) < 115;
    const playerBelow = playerY > this.baseY + 24 && playerY < this.baseY + 190;
    const targetSwoop = nearX && playerBelow ? 38 : 0;
    this.swoopOffset = lerp(this.swoopOffset, targetSwoop, Math.min(1, dtSec * 4));

    const hoverY =
      this.baseY + Math.sin(nowMs * 0.0042 + this.hoverPhase) * 16 + this.swoopOffset;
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
    if (player.isInvulnerable(ctx.nowMs)) return 'ignored';
    const knockDir = player.sprite.x < ctx.sprite.x ? -1 : 1;
    return player.hurt(ctx.nowMs, knockDir) ? 'hurt' : 'ignored';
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
  }
}
