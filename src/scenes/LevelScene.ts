import Phaser from 'phaser';
import {
  RENDER_SCALE,
  SCENES,
  TILE_SIZE,
  uiTextStyle,
} from '@/core/Constants';
import { isDebugUnlockAll } from '@/core/DebugTools';
import { EventBus } from '@/core/EventBus';
import {
  ABILITY_LIST,
  BREAKER_SMASH_ENEMY_RADIUS,
  computeTacticalTimeScale,
  formatCharacterHudAbilityHint,
  getAbilitiesUnlockedForWorlds,
  TACTICAL_MAP_DURATION_MS,
  TACTICAL_MAP_RADIUS,
  TACTICAL_MAP_SLOW_FACTOR,
} from '@/data/abilities';
import { WORLD1_LEVEL1 } from '@/data/levels/world1_level1';
import { WORLD1_LEVEL2 } from '@/data/levels/world1_level2';
import { WORLD1_LEVEL3 } from '@/data/levels/world1_level3';
import { WORLD2_LEVEL1 } from '@/data/levels/world2_level1';
import { WORLD2_LEVEL2 } from '@/data/levels/world2_level2';
import { WORLD2_LEVEL3 } from '@/data/levels/world2_level3';
import { WORLD3_LEVEL1 } from '@/data/levels/world3_level1';
import { WORLD3_LEVEL2 } from '@/data/levels/world3_level2';
import { WORLD3_LEVEL3 } from '@/data/levels/world3_level3';
import type {
  AbilityId,
  ActivePowerUpKind,
  LevelDefinition,
} from '@/data/types';
import { getWorldById } from '@/data/worlds';
import { Boss } from '@/entities/Boss';
import { Enemy } from '@/entities/Enemy';
import { resolveEnemyTextureKey } from '@/entities/EnemyBehaviors';
import {
  type AbilityPulseEvent,
  type CameraFlashEvent,
  Player,
} from '@/entities/Player';
import { ProjectileManager } from '@/entities/Projectile';
import { AtmosphereSystem } from '@/systems/AtmosphereSystem';
import {
  audioSystem,
  type MusicTrackId,
  resolveWorldMusicTrack,
} from '@/systems/AudioSystem';
import { CollectiblesController } from '@/systems/CollectiblesController';
import {
  type ComboState,
  createComboState,
  registerComboHit,
  resetComboState,
} from '@/systems/ComboSystem';
import { ConstructionController } from '@/systems/ConstructionController';
import { EnvironmentController } from '@/systems/EnvironmentController';
import { InputSystem } from '@/systems/InputSystem';
import { InteractiveBlocksController } from '@/systems/InteractiveBlocksController';
import {
  HALF_TILE,
  HD_TILE_SCALE,
  type LevelControllerContext,
} from '@/systems/LevelControllerContext';
import {
  LevelGeometryBuilder,
  resolvePlatformTileFrame,
} from '@/systems/LevelGeometryBuilder';
import { buildParallaxBackdrop } from '@/systems/ParallaxBackdrop';
import {
  CAMERA_FLASH_HALF_HEIGHT,
  CAMERA_FLASH_RANGE_X,
  isPointInFlashZone,
} from '@/systems/PowerUps';
import {
  getMaxHpForMode,
  resolvePitFallOutcome,
} from '@/systems/RelaxMode';
import { saveSystem } from '@/systems/SaveSystem';
import { SecretsController } from '@/systems/SecretsController';
import { TacticalMapOverlay } from '@/systems/TacticalMapOverlay';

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

export const LEVELS_REGISTRY: Record<string, LevelDefinition> = {
  world1_level1: WORLD1_LEVEL1,
  world1_level2: WORLD1_LEVEL2,
  world1_level3: WORLD1_LEVEL3,
  world2_level1: WORLD2_LEVEL1,
  world2_level2: WORLD2_LEVEL2,
  world2_level3: WORLD2_LEVEL3,
  world3_level1: WORLD3_LEVEL1,
  world3_level2: WORLD3_LEVEL2,
  world3_level3: WORLD3_LEVEL3,
};

export function getWorldTilesetKey(worldId: number): string {
  if (worldId === 3) return 'world3_tiles';
  if (worldId === 2) return 'world2_tiles';
  return 'world1_tiles';
}

