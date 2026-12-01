import Phaser from 'phaser';
import {
  RENDER_SCALE,
  SCENES,
  TILE_SIZE,
  uiTextStyle,
} from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import { WORLD1_LEVEL1 } from '@/data/levels/world1_level1';
import { WORLD1_LEVEL2 } from '@/data/levels/world1_level2';
import { WORLD1_LEVEL3 } from '@/data/levels/world1_level3';
import type {
  InteractiveBlockData,
  LevelDefinition,
  MechanismData,
  SecretZoneData,
} from '@/data/types';
import { Boss } from '@/entities/Boss';
import { Enemy } from '@/entities/Enemy';
import { type AbilityPulseEvent, Player } from '@/entities/Player';
import { ProjectileManager } from '@/entities/Projectile';
import { AtmosphereSystem } from '@/systems/AtmosphereSystem';
import { audioSystem } from '@/systems/AudioSystem';
import { InputSystem } from '@/systems/InputSystem';
import { buildParallaxBackdrop } from '@/systems/ParallaxBackdrop';
import { saveSystem } from '@/systems/SaveSystem';

interface MovingPlatformRuntime {
  axis: 'x' | 'y';
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
  width: number;
  height: number;
  zone: Phaser.GameObjects.Zone;
  body: Phaser.Physics.Arcade.Body;
  tiles: Phaser.GameObjects.Image[];
  glow: Phaser.GameObjects.Image | null;
  lastX: number;
  lastY: number;
}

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

interface InteractiveBlockRuntime {
  data: InteractiveBlockData;
  sprite: Phaser.GameObjects.Image;
  zone: Phaser.GameObjects.Zone;
  remainingHits: number;
  revealed: boolean;
  lastHitAt: number;
}

export const LEVELS_REGISTRY: Record<string, LevelDefinition> = {
  world1_level1: WORLD1_LEVEL1,
  world1_level2: WORLD1_LEVEL2,
  world1_level3: WORLD1_LEVEL3,
};

const HALF_TILE = TILE_SIZE / 2;
const HD_TILE_SCALE = 0.5; // world1_tiles.png & collectibles.png sono 64x64 HD -> 32x32 logici (64x64 fisici Retina)

