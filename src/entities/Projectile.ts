import Phaser from 'phaser';
import { audioSystem } from '@/systems/AudioSystem';

export type ProjectileKind = 'arc' | 'linear';

export interface ProjectileSpawnConfig {
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  maxLifetimeMs?: number;
}

interface ProjectileRuntime {
  sprite: Phaser.Physics.Arcade.Image;
  kind: ProjectileKind;
  expiresAt: number;
}

export class ProjectileManager {
  public readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private active: ProjectileRuntime[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.ensureTextures();
    this.group = scene.physics.add.group();
  }

  private ensureTextures(): void {
    if (!this.scene.textures.exists('proj_arc')) {
      const g = this.scene.make.graphics({ x: 0, y: 0 }, false);
      // Glowing cyan-gold energy cube (matches Thrower's hand)
      g.fillStyle(0x49e2ff, 0.35);
      g.fillCircle(14, 14, 13);
      g.fillStyle(0xc88b4b, 1);
      g.fillRoundedRect(5, 5, 18, 18, 4);
      g.lineStyle(2, 0x2a1a10, 1);
      g.strokeRoundedRect(5, 5, 18, 18, 4);
      g.fillStyle(0x7ef9ff, 1);
      g.fillCircle(14, 14, 4.5);
      g.generateTexture('proj_arc', 28, 28);
      g.destroy();
    }

    if (!this.scene.textures.exists('proj_linear')) {
      const g = this.scene.make.graphics({ x: 0, y: 0 }, false);
      // Glowing orange plasma bolt (matches Turret's barrel)
      g.fillStyle(0xff6b2b, 0.35);
      g.fillEllipse(16, 8, 30, 14);
      g.fillStyle(0xff9f2e, 1);
      g.fillRoundedRect(4, 3, 24, 10, 5);
      g.fillStyle(0xfff5c0, 1);
      g.fillRoundedRect(8, 5, 16, 6, 3);
      g.generateTexture('proj_linear', 32, 16);
      g.destroy();
    }
  }

  spawn(config: ProjectileSpawnConfig, nowMs: number): Phaser.Physics.Arcade.Image {
    const key = config.kind === 'arc' ? 'proj_arc' : 'proj_linear';
    const sprite = this.scene.physics.add.image(config.x, config.y, key);
    sprite.setDepth(19);
    this.group.add(sprite);

    const body = sprite.body as Phaser.Physics.Arcade.Body;
    if (config.kind === 'arc') {
      body.setAllowGravity(true);
      body.setGravityY(-480); // Softer gravity for readable, dodgeable Mario-style lob
      body.setCircle(11, 3, 3);
    } else {
      body.setAllowGravity(false);
      body.setSize(26, 14);
      body.setOffset(3, 1);
    }

    body.setVelocity(config.vx, config.vy);
    sprite.setFlipX(config.vx < 0);

    const lifetime = config.maxLifetimeMs ?? (config.kind === 'arc' ? 2800 : 2600);
    const runtime: ProjectileRuntime = {
      sprite,
      kind: config.kind,
      expiresAt: nowMs + lifetime,
    };
    sprite.setData('projectileRuntime', runtime);
    this.active.push(runtime);
    audioSystem.playShoot();
    return sprite;
  }

  update(nowMs: number, dtSec: number): void {
    const bounds = this.scene.physics.world.bounds;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      if (!p.sprite.active) {
        this.active.splice(i, 1);
        continue;
      }
      if (p.kind === 'arc') {
        p.sprite.rotation += dtSec * 8.5;
      }
      const outOfBounds =
        p.sprite.x < -64 ||
        p.sprite.x > bounds.width + 64 ||
        p.sprite.y > bounds.height + 64;
      if (nowMs >= p.expiresAt || outOfBounds) {
        this.destroyProjectile(p.sprite, false);
        this.active.splice(i, 1);
      }
    }
  }

  deflectNear(x: number, y: number, radius: number): number {
    let deflected = 0;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      if (!p.sprite.active) {
        this.active.splice(i, 1);
        continue;
      }
      const dist = Phaser.Math.Distance.Between(x, y, p.sprite.x, p.sprite.y);
      if (dist <= radius) {
        this.destroyProjectile(p.sprite, true, 0xf57693);
        this.active.splice(i, 1);
        deflected++;
      }
    }
    return deflected;
  }

  destroyProjectile(
    sprite: Phaser.Physics.Arcade.Image,
    withBurst = true,
    burstColor?: number,
  ): void {
    if (!sprite.active) return;
    const runtime = sprite.getData('projectileRuntime') as ProjectileRuntime | undefined;
    if (withBurst) {
      const color =
        burstColor ?? (runtime?.kind === 'arc' ? 0x49e2ff : 0xff9f2e);
      const ring = this.scene.add.circle(sprite.x, sprite.y, 6, color, 0.75).setDepth(24);
      this.scene.tweens.add({
        targets: ring,
        radius: 22,
        alpha: 0,
        duration: 210,
        onComplete: () => ring.destroy(),
      });
    }
    sprite.destroy();
  }
}
