import Phaser from 'phaser';
import { TILE_SIZE } from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import { TACTICAL_MAP_RADIUS } from '@/data/abilities';
import type { MechanismData, SecretZoneData } from '@/data/types';
import type { AtmosphereSystem } from './AtmosphereSystem';
import { audioSystem } from './AudioSystem';
import { HALF_TILE, HD_TILE_SCALE, type LevelControllerContext } from './LevelControllerContext';

interface SecretZoneRuntime {
  data: SecretZoneData;
  opened: boolean;
  colliderZone: Phaser.GameObjects.Zone;
  tiles: Phaser.GameObjects.Image[];
  hintMarker: Phaser.GameObjects.Image;
}

interface MechanismRuntime {
  data: MechanismData;
  activated: boolean;
  terminalSprite: Phaser.GameObjects.Image;
  previewRect: Phaser.GameObjects.Rectangle;
}

interface SignpostRuntime {
  x: number;
  y: number;
  speaker: string;
  text: string;
  lastShownAt: number;
}

/**
 * Zone segrete (Matteo), terminali/ponti olografici (Gloria) e cartelli narrativi.
 * Estratto da `LevelScene` (GP-4) senza modifiche alla logica.
 */
export class SecretsController {
  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly levelDef: LevelControllerContext['levelDef'];
  private readonly tilesetKey: string;
  private secretZones: SecretZoneRuntime[] = [];
  private mechanisms: MechanismRuntime[] = [];
  private signposts: SignpostRuntime[] = [];

  constructor(
    ctx: LevelControllerContext,
    /** Gruppo dei collider solidi del livello (muri segreti e ponti si aggiungono qui). */
    private readonly solidBodies: Phaser.Physics.Arcade.StaticGroup,
    private readonly getPlayerPosition: () => { x: number; y: number },
  ) {
    this.scene = ctx.scene;
    this.atmosphere = ctx.atmosphere;
    this.levelDef = ctx.levelDef;
    this.tilesetKey = ctx.tilesetKey;
  }

  buildAll(): void {
    this.buildSecretZones();
    this.buildMechanisms();
    this.buildSignposts();
  }

  /**
   * Impulso `[E]`: Matteo apre i muri segreti, Gloria attiva i terminali.
   * Restituisce `true` se Gloria ha attivato almeno un terminale.
   */
  handleAbilityPulse(ev: { characterId: 'matteo' | 'gloria'; x: number; y: number; radius: number }): boolean {
    // Check Secret Zones (Matteo)
    for (const sz of this.secretZones) {
      if (sz.opened) continue;
      const cx = sz.data.wallX + sz.data.wallWidth / 2;
      const cy = sz.data.wallY + sz.data.wallHeight / 2;
      const dist = Phaser.Math.Distance.Between(ev.x, ev.y, cx, cy);
      if (dist <= ev.radius) {
        if (ev.characterId === 'matteo') {
          this.openSecretZone(sz);
        } else {
          EventBus.emit('dialogue:show', {
            lines: [{ speaker: 'Suggerimento', portrait: 'matteo', text: sz.data.hintText }],
            autoCloseMs: 3600,
          });
        }
      }
    }

    // Check Mechanisms (Gloria)
    let gloriaActivated = false;
    for (const mech of this.mechanisms) {
      if (mech.activated) continue;
      const tx = mech.data.terminalX + HALF_TILE;
      const ty = mech.data.terminalY + HALF_TILE;
      const dist = Phaser.Math.Distance.Between(ev.x, ev.y, tx, ty);
      if (dist <= ev.radius) {
        if (ev.characterId === 'gloria') {
          this.activateMechanism(mech);
          gloriaActivated = true;
        } else {
          EventBus.emit('dialogue:show', {
            lines: [
              {
                speaker: 'Suggerimento',
                portrait: 'gloria',
                text: 'Serve la Connessione Strategica di Gloria [TAB -> E] per attivare questo terminale!',
              },
            ],
            autoCloseMs: 3600,
          });
        }
      }
    }
    return gloriaActivated;
  }