function resolvePlatformTileFrame(tileIndex: number, col: number, cols: number): number {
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

export class LevelScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private player!: Player;
  private inputSystem!: InputSystem;
  private atmosphere!: AtmosphereSystem;
  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private projectiles!: ProjectileManager;
  private interactiveBlocks: InteractiveBlockRuntime[] = [];
  private interactiveBlockBodies!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatformRuntime[] = [];
  private secretZones: SecretZoneRuntime[] = [];
  private mechanisms: MechanismRuntime[] = [];
  private signposts: SignpostRuntime[] = [];
  private solidBodies!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayBodies!: Phaser.Physics.Arcade.StaticGroup;

  private riddenPlatform: MovingPlatformRuntime | null = null;
  private respawnPoint = { x: 144, y: 676 };
  private coins = 0;
  private totalCoinsInLevel = 0;
  private collectedSouvenirs: string[] = [];
  private totalSouvenirsInLevel = 0;
  private levelStartTimeMs = 0;
  private isPaused = false;
  private isCompleted = false;
  private hitStopUntil = 0;
  private isHitStopped = false;
  private wasPlayerGrounded = true;
  private lastFootstepDustAt = 0;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super(SCENES.LEVEL);
  }

  init(data?: { levelId?: string }): void {
    const levelId = data?.levelId ?? 'world1_level1';
    this.levelDef = LEVELS_REGISTRY[levelId] ?? WORLD1_LEVEL1;
    this.enemies = [];
    this.boss = null;
    this.interactiveBlocks = [];
    this.movingPlatforms = [];
    this.secretZones = [];
    this.mechanisms = [];
    this.signposts = [];
    this.riddenPlatform = null;
    this.respawnPoint = { ...this.levelDef.spawn };
    this.coins = 0;
    this.collectedSouvenirs = [];
    this.isPaused = false;
    this.isCompleted = false;
    this.hitStopUntil = 0;
    this.isHitStopped = false;
    this.wasPlayerGrounded = true;
    this.lastFootstepDustAt = 0;
    this.unsubscribers = [];
  }

  create(): void {
    this.levelStartTimeMs = this.time.now;
    this.inputSystem = new InputSystem(this);
    this.atmosphere = new AtmosphereSystem(this);

    this.physics.world.setBounds(0, 0, this.levelDef.width, this.levelDef.height);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.solidBodies = this.physics.add.staticGroup();
    this.oneWayBodies = this.physics.add.staticGroup();
    this.interactiveBlockBodies = this.physics.add.staticGroup();
    this.projectiles = new ProjectileManager(this);

    buildParallaxBackdrop(this, this.levelDef);
    this.atmosphere.startNocturnalMotes();
    this.buildPlatforms();
    this.buildMovingPlatforms();
    this.buildSecretZones();
    this.buildMechanisms();
    this.buildSignposts();

    // Instantiate Player BEFORE any method registering overlaps against this.player.sprite
    const save = saveSystem.loadSave();
    this.player = new Player(
      this,
      this.levelDef.spawn.x,
      this.levelDef.spawn.y,
      save.lastPlayedCharacter,
    );

    this.buildInteractiveBlocks();
    this.buildCheckpoints();
    this.buildHazards();
    this.buildCollectibles();
    this.buildEnemies();
    this.buildBoss();
    this.buildProjectilesCollision();
    this.buildJourneyStar();
    this.setupCollisions();
    this.setupCamera();

    this.unsubscribers.push(
      EventBus.on('ui:ready', () => this.emitHudState()),
      EventBus.on('level:pause-toggle', () => this.togglePause()),
      EventBus.on('level:exit-to-map', () => this.exitToWorldMap()),
    );

    // Launch parallel HUD & touch controls overlay
    if (this.scene.isActive(SCENES.UI)) {
      this.scene.stop(SCENES.UI);
    }
    this.scene.launch(SCENES.UI, {
      levelId: this.levelDef.id,
      levelTitle: `${this.levelDef.code} · ${this.levelDef.name}`,
    });
    this.emitHudState();

    // Show intro narrative after a short breath
    this.time.delayedCall(350, () => {
      if (!this.isCompleted) {
        EventBus.emit('dialogue:show', {
          lines: this.levelDef.introDialogue,
          autoCloseMs: 6500,
        });
      }
    });

    this.events.on('postupdate', this.syncMovingPlatformVisuals, this);
    this.events.once('shutdown', () => this.cleanup());
  }

  update(time: number, delta: number): void {
    if (this.isCompleted) return;

    this.inputSystem.update(time);

    if (this.inputSystem.consumePausePressed()) {
      this.togglePause();
      return;
    }

    if (this.inputSystem.consumeMutePressed()) {
      audioSystem.toggleMute();
    }

    if (this.isPaused) return;

    // Breve hit-stop (30-50ms) sugli impatti stomp / guscio
    if (this.isHitStopped) {
      if (time < this.hitStopUntil) {
        return;
      }
      this.isHitStopped = false;
      this.physics.world.resume();
    }

    this.updateMovingPlatforms();

    const dtSec = Math.min(delta, 50) / 1000;
    const { abilityTriggered, swapped } = this.player.update(time, dtSec, this.inputSystem);

    // Particelle leggere ai passi e all'atterraggio (senza modificare la fisica del player)
    const isGroundedNow = this.player.body.blocked.down || this.player.body.touching.down;
    if (!this.wasPlayerGrounded && isGroundedNow) {
      this.atmosphere.emitLandingDust(this.player.sprite.x, this.player.body.bottom, 1.0);
    } else if (
      isGroundedNow &&
      !this.player.isCrouching &&
      Math.abs(this.player.body.velocity.x) > 85 &&
      time - this.lastFootstepDustAt >= 175
    ) {
      this.lastFootstepDustAt = time;
      this.atmosphere.emitFootstepDust(
        this.player.sprite.x,
        this.player.body.bottom,
        this.player.body.velocity.x,
      );
    }
    this.wasPlayerGrounded = isGroundedNow;

    // Mantiene il personaggio aderente alle pedane verticali in discesa (il trascinamento orizzontale è gestito nativamente da Phaser con friction.x = 1)
    if (
      this.riddenPlatform &&
      this.riddenPlatform.axis === 'y' &&
      this.riddenPlatform.body.velocity.y > 0 &&
      this.player.body.velocity.y >= 0
    ) {
      this.player.body.setVelocityY(
        Math.max(this.player.body.velocity.y, this.riddenPlatform.body.velocity.y + 15),
      );
    }
    this.riddenPlatform = null;

    if (swapped) {
      saveSystem.saveCharacterPreference(this.player.characterId);
      this.emitHudState();
    }

    if (abilityTriggered) {
      this.handleAbilityPulse(abilityTriggered);
    }

    for (const enemy of this.enemies) {
      enemy.update(
        time,
        dtSec,
        this.player.sprite.x,
        this.player.sprite.y,
        (cfg) => this.projectiles.spawn(cfg, time),
        (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
      );
    }

    this.boss?.update(time, dtSec, this.player.sprite.x, this.player.sprite.y);

    this.projectiles.update(time, dtSec);

    this.checkSignpostProximity(time);

    // Pit fall check
    if (this.player.sprite.y > this.levelDef.height + 72) {
      this.handlePitFall(time);
    }
  }

  private buildPlatforms(): void {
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
          this.add
            .image(tx, ty, 'world1_tiles', frame)
            .setScale(HD_TILE_SCALE)
            .setDepth(2);

          // Soft warm amber glow halo & diagonal light cone on lit apartment windows
          if (frame === 2) {
            this.atmosphere.addSoftGlow(tx, ty, 38, 0xffbe55, 0.24, 3);
            if ((r + c) % 2 === 0) {
              this.atmosphere.addWindowLightCone(tx, ty + 10, c % 4 === 1, 0.13, 3);
            }
          }
        }
      }

      // Soft ambient neon/cyan halo behind floating Chat-Bubble & Streaming Bar platforms
      if (p.tileIndex === 3) {
        this.atmosphere.addSoftGlow(
          p.x + p.width / 2,
          p.y + HALF_TILE,
          Math.max(48, p.width * 0.56),
          0x49d4ff,
          0.16,
          1,
        );
      } else if (p.tileIndex === 4) {
        this.atmosphere.addSoftGlow(
          p.x + p.width / 2,
          p.y + HALF_TILE,
          Math.max(52, p.width * 0.56),
          0xff4cd8,
          0.18,
          1,
        );
      }

      // Rooftop decoration (antennas & wrought-iron railings on brick rooftops)
      if (p.tileIndex === 0 && p.width >= 320) {
        this.add
          .image(p.x + 48, p.y - HALF_TILE, 'world1_tiles', 11)
          .setScale(HD_TILE_SCALE)
          .setDepth(1);
        if (p.width >= 480) {
          this.add
            .image(p.x + p.width - 52, p.y - HALF_TILE, 'world1_tiles', 11)
            .setScale(HD_TILE_SCALE)
            .setFlipX(true)
            .setDepth(1);
        }
        for (let rx = 96; rx < p.width - 64; rx += 64) {
          this.add
            .image(p.x + rx, p.y - HALF_TILE, 'world1_tiles', 12)
            .setScale(HD_TILE_SCALE)
            .setDepth(1);
        }
      }

      const zone = this.add.zone(p.x + p.width / 2, p.y + p.height / 2, p.width, p.height);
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

  private buildMovingPlatforms(): void {
    for (const mp of this.levelDef.movingPlatforms) {
      const zone = this.add.zone(
        mp.x + mp.width / 2,
        mp.y + mp.height / 2,
        mp.width,
        mp.height,
      );
      this.physics.add.existing(zone, false);
      const body = zone.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      body.setFriction(1, 0);
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;

      const tiles: Phaser.GameObjects.Image[] = [];
      const cols = Math.ceil(mp.width / TILE_SIZE);
      for (let c = 0; c < cols; c++) {
        const frame = resolvePlatformTileFrame(mp.tileIndex, c, cols);
        const img = this.add
          .image(mp.x + c * TILE_SIZE + HALF_TILE, mp.y + HALF_TILE, 'world1_tiles', frame)
          .setScale(HD_TILE_SCALE)
          .setDepth(5);
        tiles.push(img);
      }

      const glowColor = mp.tileIndex === 4 ? 0xff4cd8 : mp.tileIndex === 3 ? 0x49d4ff : 0;
      const glow =
        glowColor !== 0
          ? this.atmosphere.addSoftGlow(
              mp.x + mp.width / 2,
              mp.y + HALF_TILE,
              Math.max(48, mp.width * 0.55),
              glowColor,
              0.2,
              4,
            )
          : null;

      this.movingPlatforms.push({
        axis: mp.axis,
        min: mp.min,
        max: mp.max,
        speed: mp.speed,
        dir: 1,
        width: mp.width,
        height: mp.height,
        zone,
        body,
        tiles,
        glow,
        lastX: body.x,
        lastY: body.y,
      });
    }
  }

  private updateMovingPlatforms(): void {
    for (const mp of this.movingPlatforms) {
      const leftEdge = mp.zone.x - mp.width / 2;
      const topEdge = mp.zone.y - mp.height / 2;

      if (mp.axis === 'x') {
        if (leftEdge <= mp.min) mp.dir = 1;
        else if (leftEdge >= mp.max) mp.dir = -1;
        mp.body.setVelocity(mp.dir * mp.speed, 0);
      } else {
        if (topEdge <= mp.min) mp.dir = 1;
        else if (topEdge >= mp.max) mp.dir = -1;
        mp.body.setVelocity(0, mp.dir * mp.speed);
      }
    }
  }

  private syncMovingPlatformVisuals(): void {
    for (const mp of this.movingPlatforms) {
      const startX = mp.zone.x - mp.width / 2 + HALF_TILE;
      const startY = mp.zone.y - mp.height / 2 + HALF_TILE;
      mp.tiles.forEach((tile, idx) => {
        tile.setPosition(startX + idx * TILE_SIZE, startY);
      });
      mp.glow?.setPosition(mp.zone.x, mp.zone.y);
    }
  }

  private buildSecretZones(): void {
    for (const sz of this.levelDef.secretZones) {
      const tiles: Phaser.GameObjects.Image[] = [];
      const cols = Math.ceil(sz.wallWidth / TILE_SIZE);
      const rows = Math.ceil(sz.wallHeight / TILE_SIZE);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tile = this.add
            .image(
              sz.wallX + c * TILE_SIZE + HALF_TILE,
              sz.wallY + r * TILE_SIZE + HALF_TILE,
              'world1_tiles',
              sz.tileIndex,
            )
            .setScale(HD_TILE_SCALE)
            .setDepth(6);
          tiles.push(tile);
        }
      }

      const hintMarker = this.add
        .image(sz.wallX - 12, sz.wallY + sz.wallHeight / 2, 'collectibles', 8)
        .setScale(HD_TILE_SCALE)
        .setDepth(7)
        .setAlpha(0.85);
      this.tweens.add({
        targets: hintMarker,
        alpha: 0.3,
        scale: HD_TILE_SCALE * 1.18,
        duration: 700,
        yoyo: true,
        repeat: -1,
      });

      const colliderZone = this.add.zone(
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
      const terminalSprite = this.add
        .image(m.terminalX + HALF_TILE, m.terminalY + HALF_TILE, 'collectibles', 6)
        .setScale(HD_TILE_SCALE)
        .setDepth(8);

      const previewRect = this.add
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
      this.add
        .image(sp.x + HALF_TILE, sp.y + HALF_TILE, 'world1_tiles', 14)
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

  private buildCheckpoints(): void {
    for (const cp of this.levelDef.checkpoints) {
      const lantern = this.add
        .image(cp.x + HALF_TILE, cp.y + HALF_TILE, 'world1_tiles', 15)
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
      const zone = this.add.zone(cp.x + HALF_TILE, cp.y, 48, 64);
      this.physics.add.existing(zone, true);

      let triggered = false;
      this.physics.add.overlap(this.player.sprite, zone, () => {
        if (triggered) return;
        triggered = true;
        this.respawnPoint = { x: cp.x + HALF_TILE, y: cp.y - HALF_TILE };
        audioSystem.playCoin();

        idleGlow.destroy();
        this.atmosphere.addSoftGlow(lantern.x, lantern.y - 6, 46, 0xffe478, 0.44, 3, {
          scaleTo: 1.24,
          alphaTo: 0.24,
          duration: 900,
        });
        this.atmosphere.emitCoinSparkle(lantern.x, lantern.y - 8);

        const pop = this.add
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
        this.tweens.add({
          targets: pop,
          y: pop.y - 28,
          alpha: 0,
          duration: 900,
          onComplete: () => pop.destroy(),
        });
      });
    }
  }

  private buildHazards(): void {
    const hazardGroup = this.physics.add.staticGroup();
    for (const h of this.levelDef.hazards) {
      const cols = Math.ceil(h.width / TILE_SIZE);
      for (let c = 0; c < cols; c++) {
        this.add
          .image(h.x + c * TILE_SIZE + HALF_TILE, h.y + HALF_TILE, 'world1_tiles', h.tileIndex)
          .setScale(HD_TILE_SCALE)
          .setDepth(7);
      }
      const zone = this.add.zone(
        h.x + h.width / 2,
        h.y + h.height / 2 + 4,
        h.width - 8,
        h.height - 8,
      );
      hazardGroup.add(zone);
    }

    this.physics.add.overlap(this.player.sprite, hazardGroup, () => {
      const now = this.time.now;
      const knockDir = this.player.body.velocity.x >= 0 ? -1 : 1;
      if (this.player.hurt(now, knockDir)) {
        this.emitHudState();
        if (this.player.hp <= 0) {
          this.respawnAtCheckpoint(now, true);
        }
      }
    });
  }

  private buildCollectibles(): void {
    const group = this.physics.add.staticGroup();
    this.totalCoinsInLevel = 0;
    this.totalSouvenirsInLevel = 0;

    for (const c of this.levelDef.collectibles) {
      let sprite: Phaser.Physics.Arcade.Sprite;
      let glow: Phaser.GameObjects.Image;
      if (c.kind === 'coin') {
        this.totalCoinsInLevel++;
        sprite = this.physics.add.staticSprite(c.x, c.y, 'collectibles', 0);
        sprite.setScale(HD_TILE_SCALE);
        sprite.refreshBody();
        sprite.play('coin_spin');
        glow = this.atmosphere.addSoftGlow(c.x, c.y, 22, 0xffd147, 0.18, 11);
      } else if (c.kind === 'souvenir') {
        this.totalSouvenirsInLevel++;
        sprite = this.physics.add.staticSprite(c.x, c.y, 'collectibles', 4);
        sprite.setScale(HD_TILE_SCALE);
        sprite.refreshBody();
        glow = this.atmosphere.addSoftGlow(c.x, c.y, 38, 0x49e2ff, 0.34, 11, {
          scaleTo: 1.22,
          alphaTo: 0.18,
          duration: 1050,
        });
        this.tweens.add({
          targets: [sprite, glow],
          y: c.y - 8,
          duration: 750,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      } else {
        sprite = this.physics.add.staticSprite(c.x, c.y, 'collectibles', 5);
        sprite.setScale(HD_TILE_SCALE);
        sprite.refreshBody();
        glow = this.atmosphere.addSoftGlow(c.x, c.y, 28, 0xff4d88, 0.26, 11, {
          scaleTo: 1.18,
          alphaTo: 0.14,
          duration: 850,
        });
        this.tweens.add({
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

    this.physics.add.overlap(this.player.sprite, group, (_p, itemObj) => {
      const sprite = itemObj as Phaser.Physics.Arcade.Sprite;
      const data = sprite.getData('collectibleData') as
        | LevelDefinition['collectibles'][number]
        | undefined;
      if (!data) return;

      const glow = sprite.getData('collectibleGlow') as Phaser.GameObjects.Image | undefined;
      glow?.destroy();
      sprite.destroy();

      if (data.kind === 'coin') {
        this.coins++;
        audioSystem.playCoin();
        this.atmosphere.emitCoinSparkle(data.x, data.y);
        this.spawnFloatingText(data.x, data.y - 12, '+1', '#ffd166');
      } else if (data.kind === 'souvenir') {
        if (!this.collectedSouvenirs.includes(data.id)) {
          this.collectedSouvenirs.push(data.id);
        }
        audioSystem.playSouvenir();
        this.atmosphere.emitSouvenirBurst(data.x, data.y);
        this.spawnFloatingText(data.x, data.y - 16, 'SOUVENIR!', '#49e2ff');
        EventBus.emit('souvenir:collected', {
          id: data.id,
          title: data.title ?? 'Souvenir',
          description: data.description ?? '',
        });
      } else if (data.kind === 'heart') {
        if (this.player.hp < this.player.maxHp) {
          this.player.heal(1);
          this.spawnFloatingText(data.x, data.y - 12, '+1 ♥', '#ff5983');
        } else {
          this.coins += 5;
          this.spawnFloatingText(data.x, data.y - 12, '+5 ●', '#ffd166');
        }
        audioSystem.playCoin();
        this.atmosphere.emitImpactBurst(data.x, data.y, 0xff5983, 9);
      }

      this.emitHudState();
    });
  }

  private buildInteractiveBlocks(): void {
    const blocks = this.levelDef.interactiveBlocks ?? [];
    for (const b of blocks) {
      const cx = b.x + HALF_TILE;
      const cy = b.y + HALF_TILE;
      const isHidden = Boolean(b.hidden);

      const sprite = this.add
        .image(cx, cy, 'interactive_blocks', 0)
        .setScale(0.5)
        .setDepth(8)
        .setAlpha(isHidden ? 0 : 1);

      const zone = this.add.zone(cx, cy, TILE_SIZE, TILE_SIZE);
      this.interactiveBlockBodies.add(zone);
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

    this.physics.add.collider(
      this.player.sprite,
      this.interactiveBlockBodies,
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
    const now = this.time.now;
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
    this.tweens.killTweensOf(block.sprite);
    block.sprite.setY(baseY);
    this.tweens.add({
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
      this.coins++;
      audioSystem.playCoin();
      this.atmosphere.emitCoinSparkle(cx, spawnY);
      this.spawnFloatingText(cx, spawnY - 16, '+1', '#ffd166');
      const coinPop = this.add
        .sprite(cx, spawnY, 'collectibles', 0)
        .setScale(HD_TILE_SCALE)
        .setDepth(16);
      coinPop.play('coin_spin');
      this.tweens.add({
        targets: coinPop,
        y: spawnY - 42,
        alpha: 0,
        duration: 420,
        ease: 'Quad.Out',
        onComplete: () => coinPop.destroy(),
      });
      this.emitHudState();
    } else if (block.data.reward === 'heart') {
      const heart = this.physics.add.staticSprite(cx, spawnY - 6, 'collectibles', 5).setDepth(14);
      heart.setScale(0.1);
      this.atmosphere.emitImpactBurst(cx, spawnY, 0xff6b94, 8);
      this.tweens.add({
        targets: heart,
        scale: HD_TILE_SCALE,
        y: spawnY - 14,
        duration: 240,
        ease: 'Back.Out',
        onComplete: () => heart.refreshBody(),
      });
      this.physics.add.overlap(this.player.sprite, heart, () => {
        if (!heart.active) return;
        heart.destroy();
        if (this.player.hp < this.player.maxHp) {
          this.player.heal(1);
          this.spawnFloatingText(cx, spawnY - 20, '+1 ♥', '#ff5983');
        } else {
          this.coins += 5;
          this.spawnFloatingText(cx, spawnY - 20, '+5 ●', '#ffd166');
        }
        audioSystem.playCoin();
        this.atmosphere.emitImpactBurst(cx, spawnY - 14, 0xff5983, 9);
        this.emitHudState();
      });
    } else if (block.data.reward === 'shield') {
      const shield = this.physics.add
        .staticSprite(cx, spawnY - 8, 'interactive_blocks', 2)
        .setDepth(14);
      shield.setScale(0.1);
      this.atmosphere.emitImpactBurst(cx, spawnY, 0x49e2ff, 10);
      this.tweens.add({
        targets: shield,
        scale: 0.48,
        y: spawnY - 16,
        duration: 260,
        ease: 'Back.Out',
        onComplete: () => shield.refreshBody(),
      });
      this.physics.add.overlap(this.player.sprite, shield, () => {
        if (!shield.active) return;
        shield.destroy();
        this.player.grantShield();
        this.atmosphere.emitAbilityBurst(cx, spawnY - 16, 0x49e2ff);
        this.spawnFloatingText(cx, spawnY - 22, 'SCUDO LUCE!', '#49e2ff');
        this.emitHudState();
      });
    }
  }

  private buildEnemies(): void {
    const enemySprites = this.physics.add.group();
    for (const eData of this.levelDef.enemies) {
      const enemy = new Enemy(this, eData);
      this.enemies.push(enemy);
      enemySprites.add(enemy.sprite);
    }

    this.physics.add.collider(enemySprites, this.solidBodies);
    this.physics.add.collider(enemySprites, this.oneWayBodies);
    this.physics.add.collider(enemySprites, this.interactiveBlockBodies);

    // Sliding turtle shell plows through other enemies for Mario-style combos!
    this.physics.add.overlap(enemySprites, enemySprites, (objA, objB) => {
      const enemyA = (objA as Phaser.Physics.Arcade.Sprite).getData('enemyInstance') as
        | Enemy
        | undefined;
      const enemyB = (objB as Phaser.Physics.Arcade.Sprite).getData('enemyInstance') as
        | Enemy
        | undefined;
      if (!enemyA || !enemyB || enemyA === enemyB || !enemyA.alive || !enemyB.alive) return;

      if (enemyA.isSlidingShell() && !enemyB.isSlidingShell()) {
        if (enemyB.defeatByShell()) {
          this.coins += 3;
          this.spawnFloatingText(enemyB.sprite.x, enemyB.sprite.y - 24, 'COMBO +3!', '#ffd166');
          this.atmosphere.emitImpactBurst(enemyB.sprite.x, enemyB.sprite.y, 0xffa83d, 14);
          this.triggerHitStop(48);
          this.cameras.main.shake(90, 0.005);
          this.emitHudState();
        }
      } else if (enemyB.isSlidingShell() && !enemyA.isSlidingShell()) {
        if (enemyA.defeatByShell()) {
          this.coins += 3;
          this.spawnFloatingText(enemyA.sprite.x, enemyA.sprite.y - 24, 'COMBO +3!', '#ffd166');
          this.atmosphere.emitImpactBurst(enemyA.sprite.x, enemyA.sprite.y, 0xffa83d, 14);
          this.triggerHitStop(48);
          this.cameras.main.shake(90, 0.005);
          this.emitHudState();
        }
      }
    });

    this.physics.add.overlap(this.player.sprite, enemySprites, (_p, enemyObj) => {
      const enemy = (enemyObj as Phaser.Physics.Arcade.Sprite).getData('enemyInstance') as
        | Enemy
        | undefined;
      if (!enemy) return;

      const result = enemy.handlePlayerCollision(
        this.player,
        this.time.now,
        (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
      );
      if (result === 'stomped') {
        this.coins += 2;
        this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 20, '+2', '#ffd166');
        this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y - 8, 0xffe066, 10);
        this.triggerHitStop(40);
        this.cameras.main.shake(65, 0.003);
        this.emitHudState();
      } else if (result === 'kicked') {
        this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y, 0xff6b8a, 8);
        this.triggerHitStop(32);
        this.emitHudState();
      } else if (result === 'jammed') {
        this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y - 8, 0x49e2ff, 8);
        this.triggerHitStop(34);
        this.emitHudState();
      } else if (result === 'hurt') {
        this.emitHudState();
        if (this.player.hp <= 0) {
          this.respawnAtCheckpoint(this.time.now, true);
        }
      }
    });
  }

  private buildBoss(): void {
    const bossData = this.levelDef.boss;
    if (!bossData) return;

    this.boss = new Boss(this, bossData, this.atmosphere, this.solidBodies, {
      spawnProjectile: (cfg) => this.projectiles.spawn(cfg, this.time.now),
      onFloatingText: (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
      onBarrierOpened: () => {
        this.atmosphere.emitSouvenirBurst(
          bossData.barrierX + bossData.barrierWidth / 2,
          bossData.barrierY + bossData.barrierHeight / 2,
        );
      },
      onDefeated: () => {
        this.coins += 10;
        this.emitHudState();
      },
    });

    this.physics.add.overlap(this.player.sprite, this.boss.sprite, () => {
      if (!this.boss) return;
      const outcome = this.boss.handlePlayerCollision(this.player, this.time.now);
      if (outcome === 'damaged') {
        this.coins += 3;
        this.triggerHitStop(45);
        this.emitHudState();
      } else if (outcome === 'defeated') {
        this.triggerHitStop(50);
        this.emitHudState();
      } else if (outcome === 'bounced') {
        this.triggerHitStop(32);
      } else if (outcome === 'hurt_player') {
        this.emitHudState();
        if (this.player.hp <= 0) {
          this.respawnAtCheckpoint(this.time.now, true);
        }
      }
    });
  }

  private buildProjectilesCollision(): void {
    this.physics.add.collider(this.projectiles.group, this.solidBodies, (projObj) => {
      this.projectiles.destroyProjectile(projObj as Phaser.Physics.Arcade.Image, true);
    });
    this.physics.add.collider(this.projectiles.group, this.interactiveBlockBodies, (projObj) => {
      this.projectiles.destroyProjectile(projObj as Phaser.Physics.Arcade.Image, true);
    });

    this.physics.add.overlap(this.player.sprite, this.projectiles.group, (_p, projObj) => {
      const proj = projObj as Phaser.Physics.Arcade.Image;
      const knockDir = this.player.sprite.x < proj.x ? -1 : 1;
      this.projectiles.destroyProjectile(proj, true);

      const now = this.time.now;
      if (this.player.hurt(now, knockDir)) {
        this.emitHudState();
        if (this.player.hp <= 0) {
          this.respawnAtCheckpoint(now, true);
        }
      }
    });
  }

  private buildJourneyStar(): void {
    const star = this.physics.add.staticSprite(
      this.levelDef.journeyStar.x,
      this.levelDef.journeyStar.y,
      'journey_star',
      0,
    );
    star.setScale(0.32);
    star.refreshBody();
    star.setDepth(15);
    star.play('star_glow');

    // Doppio alone radiante dorato in stile style-test-level-1-1.jpg
    const outerGlow = this.atmosphere.addSoftGlow(star.x, star.y, 84, 0xffc845, 0.36, 13, {
      scaleTo: 1.24,
      alphaTo: 0.2,
      duration: 1300,
    });
    const innerGlow = this.atmosphere.addSoftGlow(star.x, star.y, 44, 0xfff6bd, 0.48, 14, {
      scaleTo: 1.16,
      alphaTo: 0.28,
      duration: 900,
    });

    this.tweens.add({
      targets: [star, outerGlow, innerGlow],
      y: star.y - 10,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.physics.add.overlap(this.player.sprite, star, () => {
      if (this.isCompleted) return;
      outerGlow.destroy();
      innerGlow.destroy();
      this.atmosphere.emitSouvenirBurst(star.x, star.y);
      this.completeLevel(star);
    });
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player.sprite, this.solidBodies);
    this.physics.add.collider(this.player.sprite, this.oneWayBodies);

    const movingZones = this.movingPlatforms.map((mp) => mp.zone);
    this.physics.add.collider(this.player.sprite, movingZones, (_p, platZone) => {
      const mp = this.movingPlatforms.find((m) => m.zone === platZone);
      if (mp && this.player.body.touching.down) {
        this.riddenPlatform = mp;
      }
    });
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setZoom(RENDER_SCALE);
    cam.setBounds(0, 0, this.levelDef.width, this.levelDef.height);
    cam.startFollow(this.player.sprite, true, 0.14, 0.14);
    cam.setDeadzone(88, 48);
  }

  private handleAbilityPulse(ev: AbilityPulseEvent): void {
    this.atmosphere.emitAbilityBurst(ev.x, ev.y, this.player.stats.accentHex);

    // Check Boss shield interaction (Matteo & Gloria [E])
    this.boss?.handleAbilityPulse(ev.characterId, ev.x, ev.y, ev.radius, this.time.now);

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

    // Matteo also reveals nearby hidden '?' blocks!
    if (ev.characterId === 'matteo') {
      for (const block of this.interactiveBlocks) {
        if (block.revealed) continue;
        const bx = block.data.x + HALF_TILE;
        const by = block.data.y + HALF_TILE;
        if (Phaser.Math.Distance.Between(ev.x, ev.y, bx, by) <= ev.radius) {
          block.revealed = true;
          block.sprite.setAlpha(0.92);
          const bBody = block.zone.body as Phaser.Physics.Arcade.StaticBody;
          bBody.checkCollision.up = true;
          bBody.checkCollision.left = true;
          bBody.checkCollision.right = true;
          bBody.checkCollision.down = true;
          this.spawnFloatingText(bx, by - 22, 'BLOCCO TROVATO!', '#48e8d8');
          audioSystem.playCoin();
        }
      }
    }

    // Gloria's Strategic Pulse also deflects nearby projectiles and jams nearby turrets!
    if (ev.characterId === 'gloria') {
      const deflected = this.projectiles.deflectNear(ev.x, ev.y, ev.radius * 0.72);
      if (deflected > 0) {
        this.coins += deflected;
        this.spawnFloatingText(ev.x, ev.y - 46, `DEVIATO +${deflected}!`, '#f57693');
        this.emitHudState();
      }
      for (const enemy of this.enemies) {
        if (!enemy.alive || enemy.data.kind !== 'turret') continue;
        const dist = Phaser.Math.Distance.Between(ev.x, ev.y, enemy.sprite.x, enemy.sprite.y);
        if (dist <= ev.radius && enemy.jam(this.time.now, 4500)) {
          this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 28, 'TORRETTA JAM!', '#f57693');
        }
      }
    }

    // Check Mechanisms (Gloria)
    for (const mech of this.mechanisms) {
      if (mech.activated) continue;
      const tx = mech.data.terminalX + HALF_TILE;
      const ty = mech.data.terminalY + HALF_TILE;
      const dist = Phaser.Math.Distance.Between(ev.x, ev.y, tx, ty);
      if (dist <= ev.radius) {
        if (ev.characterId === 'gloria') {
          this.activateMechanism(mech);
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
  }

  private openSecretZone(sz: SecretZoneRuntime): void {
    sz.opened = true;
    const body = sz.colliderZone.body as Phaser.Physics.Arcade.StaticBody | undefined;
    if (body) {
      body.enable = false;
    }
    sz.hintMarker.destroy();

    sz.tiles.forEach((t, idx) => {
      this.tweens.add({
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
    this.atmosphere.emitAbilityBurst(m.terminalX + HALF_TILE, m.terminalY + HALF_TILE, 0xff70c8);
    this.atmosphere.addSoftGlow(
      m.bridgeX + m.bridgeWidth / 2,
      m.bridgeY + HALF_TILE,
      Math.max(64, m.bridgeWidth * 0.42),
      0xff6bd6,
      0.16,
      4,
    );
    const cols = Math.ceil(m.bridgeWidth / TILE_SIZE);
    for (let c = 0; c < cols; c++) {
      const tile = this.add
        .image(m.bridgeX + c * TILE_SIZE + HALF_TILE, m.bridgeY + HALF_TILE, 'world1_tiles', 7)
        .setScale(HD_TILE_SCALE)
        .setDepth(5)
        .setAlpha(0);
      this.tweens.add({
        targets: tile,
        alpha: 1,
        duration: 220,
        delay: c * 35,
      });
    }

    const bridgeZone = this.add.zone(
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

  private checkSignpostProximity(nowMs: number): void {
    for (const sp of this.signposts) {
      const dist = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        sp.x,
        sp.y,
      );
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

  private handlePitFall(nowMs: number): void {
    audioSystem.playHurt();
    this.player.hp = Math.max(0, this.player.hp - 1);
    const resetHp = this.player.hp <= 0;
    this.respawnAtCheckpoint(nowMs, resetHp);
  }

  private respawnAtCheckpoint(nowMs: number, resetHp: boolean): void {
    this.player.respawnAt(this.respawnPoint.x, this.respawnPoint.y, nowMs, resetHp);
    if (this.boss && !this.boss.isDefeated() && this.respawnPoint.x < this.boss.data.arenaMinX) {
      this.boss.resetToDormant();
    }
    this.cameras.main.flash(180, 25, 18, 45);
    this.emitHudState();
  }

  private completeLevel(star: Phaser.Physics.Arcade.Sprite): void {
    this.isCompleted = true;
    this.player.body.setVelocity(0, 0);
    this.player.body.setAllowGravity(false);
    this.player.playCheer();
    star.destroy();

    audioSystem.stopMusic();
    audioSystem.playStarFanfare();

    const elapsedSeconds = Math.max(
      1,
      Math.round((this.time.now - this.levelStartTimeMs) / 1000),
    );

    saveSystem.saveLevelCompletion({
      levelId: this.levelDef.id,
      worldId: this.levelDef.worldId,
      coins: this.coins,
      souvenirs: this.collectedSouvenirs,
      timeSeconds: elapsedSeconds,
      characterId: this.player.characterId,
    });

    EventBus.emit('dialogue:hide');

    this.cameras.main.fadeOut(650, 12, 10, 26);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop(SCENES.UI);
      this.scene.start(SCENES.VICTORY, {
        level: this.levelDef,
        coins: this.coins,
        totalCoins: this.totalCoinsInLevel,
        souvenirs: this.collectedSouvenirs,
        totalSouvenirs: this.totalSouvenirsInLevel,
        elapsedSeconds,
      });
    });
  }

  private triggerHitStop(durationMs: number): void {
    if (this.isPaused || this.isCompleted) return;
    const clampedMs = Phaser.Math.Clamp(durationMs, 30, 50);
    this.hitStopUntil = Math.max(this.hitStopUntil, this.time.now + clampedMs);
    if (!this.isHitStopped) {
      this.isHitStopped = true;
      this.physics.world.pause();
    }
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.physics.pause();
    } else {
      this.isHitStopped = false;
      this.physics.resume();
    }
    EventBus.emit('level:pause-state', { paused: this.isPaused });
  }

  private exitToWorldMap(): void {
    audioSystem.stopMusic();
    this.scene.stop(SCENES.UI);
    this.scene.start(SCENES.WORLD_MAP);
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(
        x,
        y,
        label,
        uiTextStyle({
          fontSize: '15px',
          color,
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5)
      .setDepth(28);
    this.tweens.add({
      targets: txt,
      y: y - 32,
      alpha: 0,
      duration: 620,
      onComplete: () => txt.destroy(),
    });
  }

  private emitHudState(): void {
    const stats = this.player.stats;
    EventBus.emit('hud:update', {
      characterId: this.player.characterId,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      hasShield: this.player.hasShield,
      coins: this.coins,
      souvenirsCollected: this.collectedSouvenirs.length,
      souvenirsTotal: this.totalSouvenirsInLevel,
      levelTitle: `${this.levelDef.code} · ${this.levelDef.name}`,
      abilityHint: stats.abilityName,
    });
  }

  private cleanup(): void {
    EventBus.emit('boss:update', {
      active: false,
      name: '',
      subtitle: '',
      hp: 0,
      maxHp: 0,
      phase: 1,
      shieldActive: false,
    });
    this.events.off('postupdate', this.syncMovingPlatformVisuals, this);
    this.atmosphere?.destroy();
    this.inputSystem.destroy();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}
