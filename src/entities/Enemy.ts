import Phaser from 'phaser';
import type { EnemySpawnData } from '@/data/types';
import { audioSystem } from '@/systems/AudioSystem';
import {
  createEnemyBehavior,
  type EnemyBehavior,
  type EnemyCollisionResult,
  type EnemyContext,
} from './EnemyBehaviors';
import type { Player } from './Player';
import type { ProjectileSpawnConfig } from './Projectile';

export class Enemy {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public readonly data: EnemySpawnData;
  public alive = true;

  private readonly scene: Phaser.Scene;
  private readonly behavior: EnemyBehavior;

  constructor(scene: Phaser.Scene, data: EnemySpawnData) {
    this.scene = scene;
    this.data = data;
    this.behavior = createEnemyBehavior(data.kind);

    this.sprite = scene.physics.add.sprite(
      data.x,
      data.y,
      'enemies',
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
      this.makeContext(scene.time.now, 0, data.x - 100, data.y, () => undefined, () => undefined),
    );
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  isSlidingShell(): boolean {
    return this.alive && Boolean(this.behavior.isShellSliding?.());
  }

  jam(nowMs: number, durationMs = 4500): boolean {
    if (!this.alive || !this.behavior.jam) return false;
    return this.behavior.jam(nowMs, durationMs);
  }

  update(
    nowMs: number,
    dtSec: number,
    playerX: number,
    playerY: number,
    spawnProjectile: (config: ProjectileSpawnConfig) => void,
    onFloatingText: (x: number, y: number, label: string, color: string) => void,
  ): void {
    if (!this.alive) return;
    const ctx = this.makeContext(nowMs, dtSec, playerX, playerY, spawnProjectile, onFloatingText);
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
    const isStomp =
      playerBody.velocity.y > 0 && playerBody.bottom <= enemyBody.center.y + 16;

    const ctx = this.makeContext(
      nowMs,
      0,
      player.sprite.x,
      player.sprite.y,
      () => undefined,
      onFloatingText,
    );
    return this.behavior.onPlayerCollision(ctx, player, isStomp);
  }

  defeatByShell(): boolean {
    if (!this.alive) return false;
    this.defeat(true);
    return true;
  }

  private defeat(spinOut = false): void {
    if (!this.alive) return;
    this.alive = false;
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
      playerX,
      playerY,
      spawnProjectile,
      onFloatingText,
      onDefeat: (spinOut) => this.defeat(spinOut),
    };
  }
}
