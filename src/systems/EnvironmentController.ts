import Phaser from 'phaser';
import { TILE_SIZE } from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import { TACTICAL_MAP_RADIUS } from '@/data/abilities';
import type { CrumblingPlatformData, SpringPadData, TimedSwitchData } from '@/data/types';
import type { Player } from '@/entities/Player';
import type { AtmosphereSystem } from './AtmosphereSystem';
import { audioSystem } from './AudioSystem';
import {
  activateTimedSwitch,
  createCrumblingPlatformState,
  createTimedSwitchState,
  type CrumblingPlatformState,
  DEFAULT_SPRING_BOOST_VELOCITY,
  stepCrumblingPlatform,
  stepTimedSwitch,
  type TimedSwitchState,
  triggerCrumble,
} from './EnvironmentalMechanics';
import { HALF_TILE, HD_TILE_SCALE, type LevelControllerContext } from './LevelControllerContext';

interface SpringPadRuntime {
  data: SpringPadData;
  sprite: Phaser.GameObjects.Image;
  lastTriggeredAt: number;
}

interface CrumblingPlatformRuntime {
  data: CrumblingPlatformData;
  state: CrumblingPlatformState;
  zone: Phaser.GameObjects.Zone;
  tiles: Array<{ img: Phaser.GameObjects.Image; baseX: number; baseY: number }>;
}

interface TimedSwitchPlatformRuntime {
  zone: Phaser.GameObjects.Zone;
  tiles: Phaser.GameObjects.Image[];
  previewRect: Phaser.GameObjects.Rectangle;
}

interface TimedSwitchCoinRuntime {
  index: number;
  x: number;
  y: number;
  collected: boolean;
  hintDot: Phaser.GameObjects.Arc;
  sprite: Phaser.Physics.Arcade.Sprite | null;
  glow: Phaser.GameObjects.Image | null;
}

interface TimedSwitchRuntime {
  data: TimedSwitchData;
  state: TimedSwitchState;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  platforms: TimedSwitchPlatformRuntime[];
  coins: TimedSwitchCoinRuntime[];
}

/**
 * Dinamiche ambientali data-driven (GP-3a): trampolini (`springPads`), piattaforme a crollo
 * (`crumblingPlatforms`) e interruttori a tempo (`timedSwitches`, stile P-Switch).
 * Estratto da `LevelScene` (GP-4) senza modifiche alla logica.
 */
export class EnvironmentController {
  readonly crumblingPlatformBodies: Phaser.Physics.Arcade.StaticGroup;
  readonly timedPlatformBodies: Phaser.Physics.Arcade.StaticGroup;

  private readonly scene: Phaser.Scene;
  private readonly atmosphere: AtmosphereSystem;
  private readonly levelDef: LevelControllerContext['levelDef'];
  private springPads: SpringPadRuntime[] = [];
  private crumblingPlatforms: CrumblingPlatformRuntime[] = [];
  private timedSwitches: TimedSwitchRuntime[] = [];
  private wasTimedSwitchHudActive = false;

  constructor(private readonly ctx: LevelControllerContext) {
    this.scene = ctx.scene;
    this.atmosphere = ctx.atmosphere;
    this.levelDef = ctx.levelDef;
    this.crumblingPlatformBodies = this.scene.physics.add.staticGroup();
    this.timedPlatformBodies = this.scene.physics.add.staticGroup();
  }

  private get player(): Player {
    return this.ctx.getPlayer();
  }

  /** Costruisce tutte le meccaniche che richiedono il Player (trampolini + P-Switch). */
  buildPlayerLinked(): void {
    this.buildSpringPads();
    this.buildTimedSwitches();
  }

