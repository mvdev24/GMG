import Phaser from 'phaser';
import { TILE_SIZE } from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import {
  BLUEPRINT_BLOCK_DURATION_MS,
  type BlueprintBlockState,
  computeBlueprintBlockPlacement,
  createBlueprintBlockState,
  isBreakableBlockInSmashRange,
  placeBlueprintBlock,
  stepBlueprintBlock,
  TACTICAL_MAP_RADIUS,
} from '@/data/abilities';
import type { BreakableBlockData } from '@/data/types';
import type { AtmosphereSystem } from './AtmosphereSystem';
import { audioSystem } from './AudioSystem';
import { HALF_TILE, HD_TILE_SCALE, type LevelControllerContext } from './LevelControllerContext';

interface BreakableBlockRuntime {
  data: BreakableBlockData;
  broken: boolean;
  colliderZone: Phaser.GameObjects.Zone;
  tiles: Phaser.GameObjects.Image[];
}

export interface BlueprintHudStatus {
  active: boolean;
  remainingMs: number;
  totalMs: number;
  warningActive: boolean;
}

/**
 * Controller modulare per le meccaniche di costruzione & demolizione (Mondo 3+):
 * - **Matteo (`breaker_smash`)**: blocchi/muri di mattoni fragili (`breakableBlocks`)
 *   spaccabili con `[E]` / `ABILITÀ` con detriti, micro-shake e monete bonus opzionali.
 * - **Gloria (`blueprint_block`)**: piattaforma blueprint temporanea (solida dall'alto,
 *   durata ~5.5s, max 1 attiva alla volta con lampeggio di avviso prima di svanire).
 */
export class ConstructionController {
  readonly blueprintBodies: Phaser.Physics.Arcade.StaticGroup;

  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly levelDef: LevelControllerContext['levelDef'];
  private readonly tilesetKey: string;

  private breakableBlocks: BreakableBlockRuntime[] = [];
  private blueprintState: BlueprintBlockState = createBlueprintBlockState();
  private blueprintZone: Phaser.GameObjects.Zone | null = null;
  private blueprintTiles: Phaser.GameObjects.Image[] = [];
  private blueprintOutline: Phaser.GameObjects.Rectangle | null = null;
  private blueprintGlow: Phaser.GameObjects.Image | null = null;
  private blueprintBarBg: Phaser.GameObjects.Rectangle | null = null;
  private blueprintBarFill: Phaser.GameObjects.Rectangle | null = null;

  constructor(
    private readonly ctx: LevelControllerContext,
    private readonly solidBodies: Phaser.Physics.Arcade.StaticGroup,
  ) {
    this.scene = ctx.scene;
    this.atmosphere = ctx.atmosphere;
    this.levelDef = ctx.levelDef;
    this.tilesetKey = ctx.tilesetKey;
    this.blueprintBodies = this.scene.physics.add.staticGroup();
  }

