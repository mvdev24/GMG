import Phaser from 'phaser';
import { TILE_SIZE, uiTextStyle } from '@/core/Constants';
import type { Player } from '@/entities/Player';
import type { AtmosphereSystem } from './AtmosphereSystem';
import { audioSystem } from './AudioSystem';
import { HALF_TILE, HD_TILE_SCALE, type LevelControllerContext } from './LevelControllerContext';
import { detectTouchDevice } from './ViewportLayout';

/** Frame 3-slice (bordo sinistro / centro / bordo destro) per le piattaforme fluttuanti. */
export function resolvePlatformTileFrame(tileIndex: number, col: number, cols: number): number {
  if (cols < 2) return tileIndex;
  if (tileIndex === 0) {
    if (col === 0) return 16;
    if (col === cols - 1) return 17;
    return 0;
  }
  if (tileIndex === 3) {
    if (col === 0) return 18;
    if (col === cols - 1) return 20;
    return 19;
  }
  if (tileIndex === 4) {
    if (col === 0) return 21;
    if (col === cols - 1) return 23;
    return 22;
  }
  return tileIndex;
}

export interface LevelGeometryHooks {
  /** Un checkpoint è stato attivato: aggiorna il punto di respawn. */
  onCheckpoint(x: number, y: number): void;
  /** Il giocatore è a 0 HP (trappola): respawn al checkpoint con cuori pieni. */
  onPlayerDown(nowMs: number): void;
}

/**
 * Geometria statica del livello: piattaforme solide / one-way, trappole (hazards) e checkpoint.
 * (Le pedane mobili restano in `LevelScene`: `friction.x = 1`, one-way top, sync in `postupdate`.)
 */
export class LevelGeometryBuilder {
  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly levelDef: LevelControllerContext['levelDef'];
  private readonly tilesetKey: string;

  constructor(
    private readonly ctx: LevelControllerContext,
    private readonly solidBodies: Phaser.Physics.Arcade.StaticGroup,
    private readonly oneWayBodies: Phaser.Physics.Arcade.StaticGroup,
    private readonly hooks: LevelGeometryHooks,
  ) {
    this.scene = ctx.scene;
    this.atmosphere = ctx.atmosphere;
    this.levelDef = ctx.levelDef;
    this.tilesetKey = ctx.tilesetKey;
  }

  private get player(): Player {
    return this.ctx.getPlayer();
  }

  buildPlatforms(): void {
    const mobileLightBudget = detectTouchDevice();

    for (const p of this.levelDef.platforms) {
      const cols = Math.ceil(p.width / TILE_SIZE);
      const rows = Math.ceil(p.height / TILE_SIZE);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let frame =
            r === 0
              ? resolvePlatformTileFrame(p.tileIndex, c, cols)
              : (p.fillTileIndex ?? p.tileIndex);
          // Populate apartment facade interiors with warm/dark windows
          if (r > 0 && p.fillTileIndex === 1 && c > 0 && c < cols - 1) {
            if (r % 2 === 1 && c % 2 === 1) {
              frame = (r + c) % 3 === 0 ? 13 : 2;
            }
          }
          const tx = p.x + c * TILE_SIZE + HALF_TILE;
          const ty = p.y + r * TILE_SIZE + HALF_TILE;
          this.scene.add
            .image(tx, ty, this.tilesetKey, frame)
            .setScale(HD_TILE_SCALE)
            .setDepth(2);

          // Soft warm amber glow halo & diagonal light cone on lit windows
          // Grouped on separate depths (3 vs 3.2) so WebGL batches each texture cleanly
          if (frame === 2) {
            this.atmosphere.addSoftGlow(tx, ty, 38, 0xffbe55, 0.24, 3);
            const coneStep = mobileLightBudget ? 4 : 2;
            if ((r + c) % coneStep === 0) {
              this.atmosphere.addWindowLightCone(tx, ty + 10, c % 4 === 1, 0.13, 3.2);
            }
          }
        }
      }

      // Soft ambient halo behind floating platforms (grouped at depth 0.5 to avoid breaking tile batch)
      if (this.levelDef.worldId === 1) {
        if (p.tileIndex === 3) {
          this.atmosphere.addSoftGlow(
            p.x + p.width / 2,
            p.y + HALF_TILE,
            Math.max(48, p.width * 0.56),
            0x49d4ff,
            0.16,
            0.5,
          );
        } else if (p.tileIndex === 4) {
          this.atmosphere.addSoftGlow(
            p.x + p.width / 2,
            p.y + HALF_TILE,
            Math.max(52, p.width * 0.56),
            0xff4cd8,
            0.18,
            0.5,
          );
        }
      } else if (p.tileIndex === 4) {
        this.atmosphere.addSoftGlow(
          p.x + p.width / 2,
          p.y + HALF_TILE,
          Math.max(48, p.width * 0.5),
          0xffb852,
          0.11,
          0.5,
        );
      }