  /** Verifica se la posizione è vicina a un terminale (usato da `blueprint_block` di Gloria). */
  isNearTerminal(x: number, y: number, maxDist = 96): boolean {
    for (const mech of this.mechanisms) {
      const tx = mech.data.terminalX + HALF_TILE;
      const ty = mech.data.terminalY + HALF_TILE;
      if (Phaser.Math.Distance.Between(x, y, tx, ty) <= maxDist) {
        return true;
      }
    }
    return false;
  }

  /** Evidenzia i muri segreti ancora chiusi (Mappa Tattica). */
  renderTacticalHighlights(
    g: Phaser.GameObjects.Graphics,
    px: number,
    py: number,
    pulse: number,
  ): void {
    for (const sz of this.secretZones) {
      if (sz.opened) continue;
      const sx = sz.data.wallX + sz.data.wallWidth / 2;
      const sy = sz.data.wallY + sz.data.wallHeight / 2;
      if (Phaser.Math.Distance.Between(px, py, sx, sy) > TACTICAL_MAP_RADIUS + 100) continue;
      g.lineStyle(2.5, 0x48f0e2, 0.92 * pulse);
      g.strokeRect(sz.data.wallX - 2, sz.data.wallY - 2, sz.data.wallWidth + 4, sz.data.wallHeight + 4);
      g.fillStyle(0x48f0e2, 0.16 * pulse);
      g.fillRect(sz.data.wallX, sz.data.wallY, sz.data.wallWidth, sz.data.wallHeight);
    }
  }

  buildSecretZones(): void {
    for (const sz of this.levelDef.secretZones) {
      const tiles: Phaser.GameObjects.Image[] = [];
      const cols = Math.ceil(sz.wallWidth / TILE_SIZE);
      const rows = Math.ceil(sz.wallHeight / TILE_SIZE);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tile = this.scene.add
            .image(
              sz.wallX + c * TILE_SIZE + HALF_TILE,
              sz.wallY + r * TILE_SIZE + HALF_TILE,
              this.tilesetKey,
              sz.tileIndex,
            )
            .setScale(HD_TILE_SCALE)
            .setDepth(6);
          tiles.push(tile);
        }
      }

      const hintMarker = this.scene.add
        .image(sz.wallX - 12, sz.wallY + sz.wallHeight / 2, 'collectibles', 8)
        .setScale(HD_TILE_SCALE)
        .setDepth(7)
        .setAlpha(0.85);
      this.scene.tweens.add({
        targets: hintMarker,
        alpha: 0.3,
        scale: HD_TILE_SCALE * 1.18,
        duration: 700,
        yoyo: true,
        repeat: -1,
      });

      const colliderZone = this.scene.add.zone(
        sz.wallX + sz.wallWidth / 2,
        sz.wallY + sz.wallHeight / 2,
        sz.wallWidth,
        sz.wallHeight,
      );
      this.solidBodies.add(colliderZone);