  /** Collisione Player <-> piattaforme a crollo (innesca il crollo se si sta sopra). */
  setupCrumblingCollider(): void {
    this.scene.physics.add.collider(
      this.player.sprite,
      this.crumblingPlatformBodies,
      (_p, platZone) => {
        const zone = platZone as Phaser.GameObjects.Zone;
        const cp = zone.getData('crumblingRuntime') as CrumblingPlatformRuntime | undefined;
        if (!cp) return;
        const pBody = this.player.body;
        const zBody = zone.body as Phaser.Physics.Arcade.StaticBody;
        const standingOnTop =
          (pBody.touching.down || pBody.blocked.down) && pBody.bottom <= zBody.top + 14;
        if (standingOnTop) {
          const trig = triggerCrumble(cp.state, this.scene.time.now);
          if (trig.started) {
            cp.state = trig.state;
            audioSystem.playBlockBump();
            for (const t of cp.tiles) {
              t.img.setFrame(3);
            }
          }
        }
      },
    );
  }

  update(nowMs: number): void {
    this.updateCrumblingPlatforms(nowMs);
    this.updateTimedSwitches(nowMs);
  }

  /**
   * Gloria [E]: attiva da remoto gli interruttori a tempo entro il raggio.
   * Restituisce quanti ne ha attivati.
   */
  activateSwitchesInRange(x: number, y: number, radius: number, nowMs: number): number {
    let activated = 0;
    for (const sw of this.timedSwitches) {
      if (sw.state.active) continue;
      const sx = sw.data.x + HALF_TILE;
      const sy = sw.data.y + HALF_TILE;
      if (Phaser.Math.Distance.Between(x, y, sx, sy) <= radius) {
        this.activateTimedSwitchRuntime(sw, nowMs);
        activated++;
      }
    }
    return activated;
  }

  /** Evidenzia piattaforme a crollo e interruttori a tempo vicini (Mappa Tattica). */
  renderTacticalHighlights(
    g: Phaser.GameObjects.Graphics,
    px: number,
    py: number,
    pulse: number,
  ): void {
    for (const cp of this.crumblingPlatforms) {
      if (cp.state.phase === 'collapsed') continue;
      const cx = cp.data.x + cp.data.width / 2;
      const cy = cp.data.y + cp.data.height / 2;
      if (Phaser.Math.Distance.Between(px, py, cx, cy) > TACTICAL_MAP_RADIUS + 80) continue;
      g.lineStyle(2, 0xffad52, 0.85 * pulse);
      g.strokeRect(cp.data.x - 1, cp.data.y - 1, cp.data.width + 2, cp.data.height + 2);
    }

    for (const sw of this.timedSwitches) {
      if (sw.state.active) continue;
      const sx = sw.data.x + HALF_TILE;
      const sy = sw.data.y + HALF_TILE;
      if (Phaser.Math.Distance.Between(px, py, sx, sy) > TACTICAL_MAP_RADIUS + 80) continue;
      g.lineStyle(2, 0x45d9ff, 0.9 * pulse);
      g.strokeCircle(sx, sy, 22);
    }
  }

  /** Spegne la barra countdown HUD (cambio scena / shutdown). */
  emitInactiveTimerStatus(): void {
    EventBus.emit('timer:status', {
      active: false,
      label: '',
      remainingMs: 0,
      totalMs: 1,
      warning: false,
    });
  }

  buildCrumblingPlatforms(): void {
    const platforms = this.levelDef.crumblingPlatforms ?? [];
    for (const cp of platforms) {
      const cols = Math.max(1, Math.ceil(cp.width / TILE_SIZE));
      const tiles: Array<{ img: Phaser.GameObjects.Image; baseX: number; baseY: number }> = [];
      for (let c = 0; c < cols; c++) {
        const baseX = cp.x + c * TILE_SIZE + HALF_TILE;
        const baseY = cp.y + HALF_TILE;
        const img = this.scene.add
          .image(baseX, baseY, 'environmental_mechanics', 2)
          .setScale(HD_TILE_SCALE)
          .setDepth(6);
        tiles.push({ img, baseX, baseY });
      }

      const zone = this.scene.add.zone(cp.x + cp.width / 2, cp.y + cp.height / 2, cp.width, cp.height);
      this.crumblingPlatformBodies.add(zone);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;

      const runtime: CrumblingPlatformRuntime = {
        data: cp,
        state: createCrumblingPlatformState(cp.shakeMs, cp.respawnMs),
        zone,
        tiles,
      };
      zone.setData('crumblingRuntime', runtime);
      this.crumblingPlatforms.push(runtime);
    }
  }