export class LevelScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private tilesetKey = 'world1_tiles';
  private enemyTextureKey = 'enemies';
  private worldMusicTrack: MusicTrackId = 'world1';
  private unlockedAbilities: AbilityId[] = ['explorer_pulse', 'strategic_connection'];
  private relaxMode = false;

  private player!: Player;
  private inputSystem!: InputSystem;
  private atmosphere!: AtmosphereSystem;
  private projectiles!: ProjectileManager;
  private environment!: EnvironmentController;
  private construction!: ConstructionController;
  private blocks!: InteractiveBlocksController;
  private collectibles!: CollectiblesController;
  private secrets!: SecretsController;
  private geometry!: LevelGeometryBuilder;
  private tacticalOverlay!: TacticalMapOverlay;

  private solidBodies!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayBodies!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatformRuntime[] = [];
  private riddenPlatform: MovingPlatformRuntime | null = null;

  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private bossVictoryMusicTimer: Phaser.Time.TimerEvent | null = null;

  private tacticalMapUntil = 0;
  private wasTacticalMapActive = false;
  private wasBlueprintHudActive = false;
  private abilityFlashUntil = 0;
  private abilityFlashDuration = 700;
  private abilityFlashLabel = '';
  private abilityFlashAccent = 0x48a89f;
  private wasAbilityFlashActive = false;
  private wasPowerUpHudActive = false;
  private wasStarSprintActive = false;

  private stompCombo: ComboState = createComboState();
  private flashCombo: ComboState = createComboState();
  private flashComboUntilMs = 0;
  private starCombo: ComboState = createComboState();
  private shellCombos = new WeakMap<Enemy, ComboState>();

  private respawnPoint = { x: 144, y: 676 };
  private coins = 0;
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
    const desiredTileset = getWorldTilesetKey(this.levelDef.worldId);
    this.tilesetKey = this.textures.exists(desiredTileset) ? desiredTileset : 'world1_tiles';
    const enemyTheme = this.levelDef.enemyTheme ?? getWorldById(this.levelDef.worldId)?.enemyTheme;
    const desiredEnemySheet = resolveEnemyTextureKey(this.levelDef.worldId, enemyTheme);
    this.enemyTextureKey = this.textures.exists(desiredEnemySheet) ? desiredEnemySheet : 'enemies';
    this.worldMusicTrack = resolveWorldMusicTrack(this.levelDef.worldId);
    this.unlockedAbilities = ['explorer_pulse', 'strategic_connection'];
    this.relaxMode = false;
    this.tacticalMapUntil = 0;
    this.wasTacticalMapActive = false;
    this.wasBlueprintHudActive = false;
    this.abilityFlashUntil = 0;
    this.wasAbilityFlashActive = false;
    this.wasPowerUpHudActive = false;
    this.wasStarSprintActive = false;
    this.enemies = [];
    this.boss = null;
    this.stompCombo = createComboState();
    this.flashCombo = createComboState();
    this.flashComboUntilMs = 0;
    this.starCombo = createComboState();
    this.shellCombos = new WeakMap<Enemy, ComboState>();
    this.bossVictoryMusicTimer = null;
    this.movingPlatforms = [];
    this.riddenPlatform = null;
    this.respawnPoint = { ...this.levelDef.spawn };
    this.coins = 0;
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
    this.projectiles = new ProjectileManager(this);

    const ctx: LevelControllerContext = {
      scene: this,
      atmosphere: this.atmosphere,
      levelDef: this.levelDef,
      tilesetKey: this.tilesetKey,
      getPlayer: () => this.player,
      addCoins: (amount) => {
        this.coins += amount;
      },
      spawnFloatingText: (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
      emitHudState: () => this.emitHudState(),
    };

    this.environment = new EnvironmentController(ctx);
    this.construction = new ConstructionController(ctx, this.solidBodies);
    this.blocks = new InteractiveBlocksController(ctx, (kind) =>
      this.handleActivePowerUpCollected(kind),
    );
    this.collectibles = new CollectiblesController(ctx);
    this.secrets = new SecretsController(ctx, this.solidBodies, () => ({
      x: this.player.sprite.x,
      y: this.player.sprite.y,
    }));
    this.geometry = new LevelGeometryBuilder(ctx, this.solidBodies, this.oneWayBodies, {
      onCheckpoint: (x, y) => {
        this.respawnPoint = { x, y };
      },
      onPlayerDown: (nowMs) => this.respawnAtCheckpoint(nowMs, true),
    });

    buildParallaxBackdrop(this, this.levelDef);
    this.atmosphere.startAmbientMotes(this.levelDef.worldId);
    this.tacticalOverlay = new TacticalMapOverlay(this, {
      levelDef: this.levelDef,
      projectiles: this.projectiles,
      environment: this.environment,
      construction: this.construction,
      blocks: this.blocks,
      secrets: this.secrets,
      getEnemies: () => this.enemies,
    });

    this.geometry.buildPlatforms();
    this.buildMovingPlatforms();
    this.environment.buildCrumblingPlatforms();
    this.construction.buildBreakableBlocks();
    this.secrets.buildAll();

    // Instantiate Player BEFORE any method registering overlaps against this.player.sprite
    const save = saveSystem.loadSave();
    this.relaxMode = save.relaxMode;
    const guaranteedAbilities = getAbilitiesUnlockedForWorlds([
      1,
      ...save.unlockedWorldIds,
      this.levelDef.worldId,
    ]);
    this.unlockedAbilities = isDebugUnlockAll()
      ? ABILITY_LIST.map((ab) => ab.id)
      : Array.from(new Set<AbilityId>([...save.unlockedAbilityIds, ...guaranteedAbilities]));
    this.player = new Player(
      this,
      this.levelDef.spawn.x,
      this.levelDef.spawn.y,
      save.lastPlayedCharacter,
      this.unlockedAbilities,
      { maxHp: getMaxHpForMode(this.relaxMode) },
    );

    this.blocks.build();
    this.environment.buildPlayerLinked();
    this.buildCheckpoints();
    this.geometry.buildHazards();
    this.collectibles.build();
    this.buildEnemies();
    this.buildBoss();
    this.buildProjectilesCollision();
    this.buildJourneyStar();
    this.setupCollisions();
    this.setupCamera();
    audioSystem.startMusic(this.worldMusicTrack);

    this.unsubscribers.push(
      EventBus.on('ui:ready', () => {
        this.emitHudState();
        this.emitPowerUpStatus(this.time.now, true);
      }),
      EventBus.on('level:pause-toggle', () => this.togglePause()),
      EventBus.on('level:exit-to-map', () => this.exitToWorldMap()),
      EventBus.on('relax:changed', ({ relaxMode }) => this.applyRelaxMode(relaxMode)),
    );

    // Launch parallel HUD & touch controls overlay
    if (this.scene.isActive(SCENES.UI)) {
      this.scene.stop(SCENES.UI);
    }
    this.scene.launch(SCENES.UI, {
      levelId: this.levelDef.id,
      levelTitle: `${this.levelDef.code} · ${this.levelDef.name}`,
    });
    EventBus.emit('scene:active', { scene: SCENES.LEVEL });
    EventBus.emit('level:pause-state', { paused: false });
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

    if (this.levelDef.id === 'world2_level1') {
      this.time.delayedCall(600, () => {
        if (!this.isCompleted) {
          EventBus.emit('ability:toast', {
            title: '✦ NUOVE ABILITÀ ATTIVE · MONDO 2',
            description:
              'Matteo: Doppio Salto (salta di nuovo a mezz’aria) · Gloria: Mappa Tattica ([E] rallenta e rivela trappole/segreti per 3s)',
            accentHex: 0xffd166,
          });
        }
      });
    } else if (this.levelDef.id === 'world3_level1') {
      this.time.delayedCall(600, () => {
        if (!this.isCompleted) {
          EventBus.emit('ability:toast', {
            title: '✦ NUOVE ABILITÀ ATTIVE · MONDO 3',
            description:
              'Matteo: Martello da Cantiere ([E] spacca muri fragili e sbalza nemici) · Gloria: Blocco Progetto ([E] piazza piattaforma blueprint 5.5s)',
            accentHex: 0xff9f43,
          });
        }
      });
    } else if (this.levelDef.id === 'world3_level2') {
      this.time.delayedCall(600, () => {
        if (!this.isCompleted) {
          EventBus.emit('ability:toast', {
            title: '✦ BLOCCO PROGETTO DI GLORIA',
            description:
              'Premi [E] / ABILITÀ con Gloria lontano dai terminali per piazzare un appoggio blueprint a mezz’aria (5.5s, max 1 attivo)!',
            accentHex: 0x48c6ff,
          });
        }
      });
    }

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

    if (this.isHitStopped) {
      if (time < this.hitStopUntil) {
        return;
      }
      this.isHitStopped = false;
      this.physics.world.resume();
    }

    this.updateMovingPlatforms();

    const dtSec = Math.min(delta, 50) / 1000;
    const { abilityTriggered, cameraFlash, swapped, doubleJumped } = this.player.update(
      time,
      dtSec,
      this.inputSystem,
    );

    if (doubleJumped) {
      this.atmosphere.emitWindDoubleJump(this.player.sprite.x, this.player.body.bottom);
      this.triggerAbilityFlash('DOPPIO SALTO', 700, 0x7bf1e8, time);
    }

    // Particelle leggere ai passi e all'atterraggio (senza modificare la fisica del player)
    const isGroundedNow = this.player.body.blocked.down || this.player.body.touching.down;
    if (isGroundedNow && this.stompCombo.count > 0) {
      this.stompCombo = resetComboState();
    }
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

    // Aderenza sulle pedane verticali in discesa (trascinamento X nativo con friction.x = 1)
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

    if (cameraFlash) {
      this.handleCameraFlash(cameraFlash, time);
    }

    if (abilityTriggered) {
      this.handleAbilityPulse(abilityTriggered);
    }

    // Fine musica Stella Sprint quando l'effetto termina
    const starActiveNow = this.player.isStarSprintActive(time);
    if (this.wasStarSprintActive && !starActiveNow) {
      this.wasStarSprintActive = false;
      this.starCombo = resetComboState();
      audioSystem.endStarMusic();
    }

    const tacticalActive = time < this.tacticalMapUntil;
    for (const enemy of this.enemies) {
      const dist = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        enemy.sprite.x,
        enemy.sprite.y,
      );
      const timeScale = computeTacticalTimeScale(time, this.tacticalMapUntil, dist);
      enemy.update(
        time,
        dtSec,
        this.player.sprite.x,
        this.player.sprite.y,
        (cfg) => this.projectiles.spawn(cfg, time),
        (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
        timeScale,
      );
    }

    if (this.boss) {
      const bossDist = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        this.boss.sprite.x,
        this.boss.sprite.y,
      );
      const bossTimeScale = computeTacticalTimeScale(time, this.tacticalMapUntil, bossDist);
      this.boss.update(time, dtSec, this.player.sprite.x, this.player.sprite.y, bossTimeScale);
    }

    const slowZone = tacticalActive
      ? {
          x: this.player.sprite.x,
          y: this.player.sprite.y,
          radius: TACTICAL_MAP_RADIUS,
          factor: TACTICAL_MAP_SLOW_FACTOR,
        }
      : null;
    this.projectiles.update(time, dtSec, slowZone);

    this.environment.update(time);
    this.construction.update(time);
    this.updateTacticalMapAndAbilityHud(time);
    this.emitPowerUpStatus(time, false);
    this.secrets.checkSignpostProximity(time);

    // Pit fall check
    if (this.player.sprite.y > this.levelDef.height + 72) {
      this.handlePitFall(time);
    }
  }

  private buildCheckpoints(): void {
    this.geometry.buildCheckpoints();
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
          .image(mp.x + c * TILE_SIZE + HALF_TILE, mp.y + HALF_TILE, this.tilesetKey, frame)
          .setScale(HD_TILE_SCALE)
          .setDepth(5);
        tiles.push(img);
      }

      const glowColor =
        this.levelDef.worldId === 3
          ? mp.tileIndex === 4
            ? 0xffb852
            : 0
          : this.levelDef.worldId === 2
            ? mp.tileIndex === 4 || mp.tileIndex === 3
              ? 0xffbe55
              : 0
            : mp.tileIndex === 4
              ? 0xff4cd8
              : mp.tileIndex === 3
                ? 0x49d4ff
                : 0;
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

  private buildEnemies(): void {
    const enemySprites = this.physics.add.group();
    for (const eData of this.levelDef.enemies) {
      const enemy = new Enemy(this, eData, this.enemyTextureKey);
      this.enemies.push(enemy);
      enemySprites.add(enemy.sprite);
    }

    this.physics.add.collider(enemySprites, this.solidBodies);
    this.physics.add.collider(enemySprites, this.oneWayBodies);
    this.physics.add.collider(enemySprites, this.blocks.bodies);
    this.physics.add.collider(enemySprites, this.environment.crumblingPlatformBodies);

    const handleShellDefeat = (shellEnemy: Enemy, victim: Enemy): void => {
      const shellHitOutcome = victim.defeatByShell(
        shellEnemy.sprite.x,
        this.time.now,
        (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
      );
      if (shellHitOutcome === 'deflected') {
        if (shellEnemy.reverseShellDirection(this.time.now)) {
          this.atmosphere.emitImpactBurst(victim.sprite.x, victim.sprite.y, 0x7bf1e8, 8);
          this.triggerHitStop(32);
        }
        return;
      }
      if (shellHitOutcome !== 'defeated') return;
      const prevCombo = this.shellCombos.get(shellEnemy) ?? createComboState();
      const combo = registerComboHit(prevCombo, {
        hp: this.player.hp,
        maxHp: this.player.maxHp,
      });
      this.shellCombos.set(shellEnemy, combo.nextState);

      this.coins += 3 + combo.extraCoins;
      if (combo.healAmount > 0) {
        this.player.heal(combo.healAmount);
      }

      audioSystem.playCombo(combo.pitchStep);
      const label = combo.label ?? 'GUSCIO +3!';
      this.spawnFloatingText(victim.sprite.x, victim.sprite.y - 26, label, '#ffd166');
      this.atmosphere.emitComboBurst(victim.sprite.x, victim.sprite.y, combo.step);
      this.triggerHitStop(48);
      this.cameras.main.shake(90, 0.005);
      this.emitHudState();
    };

    // Sliding turtle shell plows through other enemies for Mario-style combos
    this.physics.add.overlap(enemySprites, enemySprites, (objA, objB) => {
      const enemyA = (objA as Phaser.Physics.Arcade.Sprite).getData('enemyInstance') as
        | Enemy
        | undefined;
      const enemyB = (objB as Phaser.Physics.Arcade.Sprite).getData('enemyInstance') as
        | Enemy
        | undefined;
      if (!enemyA || !enemyB || enemyA === enemyB || !enemyA.alive || !enemyB.alive) return;

      if (enemyA.isSlidingShell() && !enemyB.isSlidingShell()) {
        handleShellDefeat(enemyA, enemyB);
      } else if (enemyB.isSlidingShell() && !enemyA.isSlidingShell()) {
        handleShellDefeat(enemyB, enemyA);
      }
    });

    this.physics.add.overlap(this.player.sprite, enemySprites, (_p, enemyObj) => {
      const enemy = (enemyObj as Phaser.Physics.Arcade.Sprite).getData('enemyInstance') as
        | Enemy
        | undefined;
      if (!enemy || !enemy.alive) return;

      const now = this.time.now;
      // Stella Sprint: abbatte qualsiasi nemico al contatto (inclusi spiky & shield_guard) con Combo!
      if (this.player.isStarSprintActive(now)) {
        if (enemy.defeatByPower()) {
          const combo = registerComboHit(this.starCombo, {
            hp: this.player.hp,
            maxHp: this.player.maxHp,
          });
          this.starCombo = combo.nextState;
          this.coins += 2 + combo.extraCoins;
          if (combo.healAmount > 0) {
            this.player.heal(combo.healAmount);
          }
          audioSystem.playCombo(combo.pitchStep);
          const label = combo.label ?? '★ SPRINT +2!';
          this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 28, label, '#ffd84a');
          this.atmosphere.emitComboBurst(enemy.sprite.x, enemy.sprite.y, combo.step);
          this.triggerHitStop(36);
          this.cameras.main.shake(65, 0.004);
          this.emitHudState();
        }
        return;
      }

      const result = enemy.handlePlayerCollision(
        this.player,
        now,
        (x, y, label, color) => this.spawnFloatingText(x, y, label, color),
      );
      if (result === 'stomped' || result === 'jammed') {
        const combo = registerComboHit(this.stompCombo, {
          hp: this.player.hp,
          maxHp: this.player.maxHp,
        });
        this.stompCombo = combo.nextState;

        const baseCoins = result === 'stomped' ? 2 : 0;
        this.coins += baseCoins + combo.extraCoins;
        if (combo.healAmount > 0) {
          this.player.heal(combo.healAmount);
        }

        if (combo.isCombo && combo.label) {
          audioSystem.playCombo(combo.pitchStep);
          this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 36, combo.label, '#ffd166');
          this.atmosphere.emitComboBurst(enemy.sprite.x, enemy.sprite.y - 10, combo.step);
        } else if (result === 'stomped') {
          this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 20, '+2', '#ffd166');
          this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y - 8, 0xffe066, 10);
        } else {
          this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y - 8, 0x49e2ff, 8);
        }
        this.triggerHitStop(result === 'stomped' ? 40 : 34);
        if (result === 'stomped') {
          this.cameras.main.shake(65, 0.003);
        }
        this.emitHudState();
      } else if (result === 'kicked') {
        this.shellCombos.set(enemy, createComboState());
        this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y, 0xff6b8a, 8);
        this.triggerHitStop(32);
        this.emitHudState();
      } else if (result === 'blocked') {
        this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y - 8, 0x49e2ff, 8);
        this.triggerHitStop(30);
      } else if (result === 'hurt') {
        this.stompCombo = resetComboState();
        this.emitHudState();
        if (this.player.hp <= 0) {
          this.respawnAtCheckpoint(now, true);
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
      onAwakened: () => {
        audioSystem.startMusic('boss');
      },
      onResetToDormant: () => {
        audioSystem.startMusic(this.worldMusicTrack);
      },
      onDefeated: () => {
        this.coins += 10;
        this.emitHudState();
        audioSystem.stopMusic();
        audioSystem.playBossVictoryFanfare();
        if (this.bossVictoryMusicTimer) {
          this.bossVictoryMusicTimer.remove(false);
        }
        this.bossVictoryMusicTimer = this.time.delayedCall(1250, () => {
          this.bossVictoryMusicTimer = null;
          if (!this.isCompleted) {
            audioSystem.startMusic(this.worldMusicTrack);
          }
        });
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
    this.physics.add.collider(this.projectiles.group, this.blocks.bodies, (projObj) => {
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
    this.physics.add.collider(this.player.sprite, this.environment.timedPlatformBodies);
    this.physics.add.collider(this.player.sprite, this.construction.blueprintBodies);
    this.environment.setupCrumblingCollider();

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
    cam.startFollow(this.player.sprite, true, 0.22, 0.18);
    cam.setDeadzone(56, 40);
  }

  private handleActivePowerUpCollected(kind: ActivePowerUpKind): void {
    const now = this.time.now;
    if (kind === 'camera_flash') {
      this.player.grantCameraFlash(now);
      this.flashCombo = createComboState();
      this.flashComboUntilMs = 0;
    } else if (kind === 'star_sprint') {
      this.player.grantStarSprint(now);
      this.wasStarSprintActive = true;
      this.starCombo = createComboState();
      audioSystem.startStarMusic();
    }
    this.emitPowerUpStatus(now, true);
    this.emitHudState();
  }

  private handleCameraFlash(ev: CameraFlashEvent, nowMs: number): void {
    this.atmosphere.emitCameraFlashBeam(
      ev.x,
      ev.y,
      ev.facing,
      CAMERA_FLASH_RANGE_X,
      CAMERA_FLASH_HALF_HEIGHT,
    );
    this.cameras.main.flash(110, 255, 250, 220, false);

    if (nowMs > this.flashComboUntilMs) {
      this.flashCombo = resetComboState();
    }

    // Cancella anche eventuali proiettili nel cono del flash
    const flashCenterX = (ev.zone.minX + ev.zone.maxX) / 2;
    const deflected = this.projectiles.deflectNear(
      flashCenterX,
      ev.y,
      CAMERA_FLASH_RANGE_X * 0.55,
    );
    if (deflected > 0) {
      this.coins += deflected;
    }

    // Abbatte ogni nemico nel lampo (inclusi spiky e shield_guard) con Combo!
    let hitCount = 0;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (!isPointInFlashZone(enemy.sprite.x, enemy.sprite.y, ev.zone)) continue;
      if (enemy.defeatByPower()) {
        hitCount++;
        const combo = registerComboHit(this.flashCombo, {
          hp: this.player.hp,
          maxHp: this.player.maxHp,
        });
        this.flashCombo = combo.nextState;
        this.flashComboUntilMs = nowMs + 2400;
        this.coins += 2 + combo.extraCoins;
        if (combo.healAmount > 0) {
          this.player.heal(combo.healAmount);
        }
        audioSystem.playCombo(combo.pitchStep);
        const label = combo.label ?? 'CLICK! +2';
        this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 28, label, '#fff3b0');
        this.atmosphere.emitComboBurst(enemy.sprite.x, enemy.sprite.y, combo.step);
      }
    }

    if (hitCount > 0) {
      this.triggerHitStop(38);
      this.cameras.main.shake(70, 0.004);
    } else {
      this.spawnFloatingText(
        ev.x + ev.facing * 42,
        ev.y - 28,
        ev.depleted ? 'ULTIMO SCATTO!' : `CLICK! (${ev.shotsRemaining})`,
        '#fff3b0',
      );
    }

    this.emitPowerUpStatus(nowMs, true);
    this.emitHudState();
  }

  private handleAbilityPulse(ev: AbilityPulseEvent): void {
    const now = this.time.now;
    this.atmosphere.emitAbilityBurst(
      ev.x,
      ev.y,
      ev.breakerSmashActivated
        ? 0xff9f43
        : ev.blueprintBlockUnlocked
          ? 0x48c6ff
          : ev.tacticalMapActivated
            ? 0xffd166
            : this.player.stats.accentHex,
    );

    if (ev.tacticalMapActivated) {
      this.tacticalMapUntil = now + TACTICAL_MAP_DURATION_MS;
      this.wasTacticalMapActive = true;
      this.player.triggerPersonalityPose('point', now);
      EventBus.emit('ability:status', {
        active: true,
        label: ev.blueprintBlockUnlocked ? 'MAPPA + BLOCCO' : 'MAPPA TATTICA',
        remainingMs: TACTICAL_MAP_DURATION_MS,
        totalMs: TACTICAL_MAP_DURATION_MS,
        accentHex: 0xffd166,
      });
    } else if (ev.characterId === 'matteo') {
      this.triggerAbilityFlash(
        ev.breakerSmashActivated ? 'MARTELLO DA CANTIERE' : 'IMPULSO ESPLORATORE',
        750,
        ev.breakerSmashActivated ? 0xff9f43 : 0x48a89f,
        now,
      );
    } else {
      this.triggerAbilityFlash('CONNESSIONE STRATEGICA', 750, 0xf57693, now);
    }

    // Boss shield interaction (Matteo & Gloria [E])
    this.boss?.handleAbilityPulse(ev.characterId, ev.x, ev.y, ev.radius, now);

    // Muri segreti (Matteo) & terminali/ponti (Gloria)
    const gloriaActivatedMechanism = this.secrets.handleAbilityPulse(ev);

    // Matteo rivela blocchi `?` nascosti + Martello da Cantiere (`breaker_smash`)
    if (ev.characterId === 'matteo') {
      this.blocks.revealHiddenBlocksInRange(ev.x, ev.y, ev.radius);

      const breakResult = this.construction.tryBreakBlocks(ev);
      if (breakResult.brokenCount > 0) {
        this.triggerHitStop(36);
        this.cameras.main.shake(75, 0.0045);
        this.emitHudState();
      }

      if (ev.breakerSmashActivated) {
        const swingCenterX = ev.x + ev.facing * 42;
        let smashedEnemies = 0;
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const dist = Phaser.Math.Distance.Between(
            swingCenterX,
            ev.y,
            enemy.sprite.x,
            enemy.sprite.y,
          );
          if (dist <= BREAKER_SMASH_ENEMY_RADIUS) {
            const smashRes = enemy.handleHammerSmash(ev.x, now);
            if (smashRes.hit) {
              smashedEnemies++;
              this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 30, smashRes.label, '#ffb84d');
              this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y, 0xff9f43, 9);
            }
          }
        }
        if (smashedEnemies > 0) {
          this.triggerHitStop(34);
          this.cameras.main.shake(65, 0.0035);
        }
      }
    }

    // Gloria devia proiettili, ferma/rallenta/disarma nemici, attiva P-Switch e piazza Blocco Progetto
    let gloriaActivatedSwitch = false;
    let gloriaPlacedBlueprint = false;
    if (ev.characterId === 'gloria') {
      const deflected = this.projectiles.deflectNear(ev.x, ev.y, ev.radius * 0.72);
      if (deflected > 0) {
        this.coins += deflected;
        this.spawnFloatingText(ev.x, ev.y - 46, `DEVIATO +${deflected}!`, '#f57693');
        this.emitHudState();
      }
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const dist = Phaser.Math.Distance.Between(ev.x, ev.y, enemy.sprite.x, enemy.sprite.y);
        if (dist <= ev.radius) {
          const pulseResult = enemy.handleGloriaPulse(now);
          if (pulseResult) {
            this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 28, pulseResult.label, '#f57693');
            this.atmosphere.emitImpactBurst(enemy.sprite.x, enemy.sprite.y, 0xf57693, 7);
          }
        }
      }
      gloriaActivatedSwitch =
        this.environment.activateSwitchesInRange(ev.x, ev.y, ev.radius, now) > 0;

      // Blocco Progetto (`blueprint_block`): lontano da un terminale piazza una piattaforma temporanea (5.5s)
      if (
        ev.blueprintBlockUnlocked &&
        !gloriaActivatedMechanism &&
        !this.secrets.isNearTerminal(ev.x, ev.y, 96)
      ) {
        this.construction.placeBlueprint({
          playerX: ev.x,
          playerBottomY: ev.bottomY,
          facing: ev.facing,
          isGrounded: ev.isGrounded,
          nowMs: now,
        });
        gloriaPlacedBlueprint = true;
      }
    }

    if (
      ev.characterId === 'gloria' &&
      (gloriaActivatedMechanism || gloriaActivatedSwitch || gloriaPlacedBlueprint)
    ) {
      this.player.triggerPersonalityPose('point', now);
    }
  }

  private applyRelaxMode(relaxMode: boolean): void {
    this.relaxMode = relaxMode;
    this.player.setMaxHp(getMaxHpForMode(relaxMode));
    this.emitHudState();
  }

  private handlePitFall(nowMs: number): void {
    const outcome = resolvePitFallOutcome(this.player.hp, this.relaxMode);
    if (outcome.tookDamage) {
      audioSystem.playHurt();
      this.player.hp = outcome.nextHp;
    } else {
      audioSystem.playSwap();
      this.spawnFloatingText(
        this.respawnPoint.x,
        this.respawnPoint.y - 36,
        'RESPAWN RELAX ♥',
        '#7bf1e8',
      );
    }
    this.respawnAtCheckpoint(nowMs, outcome.resetHp);
  }

  private respawnAtCheckpoint(nowMs: number, resetHp: boolean): void {
    this.stompCombo = resetComboState();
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
      souvenirs: this.collectibles.collectedSouvenirs,
      timeSeconds: elapsedSeconds,
      characterId: this.player.characterId,
    });

    EventBus.emit('dialogue:hide');
    EventBus.emit('scene:active', { scene: SCENES.VICTORY });

    this.cameras.main.fadeOut(650, 12, 10, 26);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop(SCENES.UI);
      this.scene.start(SCENES.VICTORY, {
        level: this.levelDef,
        coins: this.coins,
        totalCoins: this.collectibles.totalCoinsInLevel,
        souvenirs: this.collectibles.collectedSouvenirs,
        totalSouvenirs: this.collectibles.totalSouvenirsInLevel,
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

  private triggerAbilityFlash(
    label: string,
    durationMs: number,
    accentHex: number,
    nowMs: number,
  ): void {
    this.abilityFlashLabel = label;
    this.abilityFlashDuration = durationMs;
    this.abilityFlashAccent = accentHex;
    this.abilityFlashUntil = nowMs + durationMs;
    this.wasAbilityFlashActive = true;
    if (nowMs >= this.tacticalMapUntil) {
      EventBus.emit('ability:status', {
        active: true,
        label,
        remainingMs: durationMs,
        totalMs: durationMs,
        accentHex,
      });
    }
  }

  private emitPowerUpStatus(nowMs: number, force = false): void {
    const status = this.player.getPowerUpHudStatus(nowMs);
    const anyActive = status.cameraFlash.active || status.starSprint.active;
    if (anyActive || this.wasPowerUpHudActive || force) {
      const flashEnded = this.wasPowerUpHudActive && !status.cameraFlash.active;
      this.wasPowerUpHudActive = anyActive;
      EventBus.emit('powerup:status', status);
      if (flashEnded) {
        this.emitHudState();
      }
    }
  }

  private updateTacticalMapAndAbilityHud(nowMs: number): void {
    const tacticalActive = nowMs < this.tacticalMapUntil;
    const bpStatus = this.construction.getBlueprintStatus(nowMs);

    if (tacticalActive) {
      this.tacticalOverlay.render(nowMs, this.player.sprite);
      EventBus.emit('ability:status', {
        active: true,
        label: bpStatus.active ? 'MAPPA + BLOCCO' : 'MAPPA TATTICA',
        remainingMs: Math.max(0, this.tacticalMapUntil - nowMs),
        totalMs: TACTICAL_MAP_DURATION_MS,
        accentHex: 0xffd166,
      });
      this.wasTacticalMapActive = true;
      return;
    }

    if (this.wasTacticalMapActive) {
      this.wasTacticalMapActive = false;
      this.tacticalOverlay.clear();
      if (!bpStatus.active) {
        EventBus.emit('ability:status', {
          active: false,
          label: '',
          remainingMs: 0,
          totalMs: TACTICAL_MAP_DURATION_MS,
          accentHex: 0xffd166,
        });
      }
    }

    if (bpStatus.active) {
      this.wasBlueprintHudActive = true;
      EventBus.emit('ability:status', {
        active: true,
        label: 'BLOCCO PROGETTO',
        remainingMs: bpStatus.remainingMs,
        totalMs: bpStatus.totalMs,
        accentHex: bpStatus.warningActive ? 0xffd166 : 0x48c6ff,
      });
      return;
    } else if (this.wasBlueprintHudActive) {
      this.wasBlueprintHudActive = false;
      EventBus.emit('ability:status', {
        active: false,
        label: '',
        remainingMs: 0,
        totalMs: 1,
        accentHex: 0x48c6ff,
      });
    }

    if (nowMs < this.abilityFlashUntil) {
      EventBus.emit('ability:status', {
        active: true,
        label: this.abilityFlashLabel,
        remainingMs: Math.max(0, this.abilityFlashUntil - nowMs),
        totalMs: this.abilityFlashDuration,
        accentHex: this.abilityFlashAccent,
      });
    } else if (this.wasAbilityFlashActive) {
      this.wasAbilityFlashActive = false;
      EventBus.emit('ability:status', {
        active: false,
        label: '',
        remainingMs: 0,
        totalMs: 1,
        accentHex: this.abilityFlashAccent,
      });
    }
  }

  private emitHudState(): void {
    const now = this.time.now;
    const abilityHint = this.player.isCameraFlashActive(now)
      ? '[E] SCATTA FLASH!'
      : formatCharacterHudAbilityHint(this.player.characterId, this.unlockedAbilities);
    EventBus.emit('hud:update', {
      characterId: this.player.characterId,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      hasShield: this.player.hasShield,
      coins: this.coins,
      souvenirsCollected: this.collectibles.collectedSouvenirs.length,
      souvenirsTotal: this.collectibles.totalSouvenirsInLevel,
      levelTitle: `${this.levelDef.code} · ${this.levelDef.name}`,
      abilityHint,
      unlockedAbilities: this.unlockedAbilities,
      relaxMode: this.relaxMode,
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
    EventBus.emit('ability:status', {
      active: false,
      label: '',
      remainingMs: 0,
      totalMs: 1,
      accentHex: 0xffd166,
    });
    EventBus.emit('powerup:status', {
      cameraFlash: { active: false, remainingMs: 0, totalMs: 1, shotsRemaining: 0, maxShots: 5 },
      starSprint: { active: false, remainingMs: 0, totalMs: 1 },
    });
    this.environment?.emitInactiveTimerStatus();
    audioSystem.endStarMusic();
    if (this.bossVictoryMusicTimer) {
      this.bossVictoryMusicTimer.remove(false);
      this.bossVictoryMusicTimer = null;
    }
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    this.construction?.destroy();
    this.tacticalOverlay?.destroy();
    this.events.off('postupdate', this.syncMovingPlatformVisuals, this);
    this.atmosphere?.destroy();
    this.inputSystem.destroy();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}