  buildBreakableBlocks(): void {
    const blocks = this.levelDef.breakableBlocks ?? [];
    for (const b of blocks) {
      const cols = Math.max(1, Math.ceil(b.width / TILE_SIZE));
      const rows = Math.max(1, Math.ceil(b.height / TILE_SIZE));
      const frame = b.tileIndex ?? 6;
      const tiles: Phaser.GameObjects.Image[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tile = this.scene.add
            .image(
              b.x + c * TILE_SIZE + HALF_TILE,
              b.y + r * TILE_SIZE + HALF_TILE,
              this.tilesetKey,
              frame,
            )
            .setScale(HD_TILE_SCALE)
            .setDepth(6);
          tiles.push(tile);
        }
      }

      const colliderZone = this.scene.add.zone(
        b.x + b.width / 2,
        b.y + b.height / 2,
        b.width,
        b.height,
      );
      this.solidBodies.add(colliderZone);

      this.breakableBlocks.push({
        data: b,
        broken: false,
        colliderZone,
        tiles,
      });
    }
  }

  /**
   * Matteo (`breaker_smash`): spacca i blocchi/muri di mattoni fragili nel raggio del Martello.
   */
  tryBreakBlocks(ev: {
    characterId: 'matteo' | 'gloria';
    x: number;
    y: number;
    facing: 1 | -1;
    breakerSmashActivated: boolean;
  }): { brokenCount: number; coinsAwarded: number } {
    let brokenCount = 0;
    let coinsAwarded = 0;

    for (const block of this.breakableBlocks) {
      if (block.broken) continue;
      if (!isBreakableBlockInSmashRange(ev.x, ev.y, ev.facing, block.data)) continue;

      if (ev.characterId === 'matteo' && ev.breakerSmashActivated) {
        this.shatterBlock(block, ev.facing);
        brokenCount++;
        const bonus = block.data.rewardCoins ?? 0;
        if (bonus > 0) {
          coinsAwarded += bonus;
          this.ctx.addCoins(bonus);
        }
      } else if (ev.characterId === 'matteo') {
        EventBus.emit('dialogue:show', {
          lines: [
            {
              speaker: 'Suggerimento',
              portrait: 'matteo',
              text:
                block.data.hintText ??
                'Questo muro di mattoni fragili richiede il Martello da Cantiere di Matteo (Mondo 3)!',
            },
          ],
          autoCloseMs: 3600,
        });
      }
    }

    return { brokenCount, coinsAwarded };
  }

  private shatterBlock(block: BreakableBlockRuntime, facing: 1 | -1): void {
    block.broken = true;
    const body = block.colliderZone.body as Phaser.Physics.Arcade.StaticBody | undefined;
    if (body) {
      body.enable = false;
    }

    const cx = block.data.x + block.data.width / 2;
    const cy = block.data.y + block.data.height / 2;

    this.atmosphere.emitBrickSmashDebris(cx, cy, block.data.width, block.data.height);
    const label =
      block.data.rewardCoins && block.data.rewardCoins > 0
        ? `CRASH! +${block.data.rewardCoins}`
        : 'CRASH!';
    this.ctx.spawnFloatingText(cx, block.data.y - 10, label, '#ffb84d');

    block.tiles.forEach((tile, idx) => {
      const spreadX = facing * (28 + (idx % 3) * 18) + (Math.random() - 0.5) * 32;
      const spreadY = -28 - Math.random() * 26;
      this.scene.tweens.add({
        targets: tile,
        x: tile.x + spreadX,
        y: tile.y + spreadY + 56,
        angle: facing * (45 + (idx % 4) * 28),
        scale: HD_TILE_SCALE * 0.45,
        alpha: 0,
        duration: 340,
        ease: 'Quad.In',
        onComplete: () => tile.destroy(),
      });
    });
  }

  /**
   * Gloria (`blueprint_block`): piazza (o sostituisce) la piattaforma blueprint temporanea
   * davanti a lei (solida dall'alto, durata ~5.5s, max 1 attiva alla volta).
   */
  placeBlueprint(params: {
    playerX: number;
    playerBottomY: number;
    facing: 1 | -1;
    isGrounded: boolean;
    nowMs: number;
  }): BlueprintBlockState {
    this.clearBlueprintVisuals();

    const placement = computeBlueprintBlockPlacement({
      playerX: params.playerX,
      playerBottomY: params.playerBottomY,
      facing: params.facing,
      isGrounded: params.isGrounded,
      levelWidth: this.levelDef.width,
      levelHeight: this.levelDef.height,
    });

    this.blueprintState = placeBlueprintBlock(
      params.nowMs,
      placement,
      BLUEPRINT_BLOCK_DURATION_MS,
    );

    const cx = placement.x + placement.width / 2;
    const cy = placement.y + placement.height / 2;

    // One-way top platform collider (solid from above only!)
    const zone = this.scene.add.zone(cx, cy, placement.width, placement.height);
    this.blueprintBodies.add(zone);
    const body = zone.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    this.blueprintZone = zone;

    // Use World 3 cyan architectural blueprint tile (frame 7) whenever loaded
    const blueprintTex = this.scene.textures.exists('world3_tiles')
      ? 'world3_tiles'
      : this.tilesetKey;
    const cols = Math.max(1, Math.ceil(placement.width / TILE_SIZE));
    for (let c = 0; c < cols; c++) {
      const tile = this.scene.add
        .image(placement.x + c * TILE_SIZE + HALF_TILE, cy, blueprintTex, 7)
        .setScale(HD_TILE_SCALE * 0.85)
        .setDepth(8)
        .setAlpha(0);
      this.scene.tweens.add({
        targets: tile,
        scale: HD_TILE_SCALE,
        alpha: 0.96,
        duration: 140,
        delay: c * 22,
        ease: 'Back.Out',
      });
      this.blueprintTiles.push(tile);
    }

    this.blueprintOutline = this.scene.add
      .rectangle(cx, cy, placement.width + 2, placement.height + 2, 0x48c6ff, 0.08)
      .setStrokeStyle(2, 0xb8f3ff, 0.9)
      .setDepth(9);

    this.blueprintGlow = this.atmosphere.addSoftGlow(
      cx,
      cy,
      Math.max(48, placement.width * 0.56),
      0x48c6ff,
      0.28,
      7,
    );

    // Compact world-space timer strip directly beneath the blueprint platform
    const barW = placement.width - 8;
    this.blueprintBarBg = this.scene.add
      .rectangle(cx, placement.y + placement.height + 5, barW, 4, 0x102840, 0.85)
      .setDepth(9);
    this.blueprintBarFill = this.scene.add
      .rectangle(cx - barW / 2, placement.y + placement.height + 5, barW, 4, 0x7bf1ff, 1)
      .setOrigin(0, 0.5)
      .setDepth(9.1);

    audioSystem.playBlueprintBlock();
    this.atmosphere.emitBlueprintBuild(cx, cy, placement.width);
    this.ctx.spawnFloatingText(cx, placement.y - 16, 'BLOCCO PROGETTO!', '#7bf1ff');

    return this.blueprintState;
  }

  update(nowMs: number): void {
    if (!this.blueprintState.active) return;

    const step = stepBlueprintBlock(this.blueprintState, nowMs);
    this.blueprintState = step.state;

    if (step.expired) {
      this.clearBlueprintVisuals();
      return;
    }

    const ratio = Phaser.Math.Clamp(
      step.remainingMs / Math.max(1, this.blueprintState.durationMs),
      0,
      1,
    );
    if (this.blueprintBarFill) {
      const fullW = this.blueprintState.width - 8;
      this.blueprintBarFill.width = Math.max(2, Math.round(fullW * ratio));
      this.blueprintBarFill.setFillStyle(step.warningActive ? 0xffd166 : 0x7bf1ff, 1);
    }

    // Clear blink warning before vanishing
    const blinkAlpha = step.warningActive
      ? Math.floor(step.remainingMs / 115) % 2 === 0
        ? 0.34
        : 0.96
      : 0.96;
    for (const tile of this.blueprintTiles) {
      tile.setAlpha(blinkAlpha);
    }
    this.blueprintOutline?.setAlpha(blinkAlpha);
    this.blueprintGlow?.setAlpha(step.warningActive ? blinkAlpha * 0.25 : 0.26);
  }

  getBlueprintStatus(nowMs: number): BlueprintHudStatus {
    if (!this.blueprintState.active) {
      return { active: false, remainingMs: 0, totalMs: BLUEPRINT_BLOCK_DURATION_MS, warningActive: false };
    }
    const remainingMs = Math.max(0, this.blueprintState.expiresAtMs - nowMs);
    return {
      active: remainingMs > 0,
      remainingMs,
      totalMs: this.blueprintState.durationMs,
      warningActive: remainingMs > 0 && remainingMs <= 1600,
    };
  }

  /** Evidenzia i blocchi/muri di mattoni fragili ancora intatti (Mappa Tattica). */
  renderTacticalHighlights(
    g: Phaser.GameObjects.Graphics,
    px: number,
    py: number,
    pulse: number,
  ): void {
    for (const block of this.breakableBlocks) {
      if (block.broken) continue;
      const bx = block.data.x + block.data.width / 2;
      const by = block.data.y + block.data.height / 2;
      if (Phaser.Math.Distance.Between(px, py, bx, by) > TACTICAL_MAP_RADIUS + 90) continue;
      g.lineStyle(2.5, 0xff9f43, 0.92 * pulse);
      g.strokeRect(
        block.data.x - 2,
        block.data.y - 2,
        block.data.width + 4,
        block.data.height + 4,
      );
      g.fillStyle(0xff9f43, 0.16 * pulse);
      g.fillRect(block.data.x, block.data.y, block.data.width, block.data.height);
    }
  }

  destroy(): void {
    this.clearBlueprintVisuals();
  }

  private clearBlueprintVisuals(): void {
    if (this.blueprintZone) {
      const body = this.blueprintZone.body as Phaser.Physics.Arcade.StaticBody | undefined;
      if (body) {
        body.enable = false;
      }
      this.blueprintBodies.remove(this.blueprintZone, true, true);
      this.blueprintZone = null;
    }
    for (const tile of this.blueprintTiles) {
      this.scene.tweens.killTweensOf(tile);
      tile.destroy();
    }
    this.blueprintTiles = [];
    this.blueprintOutline?.destroy();
    this.blueprintOutline = null;
    this.blueprintGlow?.destroy();
    this.blueprintGlow = null;
    this.blueprintBarBg?.destroy();
    this.blueprintBarBg = null;
    this.blueprintBarFill?.destroy();
    this.blueprintBarFill = null;
  }
}