  private updateCrumblingPlatforms(nowMs: number): void {
    for (const cp of this.crumblingPlatforms) {
      const step = stepCrumblingPlatform(cp.state, nowMs);
      cp.state = step.state;

      if (step.event === 'collapsed') {
        const body = cp.zone.body as Phaser.Physics.Arcade.StaticBody;
        body.enable = false;
        audioSystem.playCrumble();
        this.atmosphere.emitCrumbleDebris(
          cp.data.x + cp.data.width / 2,
          cp.data.y + HALF_TILE,
          cp.data.width,
        );
        for (const t of cp.tiles) {
          this.scene.tweens.killTweensOf(t.img);
          this.scene.tweens.add({
            targets: t.img,
            y: t.baseY + 26,
            alpha: 0,
            duration: 210,
            ease: 'Quad.In',
          });
        }
      } else if (step.event === 'respawned') {
        const body = cp.zone.body as Phaser.Physics.Arcade.StaticBody;
        body.enable = true;
        for (const t of cp.tiles) {
          this.scene.tweens.killTweensOf(t.img);
          t.img.setPosition(t.baseX, t.baseY).setFrame(2).setAlpha(0);
          this.scene.tweens.add({
            targets: t.img,
            alpha: 1,
            duration: 280,
            ease: 'Quad.Out',
          });
        }
      } else if (cp.state.phase === 'shaking') {
        const jitterX = Math.sin(nowMs * 0.095) * 2.6;
        const jitterY = Math.cos(nowMs * 0.13) * 1.4;
        for (const t of cp.tiles) {
          t.img.setPosition(t.baseX + jitterX, t.baseY + jitterY);
        }
      }
    }
  }

  private buildSpringPads(): void {
    const pads = this.levelDef.springPads ?? [];
    for (const sp of pads) {
      const cx = sp.x + HALF_TILE;
      const cy = sp.y + HALF_TILE;
      const sprite = this.scene.add
        .image(cx, cy, 'environmental_mechanics', 0)
        .setScale(HD_TILE_SCALE)
        .setDepth(9);

      this.atmosphere.addSoftGlow(cx, cy - 2, 26, 0xff5c8a, 0.22, 8, {
        scaleTo: 1.15,
        alphaTo: 0.12,
        duration: 1200,
      });

      const zone = this.scene.add.zone(cx, cy + 2, TILE_SIZE, TILE_SIZE - 4);
      this.scene.physics.add.existing(zone, true);

      const runtime: SpringPadRuntime = {
        data: sp,
        sprite,
        lastTriggeredAt: -99999,
      };
      this.springPads.push(runtime);

      this.scene.physics.add.overlap(this.player.sprite, zone, () => {
        const now = this.scene.time.now;
        if (now - runtime.lastTriggeredAt < 180) return;
        if (this.player.body.velocity.y < -80) return;

        runtime.lastTriggeredAt = now;
        this.player.launchFromSpring(sp.boostVelocity ?? DEFAULT_SPRING_BOOST_VELOCITY);
        audioSystem.playSpring();
        this.atmosphere.emitSpringLaunch(cx, cy - 4);

        // Squash & rebound animation
        this.scene.tweens.killTweensOf(sprite);
        sprite.setFrame(1);
        sprite.setScale(HD_TILE_SCALE * 1.24, HD_TILE_SCALE * 0.68);
        this.scene.tweens.add({
          targets: sprite,
          scaleX: HD_TILE_SCALE * 0.92,
          scaleY: HD_TILE_SCALE * 1.18,
          duration: 110,
          ease: 'Back.Out',
          onComplete: () => {
            sprite.setFrame(0);
            this.scene.tweens.add({
              targets: sprite,
              scaleX: HD_TILE_SCALE,
              scaleY: HD_TILE_SCALE,
              duration: 120,
              ease: 'Quad.Out',
            });
          },
        });
      });
    }
  }

