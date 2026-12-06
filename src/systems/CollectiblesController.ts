import type Phaser from 'phaser';
import { EventBus } from '@/core/EventBus';
import type { LevelDefinition } from '@/data/types';
import type { Player } from '@/entities/Player';
import type { AtmosphereSystem } from './AtmosphereSystem';
import { audioSystem } from './AudioSystem';
import { HD_TILE_SCALE, type LevelControllerContext } from './LevelControllerContext';

/**
 * Monete, Souvenir e cuori del livello. Raccogliere un Souvenir fa scattare la posa
 * `matteo_photo` (flash Polaroid) se è Matteo a raccoglierlo.
 */
export class CollectiblesController {
  totalCoinsInLevel = 0;
  totalSouvenirsInLevel = 0;
  collectedSouvenirs: string[] = [];

  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly levelDef: LevelControllerContext['levelDef'];

  constructor(private readonly ctx: LevelControllerContext) {
    this.scene = ctx.scene;
    this.atmosphere = ctx.atmosphere;
    this.levelDef = ctx.levelDef;
  }

  private get player(): Player {
    return this.ctx.getPlayer();
  }

  build(): void {
    const group = this.scene.physics.add.staticGroup();
    this.totalCoinsInLevel = 0;
    this.totalSouvenirsInLevel = 0;

    for (const c of this.levelDef.collectibles) {
      let sprite: Phaser.Physics.Arcade.Sprite;
      let glow: Phaser.GameObjects.Image;
      if (c.kind === 'coin') {
        this.totalCoinsInLevel++;
        sprite = this.scene.physics.add.staticSprite(c.x, c.y, 'collectibles', 0);
        sprite.setScale(HD_TILE_SCALE);
        sprite.refreshBody();
        sprite.play('coin_spin');
        glow = this.atmosphere.addSoftGlow(c.x, c.y, 22, 0xffd147, 0.18, 11);
      } else if (c.kind === 'souvenir') {
        this.totalSouvenirsInLevel++;
        sprite = this.scene.physics.add.staticSprite(c.x, c.y, 'collectibles', 4);
        sprite.setScale(HD_TILE_SCALE);
        sprite.refreshBody();
        glow = this.atmosphere.addSoftGlow(c.x, c.y, 38, 0x49e2ff, 0.34, 11, {
          scaleTo: 1.22,
          alphaTo: 0.18,
          duration: 1050,
        });
        this.scene.tweens.add({
          targets: [sprite, glow],
          y: c.y - 8,
          duration: 750,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      } else {
        sprite = this.scene.physics.add.staticSprite(c.x, c.y, 'collectibles', 5);
        sprite.setScale(HD_TILE_SCALE);
        sprite.refreshBody();
        glow = this.atmosphere.addSoftGlow(c.x, c.y, 28, 0xff4d88, 0.26, 11, {
          scaleTo: 1.18,
          alphaTo: 0.14,
          duration: 850,
        });
        this.scene.tweens.add({
          targets: sprite,
          scale: HD_TILE_SCALE * 1.14,
          duration: 600,
          yoyo: true,
          repeat: -1,
        });
      }

      sprite.setDepth(12);
      sprite.setData('collectibleData', c);
      sprite.setData('collectibleGlow', glow);
      group.add(sprite);
    }

    this.scene.physics.add.overlap(this.player.sprite, group, (_p, itemObj) => {
      const sprite = itemObj as Phaser.Physics.Arcade.Sprite;
      const data = sprite.getData('collectibleData') as
        | LevelDefinition['collectibles'][number]
        | undefined;
      if (!data) return;

      const glow = sprite.getData('collectibleGlow') as Phaser.GameObjects.Image | undefined;
      glow?.destroy();
      sprite.destroy();

      if (data.kind === 'coin') {
        this.ctx.addCoins(1);
        audioSystem.playCoin();
        this.atmosphere.emitCoinSparkle(data.x, data.y);
        this.ctx.spawnFloatingText(data.x, data.y - 12, '+1', '#ffd166');
      } else if (data.kind === 'souvenir') {
        if (!this.collectedSouvenirs.includes(data.id)) {
          this.collectedSouvenirs.push(data.id);
        }
        if (this.player.characterId === 'matteo') {
          this.player.triggerPersonalityPose('photo', this.scene.time.now);
          this.atmosphere.emitPolaroidFlash(this.player.sprite.x, this.player.sprite.y);
        }
        audioSystem.playSouvenir();
        this.atmosphere.emitSouvenirBurst(data.x, data.y);
        this.ctx.spawnFloatingText(data.x, data.y - 16, 'SOUVENIR!', '#49e2ff');
        EventBus.emit('souvenir:collected', {
          id: data.id,
          title: data.title ?? 'Souvenir',
          description: data.description ?? '',
        });
      } else if (data.kind === 'heart') {
        if (this.player.hp < this.player.maxHp) {
          this.player.heal(1);
          this.ctx.spawnFloatingText(data.x, data.y - 12, '+1 ♥', '#ff5983');
        } else {
          this.ctx.addCoins(5);
          this.ctx.spawnFloatingText(data.x, data.y - 12, '+5 ●', '#ffd166');
        }
        audioSystem.playCoin();
        this.atmosphere.emitImpactBurst(data.x, data.y, 0xff5983, 9);
      }

      this.ctx.emitHudState();
    });
  }
}
