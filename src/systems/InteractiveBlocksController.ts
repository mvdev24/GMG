import Phaser from 'phaser';
import { TILE_SIZE } from '@/core/Constants';
import { TACTICAL_MAP_RADIUS } from '@/data/abilities';
import type { ActivePowerUpKind, InteractiveBlockData } from '@/data/types';
import type { Player } from '@/entities/Player';
import type { AtmosphereSystem } from './AtmosphereSystem';
import { audioSystem } from './AudioSystem';
import { HALF_TILE, HD_TILE_SCALE, type LevelControllerContext } from './LevelControllerContext';

interface InteractiveBlockRuntime {
  data: InteractiveBlockData;
  sprite: Phaser.GameObjects.Image;
  zone: Phaser.GameObjects.Zone;
  remainingHits: number;
  revealed: boolean;
  lastHitAt: number;
}

/**
 * Blocchi `?` interattivi, blocchi nascosti e spawn dei premi / power-up.
 * Estratto da `LevelScene` (GP-4).
 */
export class InteractiveBlocksController {
  /** Corpi statici dei blocchi (usati anche per le collisioni di nemici e proiettili). */
  readonly bodies: Phaser.Physics.Arcade.StaticGroup;

  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly levelDef: LevelControllerContext['levelDef'];
  private interactiveBlocks: InteractiveBlockRuntime[] = [];

  constructor(
    private readonly ctx: LevelControllerContext,
    /** Chiamato quando il giocatore raccoglie un power-up attivo dal blocco. */
    private readonly onActivePowerUpCollected: (kind: ActivePowerUpKind) => void,
  ) {
    this.scene = ctx.scene;
    this.atmosphere = ctx.atmosphere;
    this.levelDef = ctx.levelDef;
    this.bodies = this.scene.physics.add.staticGroup();
  }

  private get player(): Player {
    return this.ctx.getPlayer();
  }

  /** Matteo [E]: rivela i blocchi `?` nascosti entro il raggio. */
  revealHiddenBlocksInRange(x: number, y: number, radius: number): number {
    let found = 0;
    for (const block of this.interactiveBlocks) {
      if (block.revealed) continue;
      const bx = block.data.x + HALF_TILE;
      const by = block.data.y + HALF_TILE;
      if (Phaser.Math.Distance.Between(x, y, bx, by) <= radius) {
        block.revealed = true;
        block.sprite.setAlpha(0.92);
        const bBody = block.zone.body as Phaser.Physics.Arcade.StaticBody;
        bBody.checkCollision.up = true;
        bBody.checkCollision.left = true;
        bBody.checkCollision.right = true;
        bBody.checkCollision.down = true;
        this.ctx.spawnFloatingText(bx, by - 22, 'BLOCCO TROVATO!', '#48e8d8');
        audioSystem.playCoin();
        found++;
      }
    }
    return found;
  }