  private buildTimedSwitches(): void {
    const switches = this.levelDef.timedSwitches ?? [];
    for (const sw of switches) {
      const cx = sw.x + HALF_TILE;
      const cy = sw.y + HALF_TILE;
      const sprite = this.scene.add
        .image(cx, cy, 'environmental_mechanics', 4)
        .setScale(HD_TILE_SCALE)
        .setDepth(9);
      const glow = this.atmosphere.addSoftGlow(cx, cy, 30, 0x45d9ff, 0.28, 8, {
        scaleTo: 1.18,
        alphaTo: 0.14,
        duration: 1050,
      });

      const platforms: TimedSwitchPlatformRuntime[] = [];
      for (const p of sw.platforms ?? []) {
        const previewRect = this.scene.add
          .rectangle(
            p.x + p.width / 2,
            p.y + p.height / 2,
            p.width,
            p.height,
            0x45d9ff,
            0.09,
          )
          .setStrokeStyle(2, 0x45d9ff, 0.45)
          .setDepth(3);

        const zone = this.scene.add.zone(p.x + p.width / 2, p.y + p.height / 2, p.width, p.height);
        this.timedPlatformBodies.add(zone);
        const body = zone.body as Phaser.Physics.Arcade.StaticBody;
        if (p.oneWay) {
          body.checkCollision.down = false;
          body.checkCollision.left = false;
          body.checkCollision.right = false;
        }
        body.enable = false;

        const cols = Math.max(1, Math.ceil(p.width / TILE_SIZE));
        const rows = Math.max(1, Math.ceil(p.height / TILE_SIZE));
        const tiles: Phaser.GameObjects.Image[] = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const tile = this.scene.add
              .image(
                p.x + c * TILE_SIZE + HALF_TILE,
                p.y + r * TILE_SIZE + HALF_TILE,
                'environmental_mechanics',
                6,
              )
              .setScale(HD_TILE_SCALE)
              .setDepth(6)
              .setVisible(false)
              .setAlpha(0);
            tiles.push(tile);
          }
        }

        platforms.push({ zone, tiles, previewRect });
      }

      const coins: TimedSwitchCoinRuntime[] = [];
      (sw.coins ?? []).forEach((coinPos, idx) => {
        const hintDot = this.scene.add
          .circle(coinPos.x, coinPos.y, 4, 0x45d9ff, 0.28)
          .setStrokeStyle(1, 0xffd166, 0.42)
          .setDepth(5);
        coins.push({
          index: idx,
          x: coinPos.x,
          y: coinPos.y,
          collected: false,
          hintDot,
          sprite: null,
          glow: null,
        });
      });

      const runtime: TimedSwitchRuntime = {
        data: sw,
        state: createTimedSwitchState(sw.durationMs),
        sprite,
        glow,
        platforms,
        coins,
      };
      this.timedSwitches.push(runtime);

