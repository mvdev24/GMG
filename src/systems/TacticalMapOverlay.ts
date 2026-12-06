import Phaser from 'phaser';
import { PHYSICS } from '@/core/Constants';
import { TACTICAL_MAP_RADIUS, TACTICAL_MAP_SLOW_FACTOR } from '@/data/abilities';
import type { LevelDefinition } from '@/data/types';
import type { Enemy } from '@/entities/Enemy';
import { computeThrowArcVelocity, HOPPER_JUMP_VELOCITY } from '@/entities/EnemyBehaviors';
import type { ProjectileManager } from '@/entities/Projectile';
import type { ConstructionController } from './ConstructionController';
import type { EnvironmentController } from './EnvironmentController';
import type { InteractiveBlocksController } from './InteractiveBlocksController';
import type { SecretsController } from './SecretsController';

export interface TacticalMapOverlayDeps {
  levelDef: LevelDefinition;
  projectiles: ProjectileManager;
  environment: EnvironmentController;
  construction: ConstructionController;
  blocks: InteractiveBlocksController;
  secrets: SecretsController;
  getEnemies(): readonly Enemy[];
}

/**
 * Overlay grafico della Mappa Tattica di Gloria (GP-2): traiettorie proiettili/nemici, trappole,
 * blocchi nascosti, muri segreti, piattaforme a crollo e P-Switch. Estratto da `LevelScene` (GP-4).
 */
