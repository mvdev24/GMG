import Phaser from 'phaser';
import { BREAKER_SMASH_STUN_MS } from '@/data/abilities';
import type { EnemySpawnData } from '@/data/types';
import { audioSystem } from '@/systems/AudioSystem';
import {
  createEnemyBehavior,
  type EnemyBehavior,
  type EnemyCollisionResult,
  type EnemyContext,
  type GloriaPulseResult,
} from './EnemyBehaviors';
import type { Player } from './Player';
import type { ProjectileSpawnConfig } from './Projectile';

export class Enemy {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public readonly data: EnemySpawnData;
  public readonly textureKey: string;
  public alive = true;

  private readonly scene: Phaser.Scene;
  private readonly behavior: EnemyBehavior;
  private hammerStunnedUntil = 0;

  constructor(scene: Phaser.Scene, data: EnemySpawnData, textureKey = 'enemies') {
    this.scene = scene;
    this.data = data;
    this.behavior = createEnemyBehavior(data.kind);
    this.textureKey = scene.textures.exists(textureKey) ? textureKey : 'enemies';

    this.sprite = scene.physics.add.sprite(
      data.x,
      data.y,
      this.textureKey,
      this.behavior.initialFrame,
    );
    this.sprite.setScale(this.behavior.scale);
    this.sprite.setDepth(18);
    this.sprite.setData('enemyInstance', this);

    const body = this.body;
    body.setSize(this.behavior.hitbox.w, this.behavior.hitbox.h);
    body.setOffset(this.behavior.hitbox.ox, this.behavior.hitbox.oy);
    body.setAllowGravity(this.behavior.allowGravity);
    if (this.behavior.immovable) {
      body.setImmovable(true);
    }

    this.behavior.init?.(
      this.makeContext(scene.time.now, 0, 1, data.x - 100, data.y, () => undefined, () => undefined),
    );
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  isSlidingShell(): boolean {
    return this.alive && Boolean(this.behavior.isShellSliding?.());
  }

  reverseShellDirection(nowMs: number): boolean {
    if (!this.alive || !this.behavior.reverseShellDirection) return false;
    return this.behavior.reverseShellDirection(nowMs);
  }

  getFacing(): 1 | -1 {
    return this.behavior.getFacing?.() ?? this.data.facing ?? -1;
  }

  isVulnerableState(nowMs: number): boolean {
    return Boolean(this.behavior.isVulnerableState?.(nowMs));
  }

  jam(nowMs: number, durationMs = 4500): boolean {
    if (!this.alive || !this.behavior.jam) return false;
    return this.behavior.jam(nowMs, durationMs);
  }

  handleGloriaPulse(nowMs: number, durationMs?: number): GloriaPulseResult | null {
    if (!this.alive || !this.behavior.onGloriaPulse) return null;
    return this.behavior.onGloriaPulse(nowMs, durationMs);
  }

  /**
   * Martello da Cantiere di Matteo (`breaker_smash`): sbalza e stordisce nemici vicini.
   */
  handleHammerSmash(
    fromX: number,
    nowMs: number,
    stunMs: number = BREAKER_SMASH_STUN_MS,
  ): { hit: boolean; label: string } {
    if (!this.alive) return { hit: false, label: '' };
    const pushDir = this.sprite.x >= fromX ? 1 : -1;
    const custom = this.behavior.onHammerSmash?.(nowMs, stunMs) ?? null;

    if (!this.behavior.immovable && this.data.kind !== 'turret') {
      this.body.setVelocityX(pushDir * 240);
      if (this.behavior.allowGravity) {
        this.body.setVelocityY(-220);
      }
    }

    if (!custom) {
      this.hammerStunnedUntil = Math.max(this.hammerStunnedUntil, nowMs + stunMs);
    }

    return {
      hit: true,
      label: custom?.label ?? 'SBALZATO!',
    };
  }

  update(
    nowMs: number,
    dtSec: number,
    playerX: number,
    playerY: number,
    spawnProjectile: (config: ProjectileSpawnConfig) => void,
    onFloatingText: (x: number, y: number, label: string, color: string) => void,
    timeScale = 1,
  ): void {
    if (!this.alive) return;
    if (nowMs < this.hammerStunnedUntil) {
      this.body.setVelocityX(this.body.velocity.x * Math.max(0, 1 - dtSec * 4.5));
      this.sprite.setTint(0xffcf87);
      this.sprite.setAngle(Math.sin(nowMs * 0.035) * 9);
      return;
    }
    if (this.hammerStunnedUntil > 0 && nowMs >= this.hammerStunnedUntil) {
      this.hammerStunnedUntil = 0;
      this.sprite.clearTint();
      this.sprite.setAngle(0);
    }
    const ctx = this.makeContext(
      nowMs,
      dtSec,
      timeScale,
      playerX,
      playerY,
      spawnProjectile,
      onFloatingText,
    );
    this.behavior.update(ctx);
  }

  handlePlayerCollision(
    player: Player,
    nowMs: number,
    onFloatingText: (x: number, y: number, label: string, color: string) => void,
  ): EnemyCollisionResult {
    if (!this.alive) return 'ignored';

    const playerBody = player.body;
    const enemyBody = this.body;

    // Mario-style stomp check: descending and feet near/above enemy upper half
    const isEnemyAirborne = !(enemyBody.blocked.down || enemyBody.touching.down);
    const stompMargin = isEnemyAirborne ? 22 : 16;
    const isStomp =
      playerBody.velocity.y > 0 && playerBody.bottom <= enemyBody.center.y + stompMargin;

    const ctx = this.makeContext(
      nowMs,
      0,
      1,
      player.sprite.x,
      player.sprite.y,
      () => undefined,
      onFloatingText,
    );
    return this.behavior.onPlayerCollision(ctx, player, isStomp);
  }

  defeatByShell(
    shellX: number,
    nowMs: number,
    onFloatingText: (x: number, y: number, label: string, color: string) => void,
  ): 'defeated' | 'deflected' | 'ignored' {
    if (!this.alive) return 'ignored';
    if (this.behavior.onShellHit) {
      const ctx = this.makeContext(
        nowMs,
        0,
        1,
        shellX,
        this.sprite.y,
        () => undefined,
        onFloatingText,
      );
      const res = this.behavior.onShellHit(ctx, shellX);
      if (res === 'deflected') {
        return 'deflected';
      }
    }
    this.defeat(true);
    return 'defeated';
  }

  /**
   * Abbattimento da power-up attivo (Flash Fotocamera / Stella Sprint): funziona su qualsiasi archetipo,
   * inclusi `spiky` e `shield_guard`. Restituisce `true` se il nemico era ancora vivo.
   */
  defeatByPower(): boolean {
    if (!this.alive) return false;
    this.defeat(true);
    return true;
  }

  destroy(): void {
    this.behavior.destroy?.();
  }

  private defeat(spinOut = false): void {
    if (!this.alive) return;
    this.alive = false;
    this.behavior.destroy?.();
    this.body.setVelocity(0, 0);
    this.body.enable = false;
    audioSystem.playStomp();

    if (spinOut) {
      this.scene.tweens.add({
        targets: this.sprite,
        y: this.sprite.y - 46,
        angle: 360,
        alpha: 0,
        duration: 420,
        ease: 'Quad.Out',
        onComplete: () => this.sprite.destroy(),
      });
    } else {
      this.scene.tweens.add({
        targets: this.sprite,
        alpha: 0,
        scaleY: this.behavior.scale * 0.25,
        duration: 300,
        onComplete: () => this.sprite.destroy(),
      });
    }
  }

  private makeContext(
    nowMs: number,
    dtSec: number,
    timeScale: number,
    playerX: number,
    playerY: number,
    spawnProjectile: (config: ProjectileSpawnConfig) => void,
    onFloatingText: (x: number, y: number, label: string, color: string) => void,
  ): EnemyContext {
    return {
      scene: this.scene,
      sprite: this.sprite,
      body: this.body,
      data: this.data,
      nowMs,
      dtSec,
      timeScale,
      playerX,
      playerY,
      spawnProjectile,
      onFloatingText,
      onDefeat: (spinOut) => this.defeat(spinOut),
    };
  }
}