      // Rooftop / borgo surface decoration on same depth/texture (depth 2) for 1 WebGL batch
      if (p.tileIndex === 0 && p.width >= 320) {
        this.scene.add
          .image(p.x + 48, p.y - HALF_TILE, this.tilesetKey, 11)
          .setScale(HD_TILE_SCALE)
          .setDepth(2);
        if (p.width >= 480) {
          this.scene.add
            .image(p.x + p.width - 52, p.y - HALF_TILE, this.tilesetKey, 11)
            .setScale(HD_TILE_SCALE)
            .setFlipX(true)
            .setDepth(2);
        }
        for (let rx = 96; rx < p.width - 64; rx += 64) {
          this.scene.add
            .image(p.x + rx, p.y - HALF_TILE, this.tilesetKey, 12)
            .setScale(HD_TILE_SCALE)
            .setDepth(2);
        }
      }

      const zone = this.scene.add.zone(p.x + p.width / 2, p.y + p.height / 2, p.width, p.height);
      if (p.oneWay) {
        this.oneWayBodies.add(zone);
        const body = zone.body as Phaser.Physics.Arcade.StaticBody;
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
      } else {
        this.solidBodies.add(zone);
      }
    }
  }

  buildCheckpoints(): void {
    for (const cp of this.levelDef.checkpoints) {
      const lantern = this.scene.add
        .image(cp.x + HALF_TILE, cp.y + HALF_TILE, this.tilesetKey, 15)
        .setScale(HD_TILE_SCALE)
        .setDepth(4);
      const idleGlow = this.atmosphere.addSoftGlow(
        lantern.x,
        lantern.y - 6,
        32,
        0xffc857,
        0.26,
        3,
        { scaleTo: 1.12, alphaTo: 0.16, duration: 1500 },
      );
      const zone = this.scene.add.zone(cp.x + HALF_TILE, cp.y, 48, 64);
      this.scene.physics.add.existing(zone, true);

      let triggered = false;
      this.scene.physics.add.overlap(this.player.sprite, zone, () => {
        if (triggered) return;
        triggered = true;
        this.hooks.onCheckpoint(cp.x + HALF_TILE, cp.y - HALF_TILE);
        audioSystem.playCoin();

        idleGlow.destroy();
        this.atmosphere.addSoftGlow(lantern.x, lantern.y - 6, 46, 0xffe478, 0.44, 3, {
          scaleTo: 1.24,
          alphaTo: 0.24,
          duration: 900,
        });
        this.atmosphere.emitCoinSparkle(lantern.x, lantern.y - 8);

        const pop = this.scene.add
          .text(
            lantern.x,
            lantern.y - 32,
            'CHECKPOINT!',
            uiTextStyle({
              fontSize: '13px',
              fontStyle: 'bold',
              color: '#ffe066',
              backgroundColor: '#181226',
              padding: { x: 5, y: 2 },
            }),
          )
          .setOrigin(0.5)
          .setDepth(25);
        this.scene.tweens.add({
          targets: pop,
          y: pop.y - 28,
          alpha: 0,
          duration: 900,
          onComplete: () => pop.destroy(),
        });
      });
    }
  }

  buildHazards(): void {
    const hazardGroup = this.scene.physics.add.staticGroup();
    for (const h of this.levelDef.hazards) {
      const cols = Math.ceil(h.width / TILE_SIZE);
      for (let c = 0; c < cols; c++) {
        this.scene.add
          .image(h.x + c * TILE_SIZE + HALF_TILE, h.y + HALF_TILE, this.tilesetKey, h.tileIndex)
          .setScale(HD_TILE_SCALE)
          .setDepth(7);
      }
      const zone = this.scene.add.zone(
        h.x + h.width / 2,
        h.y + h.height / 2 + 4,
        h.width - 8,
        h.height - 8,
      );
      hazardGroup.add(zone);
    }

    this.scene.physics.add.overlap(this.player.sprite, hazardGroup, () => {
      const now = this.scene.time.now;
      const knockDir = this.player.body.velocity.x >= 0 ? -1 : 1;
      if (this.player.hurt(now, knockDir)) {
        this.ctx.emitHudState();
        if (this.player.hp <= 0) {
          this.hooks.onPlayerDown(now);
        }
      }
    });
  }
}