export class TacticalMapOverlay {
  private readonly gfx: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    private readonly deps: TacticalMapOverlayDeps,
  ) {
    this.gfx = scene.add.graphics().setDepth(23);
  }

  clear(): void {
    this.gfx.clear();
  }

  destroy(): void {
    this.gfx.destroy();
  }

  render(nowMs: number, player: Phaser.Physics.Arcade.Sprite): void {
    const g = this.gfx;
    g.clear();

    const px = player.x;
    const py = player.y;
    const pulse = 0.65 + Math.sin(nowMs * 0.012) * 0.25;

    // 1. Cerchio tattico dorato attorno a Gloria
    g.lineStyle(2, 0xffd166, 0.34 * pulse);
    g.strokeCircle(px, py, TACTICAL_MAP_RADIUS);
    g.lineStyle(1.5, 0x7bf1e8, 0.28 * pulse);
    g.strokeCircle(px, py, TACTICAL_MAP_RADIUS * 0.55);

    // 2. Traiettorie proiettili attivi (lineari e paraboliche)
    const activeProjs = this.deps.projectiles.getActiveProjectiles();
    const arcEffectiveG =
      (PHYSICS.GRAVITY_Y - 480) * TACTICAL_MAP_SLOW_FACTOR * TACTICAL_MAP_SLOW_FACTOR;
    for (const proj of activeProjs) {
      if (Phaser.Math.Distance.Between(px, py, proj.x, proj.y) > TACTICAL_MAP_RADIUS + 140) {
        continue;
      }
      g.lineStyle(2, 0xffd166, 0.85);
      g.strokeCircle(proj.x, proj.y, 13);
      for (let step = 1; step <= 8; step++) {
        const t = step * 0.12;
        const nx = proj.x + proj.vx * t;
        const ny =
          proj.kind === 'arc'
            ? proj.y + proj.vy * t + 0.5 * arcEffectiveG * t * t
            : proj.y + proj.vy * t;
        g.fillStyle(0xffe58a, Math.max(0.2, 0.9 - step * 0.09));
        g.fillCircle(nx, ny, 3.2);
      }
    }

    // 3. Traiettorie & pattuglie nemici vicini
    for (const enemy of this.deps.getEnemies()) {
      if (!enemy.alive) continue;
      const ex = enemy.sprite.x;
      const ey = enemy.sprite.y;
      if (Phaser.Math.Distance.Between(px, py, ex, ey) > TACTICAL_MAP_RADIUS + 80) continue;

      g.lineStyle(2, 0xffb84d, 0.72 * pulse);
      g.strokeCircle(ex, ey, 22);

      if (enemy.data.kind === 'turret') {
        const dir = enemy.data.facing ?? -1;
        const muzzleX = ex + dir * 26;
        const muzzleY = enemy.body.bottom - 36;
        for (let d = 18; d <= 260; d += 22) {
          g.fillStyle(0xff8c42, 0.72);
          g.fillCircle(muzzleX + dir * d, muzzleY, 2.5);
        }
      } else if (enemy.data.kind === 'thrower') {
        const faceDir: 1 | -1 = px >= ex ? 1 : -1;
        const lx = ex + faceDir * 18;
        const ly = ey - 16;
        const { vx, vy } = computeThrowArcVelocity(lx, ly, px, py);
        const effG = PHYSICS.GRAVITY_Y - 480;
        for (let s = 1; s <= 7; s++) {
          const t = s * 0.1;
          const ax = lx + vx * t;
          const ay = ly + vy * t + 0.5 * effG * t * t;
          g.fillStyle(0x7bf1e8, 0.65);
          g.fillCircle(ax, ay, 2.6);
        }
      } else if (enemy.data.kind === 'charger') {
        const dir = enemy.getFacing();
        g.lineStyle(2.5, enemy.isVulnerableState(nowMs) ? 0xffe066 : 0xff6b6b, 0.85 * pulse);
        g.lineBetween(ex, ey, ex + dir * 165, ey);
        g.fillStyle(0xff6b6b, 0.85 * pulse);
        g.fillTriangle(
          ex + dir * 174,
          ey,
          ex + dir * 160,
          ey - 6,
          ex + dir * 160,
          ey + 6,
        );
      } else if (enemy.data.kind === 'shield_guard') {
        const dir = enemy.getFacing();
        if (!enemy.isVulnerableState(nowMs)) {
          // Blue front shield indicator & golden weak-back chevron
          g.lineStyle(3, 0x49e2ff, 0.9 * pulse);
          g.lineBetween(ex + dir * 22, ey - 20, ex + dir * 22, ey + 18);
          g.fillStyle(0xffe066, 0.9 * pulse);
          g.fillTriangle(ex - dir * 24, ey, ex - dir * 34, ey - 6, ex - dir * 34, ey + 6);
        }
      } else if (enemy.data.kind === 'hopper') {
        const dir = enemy.getFacing();
        const vx = dir * Math.max(115, enemy.data.speed);
        const vy = HOPPER_JUMP_VELOCITY;
        for (let s = 1; s <= 6; s++) {
          const t = s * 0.095;
          const hx = ex + vx * t;
          const hy = ey + vy * t + 0.5 * PHYSICS.GRAVITY_Y * t * t;
          g.fillStyle(0x7bf1e8, 0.72);
          g.fillCircle(hx, hy, 2.6);
        }
      } else if (enemy.data.kind === 'spiky') {
        // Crimson no-stomp hazard ring + patrol line
        g.lineStyle(2.5, 0xff4d6d, 0.9 * pulse);
        g.strokeCircle(ex, ey, 26);
        g.lineStyle(1.8, 0xff8599, 0.6);
        g.lineBetween(enemy.data.patrolMinX, ey + 10, enemy.data.patrolMaxX, ey + 10);
      } else {
        // Linea di pattuglia per Guscio / Drone
        g.lineStyle(1.8, 0xffd166, 0.55);
        g.lineBetween(enemy.data.patrolMinX, ey + 10, enemy.data.patrolMaxX, ey + 10);
        g.fillStyle(0xffd166, 0.8);
        g.fillCircle(enemy.data.patrolMinX, ey + 10, 3);
        g.fillCircle(enemy.data.patrolMaxX, ey + 10, 3);
      }
    }


    // 4. Evidenziazione trappole (hazards)
    // (vedi sotto: hazards, blocchi nascosti, muri segreti, crollo e P-Switch)
    this.renderStaticHighlights(g, px, py, nowMs, pulse);
  }

  private renderStaticHighlights(
    g: Phaser.GameObjects.Graphics,
    px: number,
    py: number,
    nowMs: number,
    pulse: number,
  ): void {
    for (const h of this.deps.levelDef.hazards) {
      const hx = h.x + h.width / 2;
      const hy = h.y + h.height / 2;
      if (Phaser.Math.Distance.Between(px, py, hx, hy) > TACTICAL_MAP_RADIUS + 80) continue;
      g.lineStyle(2.5, 0xff4d6d, 0.9 * pulse);
      g.strokeRect(h.x - 2, h.y - 2, h.width + 4, h.height + 4);
      g.fillStyle(0xff4d6d, 0.18 * pulse);
      g.fillRect(h.x, h.y, h.width, h.height);
      // Segnale triangolare sopra la trappola
      g.fillStyle(0xffd166, 0.92 * pulse);
      g.fillTriangle(hx, h.y - 18, hx - 7, h.y - 6, hx + 7, h.y - 6);
    }

    this.deps.blocks.renderTacticalHighlights(g, px, py, nowMs, pulse);
    this.deps.secrets.renderTacticalHighlights(g, px, py, pulse);
    this.deps.environment.renderTacticalHighlights(g, px, py, pulse);
    this.deps.construction.renderTacticalHighlights(g, px, py, pulse);
  }
}