      const zone = this.scene.add.zone(cx, cy, TILE_SIZE + 4, TILE_SIZE);
      this.scene.physics.add.existing(zone, true);
      this.scene.physics.add.overlap(this.player.sprite, zone, () => {
        if (!runtime.state.active) {
          this.activateTimedSwitchRuntime(runtime, this.scene.time.now);
        }
      });
    }
  }

  private activateTimedSwitchRuntime(sw: TimedSwitchRuntime, nowMs: number): void {
    const res = activateTimedSwitch(sw.state, nowMs);
    if (!res.activated) return;
    sw.state = res.state;

    const cx = sw.data.x + HALF_TILE;
    const cy = sw.data.y + HALF_TILE;
    sw.sprite.setFrame(5);
    this.scene.tweens.killTweensOf(sw.sprite);
    sw.sprite.setScale(HD_TILE_SCALE * 1.16, HD_TILE_SCALE * 0.8);
    this.scene.tweens.add({
      targets: sw.sprite,
      scaleX: HD_TILE_SCALE,
      scaleY: HD_TILE_SCALE,
      duration: 140,
      ease: 'Back.Out',
    });

    audioSystem.playAbility();
    this.atmosphere.emitAbilityBurst(cx, cy, 0x45d9ff);
    this.ctx.spawnFloatingText(cx, cy - 26, sw.data.label ?? 'P-SWITCH!', '#6ef2ff');

    for (const p of sw.platforms) {
      p.previewRect.setVisible(false);
      const body = p.zone.body as Phaser.Physics.Arcade.StaticBody;
      body.enable = true;
      p.tiles.forEach((tile, idx) => {
        this.scene.tweens.killTweensOf(tile);
        tile.setVisible(true).setAlpha(0);
        this.scene.tweens.add({
          targets: tile,
          alpha: 1,
          duration: 160,
          delay: idx * 24,
        });
      });
    }

    for (const coin of sw.coins) {
      if (coin.collected || coin.sprite) continue;
      coin.hintDot.setVisible(false);
      const coinSprite = this.scene.physics.add.staticSprite(coin.x, coin.y, 'collectibles', 0);
      coinSprite.setScale(HD_TILE_SCALE);
      coinSprite.refreshBody();
      coinSprite.setDepth(12);
      coinSprite.play('coin_spin');
      const coinGlow = this.atmosphere.addSoftGlow(coin.x, coin.y, 24, 0x45d9ff, 0.24, 11);
      coin.sprite = coinSprite;
      coin.glow = coinGlow;

      this.scene.physics.add.overlap(this.player.sprite, coinSprite, () => {
        if (coin.collected || !coin.sprite) return;
        coin.collected = true;
        coin.glow?.destroy();
        coin.glow = null;
        coin.sprite.destroy();
        coin.sprite = null;
        this.ctx.addCoins(1);
        audioSystem.playCoin();
        this.atmosphere.emitCoinSparkle(coin.x, coin.y);
        this.ctx.spawnFloatingText(coin.x, coin.y - 12, '+1', '#ffd166');
        this.ctx.emitHudState();
      });
    }
  }

  private updateTimedSwitches(nowMs: number): void {
    let activeForHud: { label: string; remainingMs: number; totalMs: number; warning: boolean } | null =
      null;

    for (const sw of this.timedSwitches) {
      if (!sw.state.active) continue;
      const step = stepTimedSwitch(sw.state, nowMs);
      sw.state = step.state;

      if (step.shouldPlayTick) {
        audioSystem.playTimerTick(step.remainingMs <= 1000);
      }

      if (step.expired) {
        sw.sprite.setFrame(4);
        for (const p of sw.platforms) {
          const body = p.zone.body as Phaser.Physics.Arcade.StaticBody;
          body.enable = false;
          p.previewRect.setVisible(true);
          for (const tile of p.tiles) {
            this.scene.tweens.killTweensOf(tile);
            tile.setVisible(false).setAlpha(0);
          }
        }
        for (const coin of sw.coins) {
          if (coin.sprite) {
            coin.sprite.destroy();
            coin.sprite = null;
          }
          if (coin.glow) {
            coin.glow.destroy();
            coin.glow = null;
          }
          if (!coin.collected) {
            coin.hintDot.setVisible(true);
          }
        }
        continue;
      }

      // Warning blink during final 2 seconds
      const blinkAlpha = step.warningActive
        ? Math.floor(step.remainingMs / 120) % 2 === 0
          ? 0.42
          : 1
        : 1;
      for (const p of sw.platforms) {
        for (const tile of p.tiles) {
          tile.setAlpha(blinkAlpha);
        }
      }
      for (const coin of sw.coins) {
        coin.sprite?.setAlpha(blinkAlpha);
      }

      if (!activeForHud || step.remainingMs < activeForHud.remainingMs) {
        activeForHud = {
          label: sw.data.label ?? 'P-SWITCH',
          remainingMs: step.remainingMs,
          totalMs: sw.state.durationMs,
          warning: step.warningActive,
        };
      }
    }

    if (activeForHud) {
      this.wasTimedSwitchHudActive = true;
      EventBus.emit('timer:status', {
        active: true,
        label: activeForHud.label,
        remainingMs: activeForHud.remainingMs,
        totalMs: activeForHud.totalMs,
        warning: activeForHud.warning,
      });
    } else if (this.wasTimedSwitchHudActive) {
      this.wasTimedSwitchHudActive = false;
      EventBus.emit('timer:status', {
        active: false,
        label: '',
        remainingMs: 0,
        totalMs: 1,
        warning: false,
      });
    }
  }
}