  /** Evidenzia i blocchi `?` nascosti (Mappa Tattica). */
  renderTacticalHighlights(
    g: Phaser.GameObjects.Graphics,
    px: number,
    py: number,
    nowMs: number,
    pulse: number,
  ): void {
    for (const block of this.interactiveBlocks) {
      if (block.revealed) continue;
      const bx = block.data.x + HALF_TILE;
      const by = block.data.y + HALF_TILE;
      if (Phaser.Math.Distance.Between(px, py, bx, by) > TACTICAL_MAP_RADIUS + 80) continue;
      g.lineStyle(2.5, 0x7bf1e8, 0.95 * pulse);
      g.strokeRect(block.data.x + 2, block.data.y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      g.fillStyle(0x7bf1e8, 0.22 * pulse);
      g.fillRect(block.data.x + 4, block.data.y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      g.lineStyle(1.5, 0xffe599, 0.85);
      g.strokeCircle(bx, by, 18 + Math.sin(nowMs * 0.015) * 4);
    }
  }

  /** Numero di blocchi (per test/debug). */
  get count(): number {
    return this.interactiveBlocks.length;
  }

  build(): void {
    const blocks = this.levelDef.interactiveBlocks ?? [];
    for (const b of blocks) {
      const cx = b.x + HALF_TILE;
      const cy = b.y + HALF_TILE;
      const isHidden = Boolean(b.hidden);

      const sprite = this.scene.add
        .image(cx, cy, 'interactive_blocks', 0)
        .setScale(0.5)
        .setDepth(8)
        .setAlpha(isHidden ? 0 : 1);

      const zone = this.scene.add.zone(cx, cy, TILE_SIZE, TILE_SIZE);
      this.bodies.add(zone);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;

      // Hidden blocks only block from below until revealed/hit!
      if (isHidden) {
        body.checkCollision.up = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
        body.checkCollision.down = true;
      }

      const runtime: InteractiveBlockRuntime = {
        data: b,
        sprite,
        zone,
        remainingHits: b.reward === 'multi_coin' ? (b.coinCount ?? 5) : 1,
        revealed: !isHidden,
        lastHitAt: -99999,
      };
      zone.setData('blockRuntime', runtime);
      this.interactiveBlocks.push(runtime);
    }

    this.scene.physics.add.collider(
      this.player.sprite,
      this.bodies,
      (_p, blockObj) => {
        const zone = blockObj as Phaser.GameObjects.Zone;
        const runtime = zone.getData('blockRuntime') as InteractiveBlockRuntime | undefined;
        if (!runtime) return;

        const pBody = this.player.body;
        const bBody = zone.body as Phaser.Physics.Arcade.StaticBody;
        const hitFromBelow =
          (pBody.touching.up || pBody.blocked.up) && pBody.top >= bBody.bottom - 12;

        if (hitFromBelow) {
          this.handleInteractiveBlockHit(runtime);
        }
      },
    );
  }

  private handleInteractiveBlockHit(block: InteractiveBlockRuntime): void {
    const now = this.scene.time.now;
    if (now - block.lastHitAt < 140) return;
    block.lastHitAt = now;

    // Make hidden block solid on all sides once hit
    if (!block.revealed) {
      block.revealed = true;
      block.sprite.setAlpha(1);
      const bBody = block.zone.body as Phaser.Physics.Arcade.StaticBody;
      bBody.checkCollision.up = true;
      bBody.checkCollision.left = true;
      bBody.checkCollision.right = true;
      bBody.checkCollision.down = true;
    }

    if (block.remainingHits <= 0) {
      audioSystem.playBlockBump();
      return;
    }

    block.remainingHits--;
    audioSystem.playBlockBump();

    // Mario-style upward block bump tween
    const baseY = block.data.y + HALF_TILE;
    this.scene.tweens.killTweensOf(block.sprite);
    block.sprite.setY(baseY);
    this.scene.tweens.add({
      targets: block.sprite,
      y: baseY - 10,
      duration: 85,
      yoyo: true,
      ease: 'Quad.Out',
    });

    if (block.remainingHits <= 0) {
      block.sprite.setFrame(1);
    }

    const cx = block.data.x + HALF_TILE;
    const spawnY = block.data.y - 12;

    if (block.data.reward === 'coin' || block.data.reward === 'multi_coin') {
      this.ctx.addCoins(1);
      audioSystem.playCoin();
      this.atmosphere.emitCoinSparkle(cx, spawnY);
      this.ctx.spawnFloatingText(cx, spawnY - 16, '+1', '#ffd166');
      const coinPop = this.scene.add
        .sprite(cx, spawnY, 'collectibles', 0)
        .setScale(HD_TILE_SCALE)
        .setDepth(16);
      coinPop.play('coin_spin');
      this.scene.tweens.add({
        targets: coinPop,
        y: spawnY - 42,
        alpha: 0,
        duration: 420,
        ease: 'Quad.Out',
        onComplete: () => coinPop.destroy(),
      });
      this.ctx.emitHudState();
    } else if (block.data.reward === 'heart') {
      const heart = this.scene.physics.add.staticSprite(cx, spawnY - 6, 'collectibles', 5).setDepth(14);
      heart.setScale(0.1);
      this.atmosphere.emitImpactBurst(cx, spawnY, 0xff6b94, 8);
      this.scene.tweens.add({
        targets: heart,
        scale: HD_TILE_SCALE,
        y: spawnY - 14,
        duration: 240,
        ease: 'Back.Out',
        onComplete: () => heart.refreshBody(),
      });
      this.scene.physics.add.overlap(this.player.sprite, heart, () => {
        if (!heart.active) return;
        heart.destroy();
        if (this.player.hp < this.player.maxHp) {
          this.player.heal(1);
          this.ctx.spawnFloatingText(cx, spawnY - 20, '+1 ♥', '#ff5983');
        } else {
          this.ctx.addCoins(5);
          this.ctx.spawnFloatingText(cx, spawnY - 20, '+5 ●', '#ffd166');
        }
        audioSystem.playCoin();
        this.atmosphere.emitImpactBurst(cx, spawnY - 14, 0xff5983, 9);
        this.ctx.emitHudState();
      });
    } else if (block.data.reward === 'shield') {
      const shield = this.scene.physics.add
        .staticSprite(cx, spawnY - 8, 'interactive_blocks', 2)
        .setDepth(14);
      shield.setScale(0.1);
      this.atmosphere.emitImpactBurst(cx, spawnY, 0x49e2ff, 10);
      this.scene.tweens.add({
        targets: shield,
        scale: 0.48,
        y: spawnY - 16,
        duration: 260,
        ease: 'Back.Out',
        onComplete: () => shield.refreshBody(),
      });
      this.scene.physics.add.overlap(this.player.sprite, shield, () => {
        if (!shield.active) return;
        shield.destroy();
        this.player.grantShield();
        this.atmosphere.emitAbilityBurst(cx, spawnY - 16, 0x49e2ff);
        this.ctx.spawnFloatingText(cx, spawnY - 22, 'SCUDO LUCE!', '#49e2ff');
        this.ctx.emitHudState();
      });
    } else if (block.data.reward === 'camera_flash') {
      this.spawnActivePowerUp(cx, spawnY, 'camera_flash', 3, 0xfff3b0, 'FLASH FOTOCAMERA!', '#fff3b0');
    } else if (block.data.reward === 'star_sprint') {
      this.spawnActivePowerUp(cx, spawnY, 'star_sprint', 4, 0xff9fe0, 'STELLA SPRINT!', '#ffd84a');
    }
  }

  /** Power-up attivo (Flash Fotocamera / Stella Sprint) che emerge dal blocco `?`. */
  private spawnActivePowerUp(
    cx: number,
    spawnY: number,
    kind: ActivePowerUpKind,
    frame: number,
    burstColor: number,
    label: string,
    labelColor: string,
  ): void {
    const pickup = this.scene.physics.add
      .staticSprite(cx, spawnY - 8, 'interactive_blocks', frame)
      .setDepth(14);
    pickup.setScale(0.1);
    this.atmosphere.emitImpactBurst(cx, spawnY, burstColor, 12);
    const glow = this.atmosphere.addSoftGlow(cx, spawnY - 16, 30, burstColor, 0.38, 13, {
      scaleTo: 1.2,
      alphaTo: 0.16,
      duration: 700,
    });
    this.scene.tweens.add({
      targets: pickup,
      scale: 0.5,
      y: spawnY - 16,
      duration: 260,
      ease: 'Back.Out',
      onComplete: () => {
        pickup.refreshBody();
        // Leggero galleggiamento in attesa della raccolta
        this.scene.tweens.add({
          targets: [pickup, glow],
          y: pickup.y - 4,
          duration: 520,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      },
    });
    this.scene.physics.add.overlap(this.player.sprite, pickup, () => {
      if (!pickup.active) return;
      this.scene.tweens.killTweensOf([pickup, glow]);
      pickup.destroy();
      glow.destroy();
      this.atmosphere.emitAbilityBurst(cx, spawnY - 16, burstColor);
      this.ctx.spawnFloatingText(cx, spawnY - 24, label, labelColor);
      this.onActivePowerUpCollected(kind);
      this.ctx.emitHudState();
    });
  }
}