      this.secretZones.push({
        data: sz,
        opened: false,
        colliderZone,
        tiles,
        hintMarker,
      });
    }
  }

  private buildMechanisms(): void {
    for (const m of this.levelDef.mechanisms) {
      const terminalSprite = this.scene.add
        .image(m.terminalX + HALF_TILE, m.terminalY + HALF_TILE, 'collectibles', 6)
        .setScale(HD_TILE_SCALE)
        .setDepth(8);

      const previewRect = this.scene.add
        .rectangle(
          m.bridgeX + m.bridgeWidth / 2,
          m.bridgeY + m.bridgeHeight / 2,
          m.bridgeWidth,
          m.bridgeHeight,
          0xff70c8,
          0.08,
        )
        .setStrokeStyle(2, 0xff70c8, 0.4)
        .setDepth(3);

      this.mechanisms.push({
        data: m,
        activated: false,
        terminalSprite,
        previewRect,
      });
    }
  }

  private buildSignposts(): void {
    for (const sp of this.levelDef.signposts) {
      this.scene.add
        .image(sp.x + HALF_TILE, sp.y + HALF_TILE, this.tilesetKey, 14)
        .setScale(HD_TILE_SCALE)
        .setDepth(4);
      this.signposts.push({
        x: sp.x + HALF_TILE,
        y: sp.y + HALF_TILE,
        speaker: sp.speaker,
        text: sp.text,
        lastShownAt: -99999,
      });
    }
  }

  private openSecretZone(sz: SecretZoneRuntime): void {
    sz.opened = true;
    const body = sz.colliderZone.body as Phaser.Physics.Arcade.StaticBody | undefined;
    if (body) {
      body.enable = false;
    }
    sz.hintMarker.destroy();

    sz.tiles.forEach((t, idx) => {
      this.scene.tweens.add({
        targets: t,
        alpha: 0,
        scale: 0.3,
        duration: 280,
        delay: idx * 45,
        onComplete: () => t.destroy(),
      });
    });

    audioSystem.playSouvenir();
    this.atmosphere.emitAbilityBurst(
      sz.data.wallX + sz.data.wallWidth / 2,
      sz.data.wallY + sz.data.wallHeight / 2,
      0x48f0e2,
    );
    EventBus.emit('dialogue:show', {
      lines: [{ speaker: 'Matteo', portrait: 'matteo', text: sz.data.revealMessage }],
      autoCloseMs: 4200,
    });
  }

  private activateMechanism(mech: MechanismRuntime): void {
    mech.activated = true;
    mech.terminalSprite.setFrame(7);
    mech.previewRect.destroy();

    const m = mech.data;
    const bridgeGlowColor =
      this.levelDef.worldId === 3
        ? 0x48c6ff
        : this.levelDef.worldId === 2
          ? 0xffc857
          : 0xff6bd6;
    this.atmosphere.emitAbilityBurst(m.terminalX + HALF_TILE, m.terminalY + HALF_TILE, bridgeGlowColor);
    this.atmosphere.addSoftGlow(
      m.bridgeX + m.bridgeWidth / 2,
      m.bridgeY + HALF_TILE,
      Math.max(64, m.bridgeWidth * 0.42),
      bridgeGlowColor,
      0.16,
      4,
    );
    const cols = Math.ceil(m.bridgeWidth / TILE_SIZE);
    for (let c = 0; c < cols; c++) {
      const tile = this.scene.add
        .image(m.bridgeX + c * TILE_SIZE + HALF_TILE, m.bridgeY + HALF_TILE, this.tilesetKey, 7)
        .setScale(HD_TILE_SCALE)
        .setDepth(5)
        .setAlpha(0);
      this.scene.tweens.add({
        targets: tile,
        alpha: 1,
        duration: 220,
        delay: c * 35,
      });
    }

    const bridgeZone = this.scene.add.zone(
      m.bridgeX + m.bridgeWidth / 2,
      m.bridgeY + m.bridgeHeight / 2,
      m.bridgeWidth,
      m.bridgeHeight,
    );
    this.solidBodies.add(bridgeZone);

    audioSystem.playSouvenir();
    EventBus.emit('dialogue:show', {
      lines: [{ speaker: 'Gloria', portrait: 'gloria', text: m.activateMessage }],
      autoCloseMs: 4200,
    });
  }

  checkSignpostProximity(nowMs: number): void {
    const pos = this.getPlayerPosition();
    for (const sp of this.signposts) {
      const dist = Phaser.Math.Distance.Between(pos.x, pos.y, sp.x, sp.y);
      if (dist < 56 && nowMs - sp.lastShownAt > 8500) {
        sp.lastShownAt = nowMs;
        const portrait =
          sp.speaker === 'Matteo' ? 'matteo' : sp.speaker === 'Gloria' ? 'gloria' : 'narrator';
        EventBus.emit('dialogue:show', {
          lines: [
            {
              speaker: sp.speaker,
              portrait,
              emotion: portrait === 'gloria' ? 'ironic' : portrait === 'matteo' ? 'happy' : undefined,
              text: sp.text,
            },
          ],
          autoCloseMs: 4800,
        });
      }
    }
  }
}
