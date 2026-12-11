import { describe, expect, it } from 'vitest';
import indexHtmlSource from '../../index.html?raw';
import manifestRaw from '../../public/manifest.webmanifest?raw';
import {
  computeGravityMultiplier,
  computeParallaxChunks,
  computeParallaxOffset,
  GAME_HEIGHT,
  GAME_WIDTH,
  isWithinCoyoteTime,
  isWithinJumpBuffer,
  PHYSICS,
  SCENES,
  TILE_SIZE,
} from '@/core/Constants';
import { isDebugUnlockAll, resolveDebugLevelId, setDebugUnlockAll } from '@/core/DebugTools';
import {
  BLUEPRINT_BLOCK_DURATION_MS,
  BLUEPRINT_BLOCK_WARNING_MS,
  canPerformDoubleJump,
  computeBlueprintBlockPlacement,
  computeTacticalTimeScale,
  createBlueprintBlockState,
  formatCharacterHudAbilityHint,
  getAbilitiesUnlockedForWorlds,
  getNewlyUnlockedAbilitiesForWorld,
  isBreakableBlockInSmashRange,
  placeBlueprintBlock,
  stepBlueprintBlock,
  TACTICAL_MAP_DURATION_MS,
  TACTICAL_MAP_RADIUS,
  TACTICAL_MAP_SLOW_FACTOR,
} from '@/data/abilities';
import { CHARACTERS, getOtherCharacter } from '@/data/characters';
import { WORLD1_LEVEL1 } from '@/data/levels/world1_level1';
import { WORLD1_LEVEL2 } from '@/data/levels/world1_level2';
import { WORLD1_LEVEL3 } from '@/data/levels/world1_level3';
import { WORLD2_LEVEL1 } from '@/data/levels/world2_level1';
import { WORLD2_LEVEL2 } from '@/data/levels/world2_level2';
import { WORLD2_LEVEL3 } from '@/data/levels/world2_level3';
import { WORLD3_LEVEL1 } from '@/data/levels/world3_level1';
import { WORLD3_LEVEL2 } from '@/data/levels/world3_level2';
import { WORLD3_LEVEL3 } from '@/data/levels/world3_level3';
import {
  buildAlbumProgress,
  extractSouvenirCatalog,
  getSouvenirById,
  getSouvenirsForWorld,
  REGISTERED_LEVELS,
  SOUVENIR_CATALOG,
} from '@/data/souvenirs';
import type { LevelDefinition } from '@/data/types';
import { WORLDS, getNextLevelInWorld, getWorldById } from '@/data/worlds';
import {
  applyBossAbilityHit,
  applyBossStompHit,
  awakenBossFsm,
  BOSS_VARIANTS,
  computeBossPhase,
  createBossFsm,
  getBossVariantConfig,
  stepBossFsm,
} from '@/entities/BossFsm';
import {
  CHARGER_STUN_MS,
  CHARGER_TELEGRAPH_MS,
  classifyShieldAttackSide,
  computeHopperStompBounce,
  computeSpikySpeedMultiplier,
  computeThrowArcVelocity,
  createChargerFsm,
  createEnemyBehavior,
  createHopperFsm,
  HOPPER_PAUSE_MS,
  HOPPER_SUPER_BOUNCE_VELOCITY,
  nextShellStateOnPlayerHit,
  resolveChargerPlayerHit,
  resolveEnemyTextureKey,
  resolveShieldGuardPlayerHit,
  resolveShieldGuardShellHit,
  resolveSpikyPlayerHit,
  SPIKY_GLORIA_SLOW_FACTOR,
  stepChargerFsm,
  stepHopperFsm,
} from '@/entities/EnemyBehaviors';
import bootSceneSource from '@/scenes/BootScene.ts?raw';
import levelSceneSource from '@/scenes/LevelScene.ts?raw';
import memoryAlbumSceneSource from '@/scenes/MemoryAlbumScene.ts?raw';
import titleSceneSource from '@/scenes/TitleScene.ts?raw';
import uiSceneSource from '@/scenes/UIScene.ts?raw';
import victorySceneSource from '@/scenes/VictoryCutsceneScene.ts?raw';
import worldMapSceneSource from '@/scenes/WorldMapScene.ts?raw';
import mainTsSource from '@/main.ts?raw';
import mobileGamepadSource from '@/systems/MobileGamepad.ts?raw';
import parallaxBackdropSource from '@/systems/ParallaxBackdrop.ts?raw';
import {
  computeComboPitchHz,
  MUSIC_TRACKS,
  resolveWorldMusicTrack,
  RetroAudioSystem,
} from '@/systems/AudioSystem';
import {
  createComboState,
  registerComboHit,
  resetComboState,
} from '@/systems/ComboSystem';
import {
  activateTimedSwitch,
  createCrumblingPlatformState,
  createTimedSwitchState,
  DEFAULT_CRUMBLE_RESPAWN_MS,
  DEFAULT_CRUMBLE_SHAKE_MS,
  DEFAULT_TIMED_SWITCH_DURATION_MS,
  stepCrumblingPlatform,
  stepTimedSwitch,
  TIMED_SWITCH_WARNING_MS,
  triggerCrumble,
} from '@/systems/EnvironmentalMechanics';
import {
  computeLevelMedals,
  computeLevelMedalsFromRecord,
  countLevelTotals,
} from '@/systems/LevelMedals';
import {
  armIronicPose,
  createPersonalityPoseState,
  PERSONALITY_POSE_DEFS,
  selectPersonalityAnimation,
  triggerPersonalityPose,
} from '@/systems/PersonalityPoses';
import {
  CAMERA_FLASH_DURATION_MS,
  CAMERA_FLASH_MAX_SHOTS,
  computeCameraFlashZone,
  computePowerUpHudStatus,
  computeStarAuraColor,
  computeStarSprintSpeed,
  consumeCameraFlashShot,
  createCameraFlashState,
  createStarSprintState,
  grantCameraFlash,
  grantStarSprint,
  isCameraFlashActive,
  isPointInFlashZone,
  isStarSprintActive,
  STAR_SPRINT_DURATION_MS,
  STAR_SPRINT_SPEED_MULTIPLIER,
} from '@/systems/PowerUps';
import {
  adaptHpToMaxHp,
  getMaxHpForMode,
  RELAX_MAX_HP,
  resolvePitFallOutcome,
  STANDARD_MAX_HP,
} from '@/systems/RelaxMode';
import {
  computeDpadDirection,
  computeGamepadVisibility,
  DEFAULT_DPAD_DEADZONE,
  resolveAbilityButtonPresentation,
  resolveSwapButtonPresentation,
  toggleGamepadOverride,
} from '@/systems/MobileGamepad';
import {
  CURRENT_SAVE_VERSION,
  MemoryStorage,
  SAVE_STORAGE_KEY,
  SaveSystem,
} from '@/systems/SaveSystem';
import {
  computeViewportLayout,
  shouldShowIosInstallBanner,
} from '@/systems/ViewportLayout';

describe('HD 16-Bit Resolution & Tile Grid', () => {
  it('uses 960x540 HD canvas with 32x32 tile size', () => {
    expect(GAME_WIDTH).toBe(960);
    expect(GAME_HEIGHT).toBe(540);
    expect(TILE_SIZE).toBe(32);
  });

  it('instantiates Player before buildCheckpoints in LevelScene.create to prevent start freeze', () => {
    const playerInitIdx = levelSceneSource.indexOf('this.player = new Player(');
    const checkpointsIdx = levelSceneSource.indexOf('this.buildCheckpoints()');
    expect(playerInitIdx).toBeGreaterThan(-1);
    expect(checkpointsIdx).toBeGreaterThan(-1);
    expect(playerInitIdx).toBeLessThan(checkpointsIdx);
  });
});

describe('SaveSystem', () => {
  it('starts with default save state and unlocks only level 1-1', () => {
    const sys = new SaveSystem(new MemoryStorage());
    const save = sys.loadSave();

    expect(save.unlockedWorldIds).toEqual([1]);
    expect(save.lastPlayedCharacter).toBe('matteo');
    expect(sys.isLevelUnlocked('world1_level1')).toBe(true);
    expect(sys.isLevelUnlocked('world1_level2')).toBe(false);
    expect(sys.isLevelUnlocked('world1_level3')).toBe(false);
    expect(sys.getFurthestUnlockedLevelId(1)).toBe('world1_level1');
    expect(sys.getTotalStars()).toBe(0);
    expect(sys.getTotalCoins()).toBe(0);
    expect(sys.getCollectedSouvenirs()).toEqual([]);
  });

  it('progresses sequentially 1-1 -> 1-2 -> 1-3 and unlocks World 2 only after 1-3', () => {
    const storage = new MemoryStorage();
    const sys = new SaveSystem(storage);

    // Complete 1-1 -> unlocks 1-2 (not 1-3, not World 2 yet)
    sys.saveLevelCompletion({
      levelId: 'world1_level1',
      worldId: 1,
      coins: 18,
      souvenirs: ['souvenir_streaming', 'souvenir_message'],
      timeSeconds: 145,
      characterId: 'gloria',
    });

    expect(sys.getTotalStars()).toBe(1);
    expect(sys.getTotalCoins()).toBe(18);
    expect(sys.getCollectedSouvenirs()).toEqual(['souvenir_streaming', 'souvenir_message']);
    expect(sys.isLevelUnlocked('world1_level2')).toBe(true);
    expect(sys.isLevelUnlocked('world1_level3')).toBe(false);
    expect(sys.getFurthestUnlockedLevelId(1)).toBe('world1_level2');
    expect(sys.loadSave().unlockedWorldIds).toEqual([1]);
    expect(sys.loadSave().lastPlayedCharacter).toBe('gloria');

    // Replay 1-1 with fewer coins and slower time, discovering a new souvenir
    sys.saveLevelCompletion({
      levelId: 'world1_level1',
      worldId: 1,
      coins: 9,
      souvenirs: ['souvenir_message', 'souvenir_calendar'],
      timeSeconds: 210,
      characterId: 'matteo',
    });

    const updated = sys.loadSave();
    expect(updated.levels['world1_level1'].bestCoins).toBe(18);
    expect(updated.levels['world1_level1'].bestTimeSeconds).toBe(145);
    expect(sys.getCollectedSouvenirs()).toEqual([
      'souvenir_streaming',
      'souvenir_message',
      'souvenir_calendar',
    ]);

    // Complete 1-2 -> unlocks 1-3 (World 2 still locked)
    sys.saveLevelCompletion({
      levelId: 'world1_level2',
      worldId: 1,
      coins: 15,
      souvenirs: ['souvenir_watchlist'],
      timeSeconds: 160,
      characterId: 'matteo',
    });
    expect(sys.isLevelUnlocked('world1_level3')).toBe(true);
    expect(sys.getFurthestUnlockedLevelId(1)).toBe('world1_level3');
    expect(sys.loadSave().unlockedWorldIds).toEqual([1]);

    // Complete 1-3 -> unlocks World 2!
    sys.saveLevelCompletion({
      levelId: 'world1_level3',
      worldId: 1,
      coins: 22,
      souvenirs: ['souvenir_first_hug'],
      timeSeconds: 190,
      characterId: 'gloria',
    });
    expect(sys.getTotalStars()).toBe(3);
    expect(sys.loadSave().unlockedWorldIds).toContain(2);

    sys.resetSave();
    expect(sys.getTotalStars()).toBe(0);
    expect(sys.getTotalCoins()).toBe(0);
    expect(sys.isLevelUnlocked('world1_level2')).toBe(false);
  });
});

describe('World & Level Data Integrity', () => {
  it('defines all 8 thematic worlds in chronological order within 960x540 bounds', () => {
    expect(WORLDS).toHaveLength(8);
    expect(WORLDS.map((w) => w.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(getWorldById(1)?.name).toBe('The Beginning');
    expect(getWorldById(6)?.name).toBe('Japan Quest');
    expect(getWorldById(8)?.name).toBe('Scotland & Beyond');

    for (const w of WORLDS) {
      expect(w.mapPos.x).toBeGreaterThan(0);
      expect(w.mapPos.x).toBeLessThan(GAME_WIDTH);
      expect(w.mapPos.y).toBeGreaterThan(56);
      expect(w.mapPos.y).toBeLessThan(GAME_HEIGHT - 140);
      expect(w.levels.length).toBeGreaterThan(0);
    }
  });

  it('defines complete playable 32x32-aligned structure for Level 1-1: Lockdown & Messages', () => {
    const lvl = WORLD1_LEVEL1;
    expect(lvl.id).toBe('world1_level1');
    expect(lvl.width).toBe(6400);
    expect(lvl.height).toBe(864);
    expect(lvl.platforms.length).toBeGreaterThanOrEqual(15);
    for (const p of lvl.platforms) {
      expect(p.width % TILE_SIZE).toBe(0);
      expect(p.height % TILE_SIZE).toBe(0);
    }

    expect(lvl.movingPlatforms.length).toBe(3);
    expect(lvl.enemies.length).toBeGreaterThanOrEqual(4);
    expect(lvl.secretZones).toHaveLength(1);
    expect(lvl.mechanisms).toHaveLength(1);
    expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(2);
    expect(lvl.introDialogue.length).toBeGreaterThan(0);
    expect(lvl.outroDialogue.length).toBeGreaterThan(0);

    const souvenirs = lvl.collectibles.filter((c) => c.kind === 'souvenir');
    expect(souvenirs).toHaveLength(3);

    expect(lvl.spawn.x).toBeGreaterThan(0);
    expect(lvl.spawn.x).toBeLessThan(lvl.width);
    expect(lvl.journeyStar.x).toBeGreaterThan(lvl.spawn.x);
    expect(lvl.journeyStar.x).toBeLessThan(lvl.width);
    expect(lvl.journeyStar.y).toBeGreaterThan(0);
    expect(lvl.journeyStar.y).toBeLessThan(lvl.height);
  });

  it('defines Matteo and Gloria with distinct abilities and swaps cleanly', () => {
    expect(CHARACTERS.matteo.title).toBe('The Explorer');
    expect(CHARACTERS.gloria.title).toBe('The Strategist');
    expect(getOtherCharacter('matteo')).toBe('gloria');
    expect(getOtherCharacter('gloria')).toBe('matteo');
  });
});

describe('Platformer Physics Helpers', () => {
  it('evaluates coyote time accurately', () => {
    expect(isWithinCoyoteTime(true, 999)).toBe(true);
    expect(isWithinCoyoteTime(false, PHYSICS.COYOTE_TIME_MS)).toBe(true);
    expect(isWithinCoyoteTime(false, PHYSICS.COYOTE_TIME_MS + 1)).toBe(false);
  });

  it('evaluates jump buffer window accurately', () => {
    expect(isWithinJumpBuffer(0)).toBe(true);
    expect(isWithinJumpBuffer(PHYSICS.JUMP_BUFFER_MS)).toBe(true);
    expect(isWithinJumpBuffer(PHYSICS.JUMP_BUFFER_MS + 5)).toBe(false);
    expect(isWithinJumpBuffer(-1)).toBe(false);
  });

  it('computes variable gravity multipliers for apex, rising, cut, and falling', () => {
    expect(computeGravityMultiplier(0, true)).toBe(PHYSICS.APEX_GRAVITY_MULTIPLIER);
    expect(computeGravityMultiplier(-50, false)).toBe(PHYSICS.APEX_GRAVITY_MULTIPLIER);
    expect(computeGravityMultiplier(-440, true)).toBe(1.0);
    expect(computeGravityMultiplier(-440, false)).toBeGreaterThan(1.0);
    expect(computeGravityMultiplier(360, true)).toBe(PHYSICS.FALL_GRAVITY_MULTIPLIER);
  });
});

describe('GP-1 Modular Enemies & Level 1-1 Mario Dynamics', () => {
  it('transitions shell turtle states cleanly on stomp, kick, and side hit', () => {
    expect(nextShellStateOnPlayerHit('walking', true)).toEqual({
      nextState: 'shell_idle',
      outcome: 'stomped',
    });
    expect(nextShellStateOnPlayerHit('walking', false)).toEqual({
      nextState: 'walking',
      outcome: 'hurt',
    });
    expect(nextShellStateOnPlayerHit('shell_idle', false)).toEqual({
      nextState: 'shell_sliding',
      outcome: 'kicked',
    });
    expect(nextShellStateOnPlayerHit('shell_sliding', true)).toEqual({
      nextState: 'shell_idle',
      outcome: 'stomped',
    });
    expect(nextShellStateOnPlayerHit('shell_sliding', false)).toEqual({
      nextState: 'shell_sliding',
      outcome: 'hurt',
    });
  });

  it('computes dodgeable upward arc trajectories toward the player', () => {
    const leftArc = computeThrowArcVelocity(500, 600, 260, 600);
    expect(leftArc.vx).toBeLessThan(0);
    expect(leftArc.vy).toBeLessThan(-300);

    const rightArc = computeThrowArcVelocity(200, 600, 440, 560);
    expect(rightArc.vx).toBeGreaterThan(0);
    expect(rightArc.vy).toBeLessThan(-300);
  });

  it('includes all 4 HD enemy archetypes and interactive ? blocks in Level 1-1', () => {
    const kinds = new Set(WORLD1_LEVEL1.enemies.map((e) => e.kind));
    expect(kinds.has('shell_turtle')).toBe(true);
    expect(kinds.has('thrower')).toBe(true);
    expect(kinds.has('turret')).toBe(true);
    expect(kinds.has('lag_drone')).toBe(true);

    const blocks = WORLD1_LEVEL1.interactiveBlocks ?? [];
    expect(blocks.length).toBeGreaterThanOrEqual(8);
    expect(blocks.some((b) => b.reward === 'shield')).toBe(true);
    expect(blocks.some((b) => b.reward === 'heart')).toBe(true);
    expect(blocks.some((b) => b.hidden === true)).toBe(true);
    for (const b of blocks) {
      expect(b.x % 16).toBe(0);
      expect(b.y % 16).toBe(0);
    }
  });
});

describe('ART-1b HD-2D Environment, Parallax & Atmosphere', () => {
  it('computes exact parallax offsets for RENDER_SCALE = 2 across scroll factors', () => {
    expect(computeParallaxOffset(0, 2)).toEqual({ x: 480, y: 270 });
    expect(computeParallaxOffset(0.5, 2)).toEqual({ x: 240, y: 135 });
    expect(computeParallaxOffset(1, 2)).toEqual({ x: 0, y: 0 });
  });

  it('loads 64x64 HD tileset and collectibles with LINEAR filtering in BootScene', () => {
    expect(bootSceneSource).toContain("'assets/worlds/world1_tiles.png'");
    expect(bootSceneSource).toContain("'assets/objects/collectibles.png'");
    expect(bootSceneSource).not.toContain('frameWidth: 32');
    expect(bootSceneSource).not.toMatch(/PIXEL_ART_KEYS\s*=\s*\[\s*'collectibles'/);
  });

  it('integrates HD-2D parallax, atmosphere particles/lights, and 30-50ms hit-stop in LevelScene', () => {
    expect(levelSceneSource).toContain('buildParallaxBackdrop(this, this.levelDef)');
    expect(levelSceneSource).toContain('new AtmosphereSystem(this)');
    expect(levelSceneSource).toContain('this.triggerHitStop(');
    expect(levelSceneSource).toContain('Phaser.Math.Clamp(durationMs, 30, 50)');
  });
});

function assertWorld1LevelIntegrity(lvl: LevelDefinition): void {
  expect(lvl.worldId).toBe(1);
  expect(lvl.platforms.length).toBeGreaterThanOrEqual(15);
  for (const p of lvl.platforms) {
    expect(p.x % TILE_SIZE).toBe(0);
    expect(p.y % TILE_SIZE).toBe(0);
    expect(p.width % TILE_SIZE).toBe(0);
    expect(p.height % TILE_SIZE).toBe(0);
  }

  for (const b of lvl.interactiveBlocks ?? []) {
    expect(b.x % 16).toBe(0);
    expect(b.y % 16).toBe(0);
  }

  expect(lvl.movingPlatforms.length).toBeGreaterThanOrEqual(3);
  expect(lvl.enemies.length).toBeGreaterThanOrEqual(8);
  expect(lvl.secretZones.length).toBeGreaterThanOrEqual(1);
  expect(lvl.mechanisms.length).toBeGreaterThanOrEqual(1);
  expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(2);
  expect(lvl.introDialogue.length).toBeGreaterThan(0);
  expect(lvl.outroDialogue.length).toBeGreaterThan(0);

  const souvenirs = lvl.collectibles.filter((c) => c.kind === 'souvenir');
  expect(souvenirs).toHaveLength(3);

  expect(lvl.spawn.x).toBeGreaterThan(0);
  expect(lvl.spawn.x).toBeLessThan(lvl.width);
  expect(lvl.journeyStar.x).toBeGreaterThan(lvl.spawn.x);
  expect(lvl.journeyStar.x).toBeLessThan(lvl.width);
  expect(lvl.journeyStar.y).toBeGreaterThan(0);
  expect(lvl.journeyStar.y).toBeLessThan(lvl.height);
}

describe('Task 4.1 — World 1 Completion (Levels 1-2, 1-3 & Boss FSM)', () => {
  it('marks all 3 levels of World 1 as implemented and registers them in LevelScene', () => {
    const world1 = getWorldById(1);
    expect(world1?.levels.map((l) => l.id)).toEqual([
      'world1_level1',
      'world1_level2',
      'world1_level3',
    ]);
    for (const lvl of world1?.levels ?? []) {
      expect(lvl.implemented).toBe(true);
    }

    expect(getNextLevelInWorld('world1_level1')?.id).toBe('world1_level2');
    expect(getNextLevelInWorld('world1_level2')?.id).toBe('world1_level3');
    expect(getNextLevelInWorld('world1_level3')).toBeUndefined();

    expect(levelSceneSource).toContain('world1_level1: WORLD1_LEVEL1');
    expect(levelSceneSource).toContain('world1_level2: WORLD1_LEVEL2');
    expect(levelSceneSource).toContain('world1_level3: WORLD1_LEVEL3');
  });

  it('validates 32x32 structure, enemies, souvenirs, and mechanisms for 1-2 and 1-3', () => {
    expect(WORLD1_LEVEL2.id).toBe('world1_level2');
    expect(WORLD1_LEVEL2.name).toBe('Streaming Nights');
    assertWorld1LevelIntegrity(WORLD1_LEVEL2);

    expect(WORLD1_LEVEL3.id).toBe('world1_level3');
    expect(WORLD1_LEVEL3.name).toBe('First Steps Outside');
    assertWorld1LevelIntegrity(WORLD1_LEVEL3);

    // 1-3 includes the World 1 Boss Arena & Barrier sealing the Journey Star
    const boss = WORLD1_LEVEL3.boss;
    expect(boss).toBeDefined();
    expect(boss?.kind).toBe('lockdown_buffer');
    expect(boss?.maxHp).toBe(6);
    expect(boss!.triggerX).toBeGreaterThan(WORLD1_LEVEL3.checkpoints[1].x);
    expect(boss!.barrierX).toBeGreaterThan(boss!.x);
    expect(boss!.barrierX).toBeLessThan(WORLD1_LEVEL3.journeyStar.x);
  });

  it('drives the Boss FSM through intro, patrol, charge, vulnerable, phase shields, and defeat', () => {
    expect(computeBossPhase(6, 6)).toBe(1);
    expect(computeBossPhase(4, 6)).toBe(2);
    expect(computeBossPhase(2, 6)).toBe(3);

    let fsm = createBossFsm(6);
    expect(fsm.state).toBe('dormant');

    // Awaken -> intro -> patrol_cast
    fsm = awakenBossFsm(fsm, 1000);
    expect(fsm.state).toBe('intro');
    let step = stepBossFsm(fsm, 2500);
    fsm = step.fsm;
    expect(fsm.state).toBe('patrol_cast');
    expect(step.action).toBe('resume_patrol');

    // Patrol -> fire_volley -> telegraph_charge -> charging -> vulnerable
    step = stepBossFsm(fsm, 3500);
    fsm = step.fsm;
    expect(step.action).toBe('fire_volley');

    step = stepBossFsm(fsm, 6200);
    fsm = step.fsm;
    expect(fsm.state).toBe('telegraph_charge');

    step = stepBossFsm(fsm, 7100);
    fsm = step.fsm;
    expect(fsm.state).toBe('charging');
    expect(step.action).toBe('start_charge');

    // Side hit during charge hurts player
    const chargeCollision = applyBossStompHit(fsm, 7300, false);
    expect(chargeCollision.outcome).toBe('hurt_player');

    step = stepBossFsm(fsm, 8200);
    fsm = step.fsm;
    expect(fsm.state).toBe('vulnerable');
    expect(step.action).toBe('enter_vulnerable');

    // Stomp 1 (6 -> 5) & Stomp 2 (5 -> 4 -> triggers Phase 2 glitch_wall shield)
    let hit = applyBossStompHit(fsm, 8400, true);
    expect(hit.outcome).toBe('damaged');
    fsm = hit.fsm;
    expect(fsm.hp).toBe(5);
    expect(fsm.state).toBe('hurt');

    step = stepBossFsm(fsm, 9000);
    fsm = step.fsm;
    expect(fsm.state).toBe('patrol_cast');
    expect(fsm.phase).toBe(1);

    hit = applyBossStompHit(fsm, 9200, true);
    fsm = hit.fsm;
    expect(fsm.hp).toBe(4);
    step = stepBossFsm(fsm, 9800);
    fsm = step.fsm;
    expect(fsm.state).toBe('shielded');
    expect(fsm.phase).toBe(2);
    expect(fsm.shieldKind).toBe('glitch_wall');

    // Stomping a shielded boss bounces safely without damage
    const shieldedStomp = applyBossStompHit(fsm, 9900, true);
    expect(shieldedStomp.outcome).toBe('bounced_off_shield');

    // Matteo [E] shatters glitch_wall in 1 pulse -> vulnerable
    const matteoBreak = applyBossAbilityHit(fsm, 'matteo', 10000);
    expect(matteoBreak.hit).toBe(true);
    expect(matteoBreak.idealMatch).toBe(true);
    expect(matteoBreak.shieldBroken).toBe(true);
    fsm = matteoBreak.fsm;
    expect(fsm.state).toBe('vulnerable');

    // Stomp 3 (4 -> 3) & Stomp 4 (3 -> 2 -> triggers Phase 3 signal_lock shield)
    fsm = applyBossStompHit(fsm, 10200, true).fsm;
    fsm = stepBossFsm(fsm, 10900).fsm;
    expect(fsm.state).toBe('patrol_cast');

    fsm = applyBossStompHit(fsm, 11100, true).fsm;
    expect(fsm.hp).toBe(2);
    step = stepBossFsm(fsm, 11800);
    fsm = step.fsm;
    expect(fsm.state).toBe('shielded');
    expect(fsm.phase).toBe(3);
    expect(fsm.shieldKind).toBe('signal_lock');

    // Matteo chips signal_lock (50%), then Gloria finishes it cleanly
    const matteoChip = applyBossAbilityHit(fsm, 'matteo', 12000);
    expect(matteoChip.hit).toBe(true);
    expect(matteoChip.idealMatch).toBe(false);
    expect(matteoChip.shieldBroken).toBe(false);
    fsm = matteoChip.fsm;
    expect(fsm.shieldHitsRemaining).toBe(1);

    const gloriaBreak = applyBossAbilityHit(fsm, 'gloria', 12200);
    expect(gloriaBreak.hit).toBe(true);
    expect(gloriaBreak.idealMatch).toBe(true);
    expect(gloriaBreak.shieldBroken).toBe(true);
    fsm = gloriaBreak.fsm;
    expect(fsm.state).toBe('vulnerable');

    // Stomp 5 (2 -> 1) -> hurt -> patrol -> Stomp 6 (1 -> 0 -> defeated!)
    fsm = applyBossStompHit(fsm, 12400, true).fsm;
    fsm = stepBossFsm(fsm, 13100).fsm;
    const finalHit = applyBossStompHit(fsm, 13300, true);
    expect(finalHit.outcome).toBe('defeated');
    expect(finalHit.fsm.hp).toBe(0);
    expect(finalHit.fsm.state).toBe('defeated');
  });

  it('prevents softlock via automatic shield overload fallback', () => {
    let fsm = createBossFsm(6);
    fsm = awakenBossFsm(fsm, 0);
    fsm = stepBossFsm(fsm, 2000).fsm;
    fsm = applyBossStompHit(fsm, 2200, true).fsm;
    fsm = stepBossFsm(fsm, 2800).fsm;
    fsm = applyBossStompHit(fsm, 3000, true).fsm;
    fsm = stepBossFsm(fsm, 3600).fsm;
    expect(fsm.state).toBe('shielded');

    const overloadStep = stepBossFsm(fsm, 20000);
    expect(overloadStep.action).toBe('shield_overload');
    expect(overloadStep.fsm.state).toBe('vulnerable');
    expect(overloadStep.fsm.shieldKind).toBeNull();
  });
});

function assertWorldLevelIntegrity(lvl: LevelDefinition, expectedWorldId: number): void {
  expect(lvl.worldId).toBe(expectedWorldId);
  expect(lvl.platforms.length).toBeGreaterThanOrEqual(15);
  for (const p of lvl.platforms) {
    expect(p.x % TILE_SIZE).toBe(0);
    expect(p.y % TILE_SIZE).toBe(0);
    expect(p.width % TILE_SIZE).toBe(0);
    expect(p.height % TILE_SIZE).toBe(0);
  }

  for (const b of lvl.interactiveBlocks ?? []) {
    expect(b.x % 16).toBe(0);
    expect(b.y % 16).toBe(0);
  }

  expect(lvl.movingPlatforms.length).toBeGreaterThanOrEqual(3);
  expect(lvl.enemies.length).toBeGreaterThanOrEqual(8);
  expect(lvl.secretZones.length).toBeGreaterThanOrEqual(1);
  expect(lvl.mechanisms.length).toBeGreaterThanOrEqual(1);
  expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(2);
  expect(lvl.introDialogue.length).toBeGreaterThan(0);
  expect(lvl.outroDialogue.length).toBeGreaterThan(0);

  const souvenirs = lvl.collectibles.filter((c) => c.kind === 'souvenir');
  expect(souvenirs).toHaveLength(3);
  for (const s of souvenirs) {
    expect(s.description).toContain('[TODO_PERSONALIZE]');
  }

  expect(lvl.spawn.x).toBeGreaterThan(0);
  expect(lvl.spawn.x).toBeLessThan(lvl.width);
  expect(lvl.journeyStar.x).toBeGreaterThan(lvl.spawn.x);
  expect(lvl.journeyStar.x).toBeLessThan(lvl.width);
  expect(lvl.journeyStar.y).toBeGreaterThan(0);
  expect(lvl.journeyStar.y).toBeLessThan(lvl.height);
}

describe('GP-2 — Unlockable Abilities & SaveSystem Migration', () => {
  it('migrates legacy v1 saves safely without losing progress and unlocks world-appropriate abilities', () => {
    const storage = new MemoryStorage();
    // Legacy v1 save (no unlockedAbilityIds field) with World 1 only
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        lastPlayedCharacter: 'gloria',
        unlockedWorldIds: [1],
        levels: {
          world1_level1: {
            completed: true,
            stars: 1,
            bestCoins: 20,
            souvenirs: ['souvenir_streaming'],
            bestTimeSeconds: 120,
          },
        },
      }),
    );

    const sys = new SaveSystem(storage);
    const migrated = sys.loadSave();
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.lastPlayedCharacter).toBe('gloria');
    expect(migrated.levels['world1_level1']?.bestCoins).toBe(20);
    expect(migrated.unlockedAbilityIds).toEqual(['explorer_pulse', 'strategic_connection']);
    expect(sys.hasAbility('double_jump')).toBe(false);
    expect(sys.hasAbility('tactical_map')).toBe(false);

    // Legacy v1 save that already unlocked World 2 auto-grants World 2 abilities
    const storageW2 = new MemoryStorage();
    storageW2.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        lastPlayedCharacter: 'matteo',
        unlockedWorldIds: [1, 2],
        levels: {
          world1_level3: {
            completed: true,
            stars: 1,
            bestCoins: 24,
            souvenirs: ['souvenir_first_hug'],
            bestTimeSeconds: 185,
          },
        },
      }),
    );

    const sysW2 = new SaveSystem(storageW2);
    const migratedW2 = sysW2.loadSave();
    expect(migratedW2.version).toBe(CURRENT_SAVE_VERSION);
    expect(migratedW2.unlockedAbilityIds).toContain('double_jump');
    expect(migratedW2.unlockedAbilityIds).toContain('tactical_map');
    expect(sysW2.isLevelUnlocked('world2_level1')).toBe(true);
    expect(sysW2.isLevelUnlocked('world2_level2')).toBe(false);
  });

  it('unlocks Double Jump and Tactical Map when completing 1-3 and progresses 2-1 -> 2-2', () => {
    const sys = new SaveSystem(new MemoryStorage());
    expect(getAbilitiesUnlockedForWorlds([1])).toEqual([
      'explorer_pulse',
      'strategic_connection',
    ]);
    expect(formatCharacterHudAbilityHint('matteo', sys.getUnlockedAbilities())).toBe('[E] Esplora');
    expect(formatCharacterHudAbilityHint('gloria', sys.getUnlockedAbilities())).toBe(
      '[E] Strategia',
    );

    // Completing 1-3 unlocks World 2 + Double Jump + Tactical Map
    sys.saveLevelCompletion({
      levelId: 'world1_level3',
      worldId: 1,
      coins: 21,
      souvenirs: ['souvenir_first_hug'],
      timeSeconds: 175,
    });
    expect(sys.hasAbility('double_jump')).toBe(true);
    expect(sys.hasAbility('tactical_map')).toBe(true);
    expect(formatCharacterHudAbilityHint('matteo', sys.getUnlockedAbilities())).toContain(
      'Doppio Salto',
    );
    expect(formatCharacterHudAbilityHint('gloria', sys.getUnlockedAbilities())).toContain('Mappa');
    expect(sys.isLevelUnlocked('world2_level1')).toBe(true);
    expect(sys.isLevelUnlocked('world2_level2')).toBe(false);
    expect(sys.getFurthestUnlockedLevelId(2)).toBe('world2_level1');

    // Completing 2-1 unlocks 2-2
    sys.saveLevelCompletion({
      levelId: 'world2_level1',
      worldId: 2,
      coins: 19,
      souvenirs: ['souvenir_tuscany_road'],
      timeSeconds: 155,
    });
    expect(sys.isLevelUnlocked('world2_level2')).toBe(true);
    expect(sys.getFurthestUnlockedLevelId(2)).toBe('world2_level2');
    expect(sys.getGlobalFurthestUnlockedLevelId()).toBe('world2_level2');
    expect(sys.loadSave().unlockedWorldIds).toEqual([1, 2]);

    // Completing 2-2 does NOT unlock World 3 yet (reserving 2-3 + Boss for next task)
    sys.saveLevelCompletion({
      levelId: 'world2_level2',
      worldId: 2,
      coins: 23,
      souvenirs: ['souvenir_borgo_alley'],
      timeSeconds: 180,
    });
    expect(sys.loadSave().unlockedWorldIds).toEqual([1, 2]);
  });

  it('enforces Matteo Double Jump rules while respecting Coyote Time and Jump Buffer', () => {
    // Valid mid-air double jump for Matteo when unlocked, outside coyote window, with buffered jump
    expect(
      canPerformDoubleJump({
        characterId: 'matteo',
        hasDoubleJump: true,
        isGrounded: false,
        canCoyoteJump: false,
        airJumpsRemaining: 1,
        hasBufferedJump: true,
      }),
    ).toBe(true);

    // Must NOT consume double jump if still within Coyote Time or grounded
    expect(
      canPerformDoubleJump({
        characterId: 'matteo',
        hasDoubleJump: true,
        isGrounded: false,
        canCoyoteJump: true,
        airJumpsRemaining: 1,
        hasBufferedJump: true,
      }),
    ).toBe(false);

    // Must NOT trigger without buffered jump press, without unlock, for Gloria, or when air jump spent
    expect(
      canPerformDoubleJump({
        characterId: 'matteo',
        hasDoubleJump: true,
        isGrounded: false,
        canCoyoteJump: false,
        airJumpsRemaining: 1,
        hasBufferedJump: false,
      }),
    ).toBe(false);
    expect(
      canPerformDoubleJump({
        characterId: 'matteo',
        hasDoubleJump: false,
        isGrounded: false,
        canCoyoteJump: false,
        airJumpsRemaining: 1,
        hasBufferedJump: true,
      }),
    ).toBe(false);
    expect(
      canPerformDoubleJump({
        characterId: 'gloria',
        hasDoubleJump: true,
        isGrounded: false,
        canCoyoteJump: false,
        airJumpsRemaining: 1,
        hasBufferedJump: true,
      }),
    ).toBe(false);
    expect(
      canPerformDoubleJump({
        characterId: 'matteo',
        hasDoubleJump: true,
        isGrounded: false,
        canCoyoteJump: false,
        airJumpsRemaining: 0,
        hasBufferedJump: true,
      }),
    ).toBe(false);
  });

  it('computes Gloria Tactical Map 3-second slowdown accurately within radius', () => {
    const startMs = 5000;
    const untilMs = startMs + TACTICAL_MAP_DURATION_MS;
    expect(TACTICAL_MAP_DURATION_MS).toBe(3000);

    // Active & within radius -> slowed
    expect(computeTacticalTimeScale(startMs + 1000, untilMs, 220)).toBe(TACTICAL_MAP_SLOW_FACTOR);
    expect(computeTacticalTimeScale(startMs + 2999, untilMs, TACTICAL_MAP_RADIUS)).toBe(
      TACTICAL_MAP_SLOW_FACTOR,
    );

    // Outside radius -> normal speed
    expect(computeTacticalTimeScale(startMs + 1000, untilMs, TACTICAL_MAP_RADIUS + 10)).toBe(1.0);

    // Expired -> normal speed
    expect(computeTacticalTimeScale(untilMs, untilMs, 100)).toBe(1.0);
  });
});

describe('Task 4.2a — World 2 (Tuscany) Multi-Tileset & Levels 2-1, 2-2 Integrity', () => {
  it('loads world2_tiles in BootScene and registers 2-1 and 2-2 with multi-tileset support in LevelScene', () => {
    expect(bootSceneSource).toContain("'assets/worlds/world2_tiles.png'");
    expect(levelSceneSource).toContain('world2_level1: WORLD2_LEVEL1');
    expect(levelSceneSource).toContain('world2_level2: WORLD2_LEVEL2');
    expect(levelSceneSource).toContain('this.tilesetKey');

    const world2 = getWorldById(2);
    expect(world2?.name).toBe('The First Escape');
    expect(world2?.levels.map((l) => l.id)).toEqual([
      'world2_level1',
      'world2_level2',
      'world2_level3',
    ]);
    expect(world2?.levels[0].implemented).toBe(true);
    expect(world2?.levels[1].implemented).toBe(true);
    expect(world2?.levels[2].implemented).toBe(true);
    expect(getNextLevelInWorld('world2_level1')?.id).toBe('world2_level2');
    expect(getNextLevelInWorld('world2_level2')?.id).toBe('world2_level3');
    expect(getNextLevelInWorld('world2_level3')).toBeUndefined();
  });

  it('validates 32x32 structure, souvenirs with [TODO_PERSONALIZE], enemies, and secrets for 2-1 and 2-2', () => {
    expect(WORLD2_LEVEL1.id).toBe('world2_level1');
    expect(WORLD2_LEVEL1.name).toBe('Tuscan Hills');
    assertWorldLevelIntegrity(WORLD2_LEVEL1, 2);

    expect(WORLD2_LEVEL2.id).toBe('world2_level2');
    expect(WORLD2_LEVEL2.name).toBe('Sunset Borgo');
    assertWorldLevelIntegrity(WORLD2_LEVEL2, 2);

    // 2-2 highlights Gloria's Tactical Map with turrets, throwers, traps, and multiple hidden blocks & secret zones
    expect(WORLD2_LEVEL2.enemies.some((e) => e.kind === 'turret')).toBe(true);
    expect(WORLD2_LEVEL2.enemies.some((e) => e.kind === 'thrower')).toBe(true);
    expect(WORLD2_LEVEL2.hazards.length).toBeGreaterThanOrEqual(4);
    expect((WORLD2_LEVEL2.interactiveBlocks ?? []).filter((b) => b.hidden).length).toBeGreaterThanOrEqual(
      3,
    );
    expect(WORLD2_LEVEL2.secretZones.length).toBeGreaterThanOrEqual(2);
  });

  it('resolves dev-only debug level jumps and unlockAll toggle without affecting production', () => {
    expect(resolveDebugLevelId(WORLDS, '?level=2-1', true)).toBe('world2_level1');
    expect(resolveDebugLevelId(WORLDS, '?level=world2_level2', true)).toBe('world2_level2');
    expect(resolveDebugLevelId(WORLDS, '?level=world2_level3', true)).toBe('world2_level3');
    expect(resolveDebugLevelId(WORLDS, '?level=world3_level1', true)).toBe('world3_level1');
    expect(resolveDebugLevelId(WORLDS, '?level=world3_level3', true)).toBe('world3_level3');
    expect(resolveDebugLevelId(WORLDS, '?level=world4_level1', true)).toBeNull();
    expect(resolveDebugLevelId(WORLDS, '?level=2-1', false)).toBeNull();

    setDebugUnlockAll(false);
    expect(isDebugUnlockAll('?unlockAll=1')).toBe(true);
    expect(isDebugUnlockAll('')).toBe(false);
    setDebugUnlockAll(true);
    expect(isDebugUnlockAll('')).toBe(true);
    setDebugUnlockAll(false);
  });
});

describe('Task 4.2b — World 2 Completion (Level 2-3, Tuscan Boss Variant & World 3 Unlock)', () => {
  it('validates 32x32 integrity, abilities showcase, souvenirs, and boss arena for Level 2-3', () => {
    expect(WORLD2_LEVEL3.id).toBe('world2_level3');
    expect(WORLD2_LEVEL3.code).toBe('2-3');
    expect(WORLD2_LEVEL3.name).toBe('Cypress Ridge & Boss');
    expect(levelSceneSource).toContain('world2_level3: WORLD2_LEVEL3');
    assertWorldLevelIntegrity(WORLD2_LEVEL3, 2);

    // Must feature all 4 enemy archetypes & Scudo Luce + hidden blocks
    const enemyKinds = new Set(WORLD2_LEVEL3.enemies.map((e) => e.kind));
    expect(enemyKinds.has('shell_turtle')).toBe(true);
    expect(enemyKinds.has('thrower')).toBe(true);
    expect(enemyKinds.has('turret')).toBe(true);
    expect(enemyKinds.has('lag_drone')).toBe(true);

    const blocks = WORLD2_LEVEL3.interactiveBlocks ?? [];
    expect(blocks.some((b) => b.reward === 'shield')).toBe(true);
    expect(blocks.some((b) => b.hidden === true)).toBe(true);
    expect(WORLD2_LEVEL3.secretZones.length).toBeGreaterThanOrEqual(2);

    // Boss arena & barrier sealing 3rd Souvenir + Journey Star
    const boss = WORLD2_LEVEL3.boss;
    expect(boss).toBeDefined();
    expect(boss?.kind).toBe('tuscan_sentinel');
    expect(boss?.maxHp).toBe(6);
    expect(boss!.triggerX).toBeGreaterThan(WORLD2_LEVEL3.checkpoints[1].x);
    expect(boss!.barrierX).toBeGreaterThan(boss!.x);
    expect(boss!.barrierX).toBeLessThan(WORLD2_LEVEL3.journeyStar.x);

    const souvenirs = WORLD2_LEVEL3.collectibles.filter((c) => c.kind === 'souvenir');
    expect(souvenirs[2].x).toBeGreaterThan(boss!.barrierX);
    expect(souvenirs[2].x).toBeLessThan(WORLD2_LEVEL3.journeyStar.x);

    // Boss intro & defeat dialogue keep [TODO_PERSONALIZE] placeholders
    expect(boss!.introDialogue.some((l) => l.text.includes('[TODO_PERSONALIZE'))).toBe(true);
    expect(boss!.defeatDialogue.some((l) => l.text.includes('[TODO_PERSONALIZE'))).toBe(true);
  });

  it('provides distinct thematic Boss variant configs for World 1 and World 2', () => {
    const w1 = getBossVariantConfig('lockdown_buffer');
    const w2 = getBossVariantConfig('tuscan_sentinel');

    expect(w1.kind).toBe('lockdown_buffer');
    expect(w2.kind).toBe('tuscan_sentinel');
    expect(w2.palette.auraColor).not.toBe(w1.palette.auraColor);
    expect(w2.palette.barrierFill).not.toBe(w1.palette.barrierFill);
    expect(w2.palette.defeatBanner).not.toBe(w1.palette.defeatBanner);
    expect(w2.shields.matteoLabel).not.toBe(w1.shields.matteoLabel);
    expect(w2.shields.gloriaLabel).not.toBe(w1.shields.gloriaLabel);

    // Tuscan Sentinel fires faster bolts & lofted high arcs tailored for Double Jump & Tactical Map
    expect(w2.attack.highArcVolley).toBe(true);
    expect(w2.attack.arcVy).toBeLessThan(w1.attack.arcVy);
    expect(w2.attack.linearVx).toBeGreaterThan(w1.attack.linearVx);
    expect(w2.attack.chargeSpeeds[2]).toBeGreaterThan(w1.attack.chargeSpeeds[2]);
  });

  it('progresses World 2 sequentially 2-1 -> 2-2 -> 2-3 and unlocks World 3 after 2-3', () => {
    const sys = new SaveSystem(new MemoryStorage());

    // Unlock World 2 by finishing 1-3
    sys.saveLevelCompletion({
      levelId: 'world1_level3',
      worldId: 1,
      coins: 20,
      souvenirs: ['souvenir_first_hug'],
      timeSeconds: 180,
    });
    expect(sys.isLevelUnlocked('world2_level1')).toBe(true);
    expect(sys.isLevelUnlocked('world2_level2')).toBe(false);
    expect(sys.isLevelUnlocked('world2_level3')).toBe(false);
    expect(sys.loadSave().unlockedWorldIds).toEqual([1, 2]);

    // Complete 2-1 -> unlocks 2-2 only
    sys.saveLevelCompletion({
      levelId: 'world2_level1',
      worldId: 2,
      coins: 18,
      souvenirs: ['souvenir_tuscany_road'],
      timeSeconds: 150,
    });
    expect(sys.isLevelUnlocked('world2_level2')).toBe(true);
    expect(sys.isLevelUnlocked('world2_level3')).toBe(false);
    expect(sys.getFurthestUnlockedLevelId(2)).toBe('world2_level2');
    expect(sys.loadSave().unlockedWorldIds).toEqual([1, 2]);

    // Complete 2-2 -> unlocks 2-3 (World 3 still locked!)
    sys.saveLevelCompletion({
      levelId: 'world2_level2',
      worldId: 2,
      coins: 22,
      souvenirs: ['souvenir_borgo_alley'],
      timeSeconds: 170,
    });
    expect(sys.isLevelUnlocked('world2_level3')).toBe(true);
    expect(sys.getFurthestUnlockedLevelId(2)).toBe('world2_level3');
    expect(sys.getGlobalFurthestUnlockedLevelId()).toBe('world2_level3');
    expect(sys.loadSave().unlockedWorldIds).toEqual([1, 2]);

    // Complete 2-3 -> unlocks World 3 ("Building Our World")!
    sys.saveLevelCompletion({
      levelId: 'world2_level3',
      worldId: 2,
      coins: 26,
      souvenirs: ['souvenir_cypress_ridge', 'souvenir_tuscan_tower', 'souvenir_tuscan_farewell'],
      timeSeconds: 205,
    });
    expect(sys.loadSave().unlockedWorldIds).toEqual([1, 2, 3]);
    expect(sys.isLevelUnlocked('world3_level1')).toBe(true);
  });
});

describe('GP-3a — Environmental Mechanics, Stomp/Shell Combo & Per-World Audio', () => {
  it('escalates Stomp & Shell combos through x2, x3, x4 (+1 HP if hurt, extra coins at max HP) and resets cleanly', () => {
    let combo = createComboState();

    // Hit 1: normal hit
    let res = registerComboHit(combo, { hp: 2, maxHp: 3 });
    combo = res.nextState;
    expect(res.step).toBe(1);
    expect(res.isCombo).toBe(false);
    expect(res.label).toBeNull();
    expect(res.extraCoins).toBe(0);
    expect(res.healAmount).toBe(0);

    // Hit 2: x2 -> +2 extra coins
    res = registerComboHit(combo, { hp: 2, maxHp: 3 });
    combo = res.nextState;
    expect(res.step).toBe(2);
    expect(res.isCombo).toBe(true);
    expect(res.label).toContain('x2');
    expect(res.extraCoins).toBe(2);
    expect(res.healAmount).toBe(0);

    // Hit 3: x3 -> +4 extra coins
    res = registerComboHit(combo, { hp: 2, maxHp: 3 });
    combo = res.nextState;
    expect(res.step).toBe(3);
    expect(res.isCombo).toBe(true);
    expect(res.label).toContain('x3');
    expect(res.extraCoins).toBe(4);
    expect(res.healAmount).toBe(0);

    // Hit 4 when below maxHp -> grants +1 HP bonus!
    res = registerComboHit(combo, { hp: 2, maxHp: 3 });
    combo = res.nextState;
    expect(res.step).toBe(4);
    expect(res.isCombo).toBe(true);
    expect(res.label).toContain('x4');
    expect(res.label).toContain('+1 ♥');
    expect(res.healAmount).toBe(1);
    expect(res.extraCoins).toBe(0);

    // Hit 5 when already at maxHp -> grants extra coins instead of wasted heal
    res = registerComboHit(combo, { hp: 3, maxHp: 3 });
    expect(res.step).toBe(5);
    expect(res.healAmount).toBe(0);
    expect(res.extraCoins).toBeGreaterThanOrEqual(6);
    expect(res.pitchStep).toBe(5);

    // Ground reset clears combo count
    expect(resetComboState().count).toBe(0);
  });

  it('transitions crumbling platforms through solid -> shaking (~550ms) -> collapsed -> respawned (~3.2s)', () => {
    expect(DEFAULT_CRUMBLE_SHAKE_MS).toBe(550);
    expect(DEFAULT_CRUMBLE_RESPAWN_MS).toBe(3200);

    let state = createCrumblingPlatformState();
    expect(state.phase).toBe('solid');

    // Trigger on top contact at t = 1000ms
    const trig = triggerCrumble(state, 1000);
    expect(trig.started).toBe(true);
    state = trig.state;
    expect(state.phase).toBe('shaking');
    expect(state.phaseUntilMs).toBe(1550);

    // Re-trigger while already shaking is ignored
    expect(triggerCrumble(state, 1200).started).toBe(false);

    // Still shaking at t = 1549ms
    let step = stepCrumblingPlatform(state, 1549);
    expect(step.event).toBe('none');
    expect(step.state.phase).toBe('shaking');

    // Collapses at t = 1550ms
    step = stepCrumblingPlatform(state, 1550);
    state = step.state;
    expect(step.event).toBe('collapsed');
    expect(state.phase).toBe('collapsed');
    expect(state.phaseUntilMs).toBe(1550 + 3200);

    // Still collapsed at t = 4749ms
    step = stepCrumblingPlatform(state, 4749);
    expect(step.event).toBe('none');
    expect(step.state.phase).toBe('collapsed');

    // Respawns cleanly at t = 4750ms
    step = stepCrumblingPlatform(state, 4750);
    state = step.state;
    expect(step.event).toBe('respawned');
    expect(state.phase).toBe('solid');
  });

  it('drives timedSwitches countdown, emits warning audio ticks in the final 2s, and expires cleanly', () => {
    expect(DEFAULT_TIMED_SWITCH_DURATION_MS).toBe(6000);
    expect(TIMED_SWITCH_WARNING_MS).toBe(2000);

    let state = createTimedSwitchState(6000);
    expect(state.active).toBe(false);

    const act = activateTimedSwitch(state, 1000);
    expect(act.activated).toBe(true);
    state = act.state;
    expect(state.active).toBe(true);
    expect(state.expiresAtMs).toBe(7000);

    // Cannot re-trigger while active
    expect(activateTimedSwitch(state, 2000).activated).toBe(false);

    // Mid-countdown (3.5s left): active, no warning ticks yet
    let step = stepTimedSwitch(state, 3500);
    state = step.state;
    expect(step.remainingMs).toBe(3500);
    expect(step.warningActive).toBe(false);
    expect(step.shouldPlayTick).toBe(false);
    expect(step.expired).toBe(false);

    // Entering final 2 seconds (t = 5000..6999): emits multiple discrete audio ticks
    let tickCount = 0;
    for (let t = 5000; t < 7000; t += 100) {
      step = stepTimedSwitch(state, t);
      state = step.state;
      expect(step.warningActive).toBe(true);
      if (step.shouldPlayTick) tickCount++;
    }
    expect(tickCount).toBeGreaterThanOrEqual(4);

    // Expires at t = 7000ms and can be re-activated afterward
    step = stepTimedSwitch(state, 7000);
    state = step.state;
    expect(step.expired).toBe(true);
    expect(state.active).toBe(false);
    expect(activateTimedSwitch(state, 7200).activated).toBe(true);
  });

  it('defines distinct chiptune tracks for world1, world2, and boss plus rising combo pitch and SFX', () => {
    expect(resolveWorldMusicTrack(1)).toBe('world1');
    expect(resolveWorldMusicTrack(2)).toBe('world2');

    const w1 = MUSIC_TRACKS.world1;
    const w2 = MUSIC_TRACKS.world2;
    const boss = MUSIC_TRACKS.boss;
    expect(w1.melody).not.toEqual(w2.melody);
    expect(w1.melody).not.toEqual(boss.melody);
    expect(w2.melody).not.toEqual(boss.melody);
    expect(boss.stepMs).toBeLessThan(w2.stepMs);
    expect(w2.stepMs).toBeLessThan(w1.stepMs);

    // Combo pitch rises strictly across steps 1 -> 6
    const pitches = [1, 2, 3, 4, 5, 6].map((s) => computeComboPitchHz(s));
    for (let i = 1; i < pitches.length; i++) {
      expect(pitches[i]).toBeGreaterThan(pitches[i - 1]);
    }

    // AudioSystem track lifecycle & SFX methods execute safely in headless environment
    const audio = new RetroAudioSystem();
    expect(audio.getCurrentTrack()).toBeNull();
    audio.startMusic('world1');
    expect(audio.getCurrentTrack()).toBe('world1');
    audio.startMusic('boss');
    expect(audio.getCurrentTrack()).toBe('boss');
    audio.startMusic('world2');
    expect(audio.getCurrentTrack()).toBe('world2');

    // Mute stops active timer; unmute resumes desired track
    audio.toggleMute();
    expect(audio.getCurrentTrack()).toBeNull();
    audio.toggleMute();
    expect(audio.getCurrentTrack()).toBe('world2');

    expect(() => {
      audio.playSpring();
      audio.playCrumble();
      audio.playCombo(2);
      audio.playCombo(4);
      audio.playTimerTick(false);
      audio.playTimerTick(true);
      audio.playBossVictoryFanfare();
    }).not.toThrow();

    audio.stopMusic();
    expect(audio.getCurrentTrack()).toBeNull();
  });

  it('integrates balanced springPads, crumblingPlatforms, and timedSwitches across 1-2, 1-3, 2-1, 2-2, and 2-3', () => {
    expect(bootSceneSource).toContain("'assets/objects/environmental_mechanics.png'");
    expect(uiSceneSource).toContain("'timer:status'");
    expect(levelSceneSource).toContain("audioSystem.startMusic('boss')");
    expect(levelSceneSource).toContain('audioSystem.playBossVictoryFanfare()');

    const updatedLevels: LevelDefinition[] = [
      WORLD1_LEVEL2,
      WORLD1_LEVEL3,
      WORLD2_LEVEL1,
      WORLD2_LEVEL2,
      WORLD2_LEVEL3,
    ];

    let totalTimedSwitches = 0;

    for (const lvl of updatedLevels) {
      const springs = lvl.springPads ?? [];
      const crumblers = lvl.crumblingPlatforms ?? [];
      const switches = lvl.timedSwitches ?? [];

      expect(springs.length).toBeGreaterThanOrEqual(2);
      expect(crumblers.length).toBeGreaterThanOrEqual(2);
      expect(switches.length).toBeGreaterThanOrEqual(1);
      totalTimedSwitches += switches.length;

      for (const sp of springs) {
        expect(sp.x % TILE_SIZE).toBe(0);
        expect(sp.y % TILE_SIZE).toBe(0);
        expect(sp.x).toBeGreaterThan(0);
        expect(sp.x).toBeLessThan(lvl.width);
        expect(sp.y).toBeGreaterThan(0);
        expect(sp.y).toBeLessThan(lvl.height);
      }

      for (const cp of crumblers) {
        expect(cp.x % TILE_SIZE).toBe(0);
        expect(cp.y % TILE_SIZE).toBe(0);
        expect(cp.width % TILE_SIZE).toBe(0);
        expect(cp.height % TILE_SIZE).toBe(0);
        expect(cp.x + cp.width).toBeLessThanOrEqual(lvl.width);
      }

      for (const sw of switches) {
        expect(sw.x % TILE_SIZE).toBe(0);
        expect(sw.y % TILE_SIZE).toBe(0);
        const dur = sw.durationMs ?? DEFAULT_TIMED_SWITCH_DURATION_MS;
        expect(dur).toBeGreaterThanOrEqual(5000);
        expect(dur).toBeLessThanOrEqual(7000);
        const hasTargets = (sw.platforms?.length ?? 0) > 0 || (sw.coins?.length ?? 0) > 0;
        expect(hasTargets).toBe(true);
        for (const p of sw.platforms ?? []) {
          expect(p.x % TILE_SIZE).toBe(0);
          expect(p.y % TILE_SIZE).toBe(0);
          expect(p.width % TILE_SIZE).toBe(0);
          expect(p.height % TILE_SIZE).toBe(0);
        }
      }

      // Souvenirs remain intact (3 per level)
      expect(lvl.collectibles.filter((c) => c.kind === 'souvenir')).toHaveLength(3);
    }

    expect(totalTimedSwitches).toBeGreaterThanOrEqual(2);
  });
});

describe('GP-3b — Thematic Bestiary & 4 New Enemy Archetypes', () => {
  it('handles spiky non-stompable contact and Gloria [E] slowdown cleanly', () => {
    // Stomping a spiky enemy still hurts the player (unless invulnerable)
    expect(resolveSpikyPlayerHit({ isStomp: true, isInvulnerable: false })).toBe('hurt');
    expect(resolveSpikyPlayerHit({ isStomp: false, isInvulnerable: false })).toBe('hurt');
    expect(resolveSpikyPlayerHit({ isStomp: true, isInvulnerable: true })).toBe('ignored');

    // Gloria [E] slows spiky during window and restores speed afterward
    const slowedUntil = 5000;
    expect(computeSpikySpeedMultiplier(2000, slowedUntil)).toBe(SPIKY_GLORIA_SLOW_FACTOR);
    expect(SPIKY_GLORIA_SLOW_FACTOR).toBeLessThan(0.5);
    expect(computeSpikySpeedMultiplier(5000, slowedUntil)).toBe(1.0);

    const spikyBehavior = createEnemyBehavior('spiky');
    expect(spikyBehavior.initialFrame).toBe(5);
    expect(spikyBehavior.onGloriaPulse?.(1000)?.outcome).toBe('slowed');
  });

  it('drives charger FSM through patrol -> sightline telegraph -> charge -> 2.5s stun -> recovery', () => {
    expect(CHARGER_STUN_MS).toBe(2500);

    let fsm = createChargerFsm(-1);
    expect(fsm.state).toBe('patrol');

    // Player behind charger does NOT trigger telegraph
    let step = stepChargerFsm(fsm, {
      nowMs: 1000,
      enemyX: 500,
      enemyY: 600,
      playerX: 640, // behind (facing -1)
      playerY: 600,
      patrolMinX: 300,
      patrolMaxX: 700,
      blockedLeft: false,
      blockedRight: false,
      atPlatformEdge: false,
    });
    fsm = step.fsm;
    expect(fsm.state).toBe('patrol');
    expect(step.event).toBe('none');

    // Player enters line of sight in front -> telegraph
    step = stepChargerFsm(fsm, {
      nowMs: 1100,
      enemyX: 500,
      enemyY: 600,
      playerX: 320,
      playerY: 605,
      patrolMinX: 300,
      patrolMaxX: 700,
      blockedLeft: false,
      blockedRight: false,
      atPlatformEdge: false,
    });
    fsm = step.fsm;
    expect(fsm.state).toBe('telegraph');
    expect(step.event).toBe('start_telegraph');
    expect(resolveChargerPlayerHit(fsm.state, true)).toBe('blocked');
    expect(resolveChargerPlayerHit(fsm.state, false)).toBe('hurt');

    // After telegraph duration -> high-speed charge
    step = stepChargerFsm(fsm, {
      nowMs: 1100 + CHARGER_TELEGRAPH_MS,
      enemyX: 500,
      enemyY: 600,
      playerX: 320,
      playerY: 605,
      patrolMinX: 300,
      patrolMaxX: 700,
      blockedLeft: false,
      blockedRight: false,
      atPlatformEdge: false,
    });
    fsm = step.fsm;
    expect(fsm.state).toBe('charging');
    expect(step.event).toBe('start_charge');
    // Charging hurts even from above
    expect(resolveChargerPlayerHit(fsm.state, true)).toBe('hurt');

    // Hits wall or platform edge -> stunned for 2.5s and vulnerable to stomp!
    const impactTime = 1100 + CHARGER_TELEGRAPH_MS + 350;
    step = stepChargerFsm(fsm, {
      nowMs: impactTime,
      enemyX: 302,
      enemyY: 600,
      playerX: 350,
      playerY: 540,
      patrolMinX: 300,
      patrolMaxX: 700,
      blockedLeft: false,
      blockedRight: false,
      atPlatformEdge: true,
    });
    fsm = step.fsm;
    expect(fsm.state).toBe('stunned');
    expect(step.event).toBe('impact_stun');
    expect(fsm.stateUntilMs).toBe(impactTime + CHARGER_STUN_MS);
    expect(resolveChargerPlayerHit(fsm.state, true)).toBe('stomped');
    expect(resolveChargerPlayerHit(fsm.state, false)).toBe('hurt');

    // Still stunned just before 2.5s elapses, recovers & flips direction at 2.5s
    step = stepChargerFsm(fsm, {
      nowMs: impactTime + CHARGER_STUN_MS - 1,
      enemyX: 302,
      enemyY: 600,
      playerX: 350,
      playerY: 600,
      patrolMinX: 300,
      patrolMaxX: 700,
      blockedLeft: false,
      blockedRight: false,
      atPlatformEdge: true,
    });
    expect(step.fsm.state).toBe('stunned');

    step = stepChargerFsm(step.fsm, {
      nowMs: impactTime + CHARGER_STUN_MS,
      enemyX: 302,
      enemyY: 600,
      playerX: 350,
      playerY: 600,
      patrolMinX: 300,
      patrolMaxX: 700,
      blockedLeft: false,
      blockedRight: false,
      atPlatformEdge: true,
    });
    expect(step.event).toBe('recover');
    expect(step.fsm.state).toBe('patrol');
    expect(step.fsm.direction).toBe(1);
  });

  it('blocks frontal stomps & shells on shield_guard, while flanking behind or Gloria [E] disarm defeats it', () => {
    // Facing left (-1): attacker to the left (x < enemyX) is 'front', to the right (x > enemyX) is 'back'
    expect(classifyShieldAttackSide(500, -1, 460)).toBe('front');
    expect(classifyShieldAttackSide(500, -1, 540)).toBe('back');

    // Frontal stomp blocked; frontal shell deflected
    expect(
      resolveShieldGuardPlayerHit({
        enemyX: 500,
        enemyFacing: -1,
        playerX: 470,
        isStomp: true,
        isDisarmed: false,
      }),
    ).toBe('blocked');
    expect(
      resolveShieldGuardShellHit({
        enemyX: 500,
        enemyFacing: -1,
        shellX: 460,
        isDisarmed: false,
      }),
    ).toBe('deflected');

    // Rear stomp (e.g., Double Jump flank) & rear shell defeat shield_guard
    expect(
      resolveShieldGuardPlayerHit({
        enemyX: 500,
        enemyFacing: -1,
        playerX: 535,
        isStomp: true,
        isDisarmed: false,
      }),
    ).toBe('stomped');
    expect(
      resolveShieldGuardShellHit({
        enemyX: 500,
        enemyFacing: -1,
        shellX: 540,
        isDisarmed: false,
      }),
    ).toBe('defeated');

    // Disarmed by Gloria [E] -> vulnerable even from the front!
    expect(
      resolveShieldGuardPlayerHit({
        enemyX: 500,
        enemyFacing: -1,
        playerX: 470,
        isStomp: true,
        isDisarmed: true,
      }),
    ).toBe('stomped');
    expect(
      resolveShieldGuardShellHit({
        enemyX: 500,
        enemyFacing: -1,
        shellX: 460,
        isDisarmed: true,
      }),
    ).toBe('defeated');

    const guardBehavior = createEnemyBehavior('shield_guard');
    expect(guardBehavior.initialFrame).toBe(7);
    expect(guardBehavior.onGloriaPulse?.(1000)?.outcome).toBe('disarmed');
  });

  it('cycles hopper pauses & parabolic hops and awards a super-bounce when stomped mid-air', () => {
    let fsm = createHopperFsm(-1, 1000, 400);
    expect(fsm.state).toBe('paused');

    // Waits during pause
    let step = stepHopperFsm(fsm, {
      nowMs: 1300,
      isGrounded: true,
      enemyX: 400,
      patrolMinX: 300,
      patrolMaxX: 500,
      blockedLeft: false,
      blockedRight: false,
    });
    expect(step.event).toBe('none');
    expect(step.fsm.state).toBe('paused');

    // Launches hop once pause elapses, flipping direction if at patrol edge
    step = stepHopperFsm(step.fsm, {
      nowMs: 1400,
      isGrounded: true,
      enemyX: 304,
      patrolMinX: 300,
      patrolMaxX: 500,
      blockedLeft: false,
      blockedRight: false,
    });
    fsm = step.fsm;
    expect(step.event).toBe('hop');
    expect(fsm.state).toBe('airborne');
    expect(fsm.direction).toBe(1);

    // Lands back into pause state
    step = stepHopperFsm(fsm, {
      nowMs: 1950,
      isGrounded: true,
      enemyX: 380,
      patrolMinX: 300,
      patrolMaxX: 500,
      blockedLeft: false,
      blockedRight: false,
    });
    expect(step.event).toBe('landed');
    expect(step.fsm.state).toBe('paused');
    expect(step.fsm.nextHopAtMs).toBe(1950 + HOPPER_PAUSE_MS);

    // Grounded stomp = standard bounce; mid-air stomp = super-bounce!
    const groundedBounce = computeHopperStompBounce(false);
    expect(groundedBounce.isSuperBounce).toBe(false);
    expect(groundedBounce.bounceVelocity).toBe(PHYSICS.STOMP_BOUNCE_VELOCITY);

    const airBounce = computeHopperStompBounce(true);
    expect(airBounce.isSuperBounce).toBe(true);
    expect(airBounce.bounceVelocity).toBe(HOPPER_SUPER_BOUNCE_VELOCITY);
    expect(airBounce.bounceVelocity).toBeLessThan(PHYSICS.STOMP_BOUNCE_VELOCITY);
  });

  it('selects per-world enemy spritesheets data-driven with BootScene preload and Worlds 3-8 fallback', () => {
    expect(resolveEnemyTextureKey(1)).toBe('enemies');
    expect(resolveEnemyTextureKey(2)).toBe('world2_enemies');
    expect(resolveEnemyTextureKey(1, 'tuscany_borgo')).toBe('world2_enemies');
    expect(resolveEnemyTextureKey(2, 'lockdown_tech')).toBe('enemies');
    // World 3 uses construction_site sheet; future Worlds 4-8 fall back cleanly
    expect(resolveEnemyTextureKey(3)).toBe('world3_enemies');
    expect(resolveEnemyTextureKey(4)).toBe('enemies');
    expect(resolveEnemyTextureKey(8)).toBe('enemies');

    expect(getWorldById(1)?.enemyTheme).toBe('lockdown_tech');
    expect(getWorldById(2)?.enemyTheme).toBe('tuscany_borgo');

    expect(bootSceneSource).toContain("'assets/enemies/world2_enemies.png'");
    expect(levelSceneSource).toContain('resolveEnemyTextureKey(');
    expect(levelSceneSource).toContain('this.enemyTextureKey');
    expect(levelSceneSource).toContain('enemy.handleGloriaPulse(');
  });

  it('updates enemy rosters in 1-2, 1-3 (tech spiky & hopper) and 2-1, 2-2, 2-3 (Tuscan cast)', () => {
    // World 1: 1-2 and 1-3 introduce tech spiky and hopper
    for (const lvl of [WORLD1_LEVEL2, WORLD1_LEVEL3]) {
      const kinds = new Set(lvl.enemies.map((e) => e.kind));
      expect(kinds.has('spiky')).toBe(true);
      expect(kinds.has('hopper')).toBe(true);
    }

    // World 2: 2-1, 2-2, 2-3 showcase the Tuscan bestiary
    const w2l1Kinds = new Set(WORLD2_LEVEL1.enemies.map((e) => e.kind));
    expect(w2l1Kinds.has('charger')).toBe(true);
    expect(w2l1Kinds.has('spiky')).toBe(true);
    expect(w2l1Kinds.has('hopper')).toBe(true);

    const w2l2Kinds = new Set(WORLD2_LEVEL2.enemies.map((e) => e.kind));
    expect(w2l2Kinds.has('shield_guard')).toBe(true);
    expect(w2l2Kinds.has('charger')).toBe(true);
    expect(w2l2Kinds.has('spiky')).toBe(true);
    expect(w2l2Kinds.has('hopper')).toBe(true);

    const w2l3Kinds = new Set(WORLD2_LEVEL3.enemies.map((e) => e.kind));
    expect(w2l3Kinds.has('charger')).toBe(true);
    expect(w2l3Kinds.has('spiky')).toBe(true);
    expect(w2l3Kinds.has('shield_guard')).toBe(true);
    expect(w2l3Kinds.has('hopper')).toBe(true);

    // Every enemy across all updated levels has valid coordinates & patrol bounds
    for (const lvl of [WORLD1_LEVEL2, WORLD1_LEVEL3, WORLD2_LEVEL1, WORLD2_LEVEL2, WORLD2_LEVEL3]) {
      for (const e of lvl.enemies) {
        expect(e.x).toBeGreaterThan(0);
        expect(e.x).toBeLessThan(lvl.width);
        expect(e.y).toBeGreaterThan(0);
        expect(e.y).toBeLessThan(lvl.height);
        expect(e.patrolMinX).toBeLessThanOrEqual(e.patrolMaxX);
        expect(e.x).toBeGreaterThanOrEqual(e.patrolMinX);
        expect(e.x).toBeLessThanOrEqual(e.patrolMaxX);
      }
    }
  });
});

describe('GP-4 — Modular LevelScene, Active Power-Ups, Personality Poses, Relax Mode & Medals', () => {
  it('handles Camera Flash (camera_flash) duration, 5-shot counter, zone targeting and HUD status', () => {
    expect(CAMERA_FLASH_DURATION_MS).toBe(12000);
    expect(CAMERA_FLASH_MAX_SHOTS).toBe(5);

    const empty = createCameraFlashState();
    expect(isCameraFlashActive(empty, 1000)).toBe(false);
    expect(consumeCameraFlashShot(empty, 1000).fired).toBe(false);

    let state = grantCameraFlash(1000);
    expect(isCameraFlashActive(state, 1000)).toBe(true);
    expect(isCameraFlashActive(state, 12999)).toBe(true);
    expect(isCameraFlashActive(state, 13000)).toBe(false);

    // Consume all 5 shots cleanly
    for (let s = 1; s <= CAMERA_FLASH_MAX_SHOTS; s++) {
      const res = consumeCameraFlashShot(state, 1000 + s * 400);
      expect(res.fired).toBe(true);
      expect(res.state.shotsRemaining).toBe(CAMERA_FLASH_MAX_SHOTS - s);
      expect(res.depleted).toBe(s === CAMERA_FLASH_MAX_SHOTS);
      state = res.state;
    }
    expect(isCameraFlashActive(state, 4000)).toBe(false);
    expect(consumeCameraFlashShot(state, 4100).fired).toBe(false);

    // Horizontal flash zone in front of player (facing right and left)
    const rightZone = computeCameraFlashZone(400, 500, 1);
    expect(isPointInFlashZone(520, 500, rightZone)).toBe(true);
    expect(isPointInFlashZone(360, 500, rightZone)).toBe(false); // behind
    expect(isPointInFlashZone(520, 620, rightZone)).toBe(false); // too far vertically

    const leftZone = computeCameraFlashZone(400, 500, -1);
    expect(isPointInFlashZone(260, 490, leftZone)).toBe(true);
    expect(isPointInFlashZone(450, 490, leftZone)).toBe(false); // behind

    const activeFlash = grantCameraFlash(2000);
    const hud = computePowerUpHudStatus(activeFlash, createStarSprintState(), 5000);
    expect(hud.cameraFlash.active).toBe(true);
    expect(hud.cameraFlash.shotsRemaining).toBe(5);
    expect(hud.cameraFlash.remainingMs).toBe(9000);
    expect(hud.starSprint.active).toBe(false);
  });

  it('handles Star Sprint (star_sprint) 7s invincibility, +20% speed, iridescent aura and star music override', () => {
    expect(STAR_SPRINT_DURATION_MS).toBe(7000);
    expect(STAR_SPRINT_SPEED_MULTIPLIER).toBeCloseTo(1.2, 5);

    const star = grantStarSprint(1000);
    expect(isStarSprintActive(star, 1000)).toBe(true);
    expect(isStarSprintActive(star, 7999)).toBe(true);
    expect(isStarSprintActive(star, 8000)).toBe(false);

    expect(computeStarSprintSpeed(300, false)).toBe(300);
    expect(computeStarSprintSpeed(300, true)).toBe(360);

    // Aura color cycles through golden/iridescent palette
    const c1 = computeStarAuraColor(0);
    const c2 = computeStarAuraColor(110);
    const c3 = computeStarAuraColor(220);
    expect(new Set([c1, c2, c3]).size).toBe(3);

    // Energetic Star Sprint music track exists and restores previous track cleanly
    expect(MUSIC_TRACKS.star_sprint.stepMs).toBeLessThan(MUSIC_TRACKS.boss.stepMs);
    const audio = new RetroAudioSystem();
    audio.startMusic('world2');
    expect(audio.getCurrentTrack()).toBe('world2');
    audio.startStarMusic();
    expect(audio.isStarMusicActive()).toBe(true);
    expect(audio.getCurrentTrack()).toBe('star_sprint');
    audio.endStarMusic();
    expect(audio.isStarMusicActive()).toBe(false);
    expect(audio.getCurrentTrack()).toBe('world2');
    audio.stopMusic();
  });

  it('selects all 4 Personality Poses (frames 10 & 11) for Matteo and Gloria', () => {
    expect(PERSONALITY_POSE_DEFS.matteo_photo).toMatchObject({ characterId: 'matteo', frame: 10 });
    expect(PERSONALITY_POSE_DEFS.matteo_anxious).toMatchObject({ characterId: 'matteo', frame: 11 });
    expect(PERSONALITY_POSE_DEFS.gloria_ironic).toMatchObject({ characterId: 'gloria', frame: 10 });
    expect(PERSONALITY_POSE_DEFS.gloria_point).toMatchObject({ characterId: 'gloria', frame: 11 });
    expect(bootSceneSource).toContain('PERSONALITY_POSE_DEFS');

    // 1. Matteo photo pose on souvenir / camera_flash
    let poseState = triggerPersonalityPose(createPersonalityPoseState(), 'matteo', 'photo', 1000);
    let sel = selectPersonalityAnimation(poseState, {
      characterId: 'matteo',
      hp: 3,
      maxHp: 3,
      isGrounded: true,
      speedX: 0,
      isCrouching: false,
      isHurt: false,
      justJumped: false,
      nowMs: 1200,
    });
    expect(sel.animKey).toBe('matteo_photo');

    // 2. Matteo anxious idle when stationary with 1 HP
    sel = selectPersonalityAnimation(createPersonalityPoseState(), {
      characterId: 'matteo',
      hp: 1,
      maxHp: 3,
      isGrounded: true,
      speedX: 0,
      isCrouching: false,
      isHurt: false,
      justJumped: false,
      nowMs: 2500,
    });
    expect(sel.animKey).toBe('matteo_anxious');
    // Not anxious when running or with >1 HP
    expect(
      selectPersonalityAnimation(createPersonalityPoseState(), {
        characterId: 'matteo',
        hp: 1,
        maxHp: 3,
        isGrounded: true,
        speedX: 140,
        isCrouching: false,
        isHurt: false,
        justJumped: false,
        nowMs: 2600,
      }).animKey,
    ).toBeNull();
    expect(
      selectPersonalityAnimation(createPersonalityPoseState(), {
        characterId: 'matteo',
        hp: 2,
        maxHp: 3,
        isGrounded: true,
        speedX: 0,
        isCrouching: false,
        isHurt: false,
        justJumped: false,
        nowMs: 2600,
      }).animKey,
    ).toBeNull();

    // 3. Gloria ironic pose armed on damage/pit respawn, plays once grounded & still
    poseState = armIronicPose(createPersonalityPoseState(), 3000);
    // Still airborne -> waits
    sel = selectPersonalityAnimation(poseState, {
      characterId: 'gloria',
      hp: 2,
      maxHp: 3,
      isGrounded: false,
      speedX: 0,
      isCrouching: false,
      isHurt: false,
      justJumped: false,
      nowMs: 3400,
    });
    expect(sel.animKey).toBeNull();
    // Lands & stands still -> gloria_ironic!
    sel = selectPersonalityAnimation(sel.state, {
      characterId: 'gloria',
      hp: 2,
      maxHp: 3,
      isGrounded: true,
      speedX: 0,
      isCrouching: false,
      isHurt: false,
      justJumped: false,
      nowMs: 3600,
    });
    expect(sel.animKey).toBe('gloria_ironic');

    // 4. Gloria point pose on Tactical Map / mechanism activation
    poseState = triggerPersonalityPose(createPersonalityPoseState(), 'gloria', 'point', 5000);
    sel = selectPersonalityAnimation(poseState, {
      characterId: 'gloria',
      hp: 3,
      maxHp: 3,
      isGrounded: true,
      speedX: 0,
      isCrouching: false,
      isHurt: false,
      justJumped: false,
      nowMs: 5200,
    });
    expect(sel.animKey).toBe('gloria_point');
  });

  it('migrates and persists Relax Mode (relaxMode) with 5 HP and painless pit respawn', () => {
    expect(CURRENT_SAVE_VERSION).toBeGreaterThanOrEqual(3);
    expect(STANDARD_MAX_HP).toBe(3);
    expect(RELAX_MAX_HP).toBe(5);
    expect(getMaxHpForMode(false)).toBe(3);
    expect(getMaxHpForMode(true)).toBe(5);

    // Backward-compatible migration from v2 save without relaxMode -> defaults to false
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        lastPlayedCharacter: 'gloria',
        unlockedWorldIds: [1, 2],
        unlockedAbilityIds: ['explorer_pulse', 'strategic_connection', 'double_jump', 'tactical_map'],
        levels: {},
      }),
    );
    const sys = new SaveSystem(storage);
    const migrated = sys.loadSave();
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.relaxMode).toBe(false);
    expect(migrated.lastPlayedCharacter).toBe('gloria');

    // Toggle Relax Mode and verify persistence
    sys.setRelaxMode(true);
    expect(sys.isRelaxMode()).toBe(true);
    expect(new SaveSystem(storage).isRelaxMode()).toBe(true);
    sys.setRelaxMode(false);
    expect(sys.isRelaxMode()).toBe(false);

    // Dynamic HP adaptation when toggling Relax Mode mid-level
    expect(adaptHpToMaxHp(2, 3, 5)).toBe(4);
    expect(adaptHpToMaxHp(3, 3, 5)).toBe(5);
    expect(adaptHpToMaxHp(5, 5, 3)).toBe(3);
    expect(adaptHpToMaxHp(2, 5, 3)).toBe(2);

    // Pit fall: painless in Relax Mode, -1 HP in standard mode
    expect(resolvePitFallOutcome(4, true)).toEqual({
      nextHp: 4,
      tookDamage: false,
      resetHp: false,
    });
    expect(resolvePitFallOutcome(2, false)).toEqual({
      nextHp: 1,
      tookDamage: true,
      resetHp: false,
    });
    expect(resolvePitFallOutcome(1, false)).toEqual({
      nextHp: 0,
      tookDamage: true,
      resetHp: true,
    });
  });

  it('computes the 3 Level Medals (completed, all souvenirs, >=80% coins) accurately', () => {
    // Uncompleted level
    const none = computeLevelMedals({
      completed: false,
      coins: 0,
      totalCoins: 25,
      souvenirsCollected: 0,
      totalSouvenirs: 3,
    });
    expect(none).toMatchObject({
      completed: false,
      allSouvenirs: false,
      highCoins: false,
      earnedCount: 0,
    });

    // Completed with 19/25 coins (76% < 80%) and 2/3 souvenirs -> only ★
    const partial = computeLevelMedals({
      completed: true,
      coins: 19,
      totalCoins: 25,
      souvenirsCollected: 2,
      totalSouvenirs: 3,
    });
    expect(partial).toMatchObject({
      completed: true,
      allSouvenirs: false,
      highCoins: false,
      earnedCount: 1,
    });

    // Exact 80% boundary (20/25 = 0.80) + all 3 souvenirs -> all 3 medals!
    const exact80 = computeLevelMedals({
      completed: true,
      coins: 20,
      totalCoins: 25,
      souvenirsCollected: 3,
      totalSouvenirs: 3,
    });
    expect(exact80).toMatchObject({
      completed: true,
      allSouvenirs: true,
      highCoins: true,
      earnedCount: 3,
    });

    // Compute directly from a LevelDefinition + SaveRecord
    const totals = countLevelTotals(WORLD1_LEVEL1);
    expect(totals.totalSouvenirs).toBe(3);
    expect(totals.totalCoins).toBeGreaterThan(0);
    const fromRecord = computeLevelMedalsFromRecord(WORLD1_LEVEL1, {
      completed: true,
      stars: 1,
      bestCoins: totals.totalCoins,
      souvenirs: ['s1', 's2', 's3'],
      bestTimeSeconds: 90,
    });
    expect(fromRecord.earnedCount).toBe(3);
  });

  it('keeps LevelScene modular (controllers + moving platforms intact) and balances new power-ups in 1-2..2-3', () => {
    // Modular controllers wired cleanly inside a streamlined LevelScene
    expect(levelSceneSource).toContain('new EnvironmentController(');
    expect(levelSceneSource).toContain('new InteractiveBlocksController(');
    expect(levelSceneSource).toContain('new CollectiblesController(');
    expect(levelSceneSource).toContain('new SecretsController(');
    expect(levelSceneSource).toContain('new LevelGeometryBuilder(');
    expect(levelSceneSource).toContain('new TacticalMapOverlay(');
    // Moving platform contract preserved intact
    expect(levelSceneSource).toContain('body.setFriction(1, 0)');
    expect(levelSceneSource).toContain("this.events.on('postupdate', this.syncMovingPlatformVisuals, this)");
    // UIScene listens to power-ups and Relax Mode
    expect(uiSceneSource).toContain("'powerup:status'");
    expect(uiSceneSource).toContain("'relax:changed'");

    // Levels 1-2..2-3 include balanced camera_flash & star_sprint blocks on valid 32px grid
    const powerUpLevels: LevelDefinition[] = [
      WORLD1_LEVEL2,
      WORLD1_LEVEL3,
      WORLD2_LEVEL1,
      WORLD2_LEVEL2,
      WORLD2_LEVEL3,
    ];
    for (const lvl of powerUpLevels) {
      const blocks = lvl.interactiveBlocks ?? [];
      expect(blocks.some((b) => b.reward === 'camera_flash')).toBe(true);
      expect(blocks.some((b) => b.reward === 'star_sprint')).toBe(true);
      for (const b of blocks) {
        expect(b.x % TILE_SIZE).toBe(0);
        expect(b.y % TILE_SIZE).toBe(0);
        expect(b.x).toBeGreaterThan(0);
        expect(b.x).toBeLessThan(lvl.width);
      }
      expect(lvl.collectibles.filter((c) => c.kind === 'souvenir')).toHaveLength(3);
    }

    // All 6 levels remain intact
    for (const lvl of [
      WORLD1_LEVEL1,
      WORLD1_LEVEL2,
      WORLD1_LEVEL3,
      WORLD2_LEVEL1,
      WORLD2_LEVEL2,
      WORLD2_LEVEL3,
    ]) {
      expect(lvl.platforms.length).toBeGreaterThan(0);
      expect(lvl.enemies.length).toBeGreaterThan(0);
      expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Mobile / iPhone Safari Fullscreen, Portrait/Landscape Layout & Touch Gamepad', () => {
  it('computes continuous slide-to-steer D-Pad directions with deadzone and forgiving horizontal zones', () => {
    const rect = { left: 20, top: 300, width: 140, height: 140 };
    const cx = rect.left + rect.width / 2; // 90
    const cy = rect.top + rect.height / 2; // 370

    // Center & inside tight deadzone (~11% radius = 7.7px on 140px pad) -> neutral
    const center = computeDpadDirection(cx, cy, rect, DEFAULT_DPAD_DEADZONE);
    expect(center).toMatchObject({ left: false, right: false, down: false, direction: 'none' });
    const slightDrift = computeDpadDirection(cx + 5, cy + 3, rect, DEFAULT_DPAD_DEADZONE);
    expect(slightDrift).toMatchObject({ left: false, right: false, down: false, direction: 'none' });
    // Quick small thumb nudge outside tight deadzone -> immediate response
    expect(computeDpadDirection(cx + 12, cy, rect, DEFAULT_DPAD_DEADZONE)).toMatchObject({
      left: false,
      right: true,
      down: false,
      direction: 'right',
    });

    // Pure left & pure right
    expect(computeDpadDirection(cx - 50, cy, rect)).toMatchObject({
      left: true,
      right: false,
      down: false,
      direction: 'left',
    });
    expect(computeDpadDirection(cx + 50, cy, rect)).toMatchObject({
      left: false,
      right: true,
      down: false,
      direction: 'right',
    });

    // Forgiving slight diagonal thumb angles keep horizontal running without accidental crouch
    expect(computeDpadDirection(cx + 52, cy + 24, rect)).toMatchObject({
      left: false,
      right: true,
      down: false,
      direction: 'right',
    });
    expect(computeDpadDirection(cx - 52, cy + 24, rect)).toMatchObject({
      left: true,
      right: false,
      down: false,
      direction: 'left',
    });

    // Deliberate downward angle -> crouch (down only)
    expect(computeDpadDirection(cx, cy + 55, rect)).toMatchObject({
      left: false,
      right: false,
      down: true,
      direction: 'down',
    });
    expect(computeDpadDirection(cx + 12, cy + 56, rect)).toMatchObject({
      left: false,
      right: false,
      down: true,
      direction: 'down',
    });

    // Straight up stays neutral (avoids left/right jitter since jump is on right thumb)
    expect(computeDpadDirection(cx, cy - 55, rect)).toMatchObject({
      left: false,
      right: false,
      down: false,
      direction: 'none',
    });

    // Dragging outside the disc clamps thumb offset to unit circle while keeping steering
    const farRight = computeDpadDirection(cx + 180, cy, rect);
    expect(farRight.right).toBe(true);
    expect(farRight.thumbNormX).toBeCloseTo(1, 5);
    expect(farRight.thumbNormY).toBeCloseTo(0, 5);
  });

  it('computes adaptive Desktop, Landscape Edge-Overlay, and Portrait Console (Game Boy / DS) layouts', () => {
    // 1. Desktop (gamepad hidden): full centered viewport, no controls
    const desktop = computeViewportLayout({
      width: 1440,
      height: 900,
      isTouchDevice: false,
      gamepadVisible: false,
    });
    expect(desktop.orientation).toBe('landscape');
    expect(desktop.mode).toBe('desktop-centered');
    expect(desktop.controlsPlacement).toBe('none');
    expect(desktop.stage).toEqual({ top: 0, left: 0, width: 1440, height: 900 });
    expect(desktop.deckHeight).toBe(0);

    // 2. iPhone Landscape (e.g. 852x393 with Safari visualViewport): 100% real height, edge overlay
    const iphoneLandscape = computeViewportLayout({
      width: 852,
      height: 393,
      isTouchDevice: true,
      gamepadVisible: true,
      safeArea: { left: 59, right: 59, bottom: 21 },
    });
    expect(iphoneLandscape.orientation).toBe('landscape');
    expect(iphoneLandscape.mode).toBe('landscape-touch');
    expect(iphoneLandscape.controlsPlacement).toBe('overlay-edges');
    expect(iphoneLandscape.stage).toEqual({ top: 0, left: 0, width: 852, height: 393 });
    expect(iphoneLandscape.canvas.height).toBe(393);
    expect(iphoneLandscape.canvas.width).toBe(Math.round((393 * 16) / 9));
    expect(iphoneLandscape.deckHeight).toBe(0);

    // 3. iPhone Portrait (Game Boy / DS): 100% width anchored under safe-area-inset-top + lower console deck
    const iphonePortrait = computeViewportLayout({
      width: 393,
      height: 660,
      isTouchDevice: true,
      gamepadVisible: true,
      safeArea: { top: 59, bottom: 34 },
    });
    expect(iphonePortrait.orientation).toBe('portrait');
    expect(iphonePortrait.mode).toBe('portrait-console');
    expect(iphonePortrait.controlsPlacement).toBe('bottom-deck');
    expect(iphonePortrait.stage.top).toBe(59);
    expect(iphonePortrait.stage.left).toBe(0);
    expect(iphonePortrait.stage.width).toBe(393);
    expect(iphonePortrait.stage.height).toBe(Math.round((393 * 9) / 16));
    expect(iphonePortrait.deckHeight).toBe(660 - 59 - iphonePortrait.stage.height);
    expect(iphonePortrait.deckHeight).toBeGreaterThan(300);

    // 4. Portrait menu (gamepad hidden): centered full viewport without deck split
    const portraitMenu = computeViewportLayout({
      width: 393,
      height: 660,
      isTouchDevice: true,
      gamepadVisible: false,
      safeArea: { top: 59, bottom: 34 },
    });
    expect(portraitMenu.mode).toBe('desktop-centered');
    expect(portraitMenu.controlsPlacement).toBe('none');
    expect(portraitMenu.deckHeight).toBe(0);
  });

  it('controls gamepad visibility cleanly across scenes, Pause state, and HUD PAD toggle', () => {
    // Hidden in all non-gameplay scenes even on touch devices or with manualOverride=true
    for (const scene of [SCENES.BOOT, SCENES.TITLE, SCENES.WORLD_MAP, SCENES.VICTORY]) {
      expect(
        computeGamepadVisibility({
          activeScene: scene,
          isTouchDevice: true,
          manualOverride: null,
          isPaused: false,
        }),
      ).toBe(false);
      expect(
        computeGamepadVisibility({
          activeScene: scene,
          isTouchDevice: false,
          manualOverride: true,
          isPaused: false,
        }),
      ).toBe(false);
    }

    // Active automatically in LevelScene on touch devices, hidden during Pause
    expect(
      computeGamepadVisibility({
        activeScene: SCENES.LEVEL,
        isTouchDevice: true,
        manualOverride: null,
        isPaused: false,
      }),
    ).toBe(true);
    expect(
      computeGamepadVisibility({
        activeScene: SCENES.LEVEL,
        isTouchDevice: true,
        manualOverride: null,
        isPaused: true,
      }),
    ).toBe(false);

    // Desktop defaults hidden in LevelScene, PAD button toggles it ON then OFF for testing
    const desktopInitial = {
      activeScene: SCENES.LEVEL,
      isTouchDevice: false,
      manualOverride: null as boolean | null,
      isPaused: false,
    };
    expect(computeGamepadVisibility(desktopInitial)).toBe(false);
    const desktopToggledOn = toggleGamepadOverride(desktopInitial);
    expect(computeGamepadVisibility(desktopToggledOn)).toBe(true);
    expect(computeGamepadVisibility({ ...desktopToggledOn, isPaused: true })).toBe(false);
    const desktopToggledOff = toggleGamepadOverride(desktopToggledOn);
    expect(computeGamepadVisibility(desktopToggledOff)).toBe(false);
  });

  it('updates ABILITÀ/CAMBIA labels & colors dynamically and shows iOS PWA banner only on non-standalone iOS Safari', () => {
    // Character ability presentations
    const matteoAbility = resolveAbilityButtonPresentation({
      characterId: 'matteo',
      unlockedAbilities: ['explorer_pulse', 'strategic_connection'],
      cameraFlashActive: false,
    });
    expect(matteoAbility).toMatchObject({
      label: 'ABILITÀ',
      subLabel: 'ESPLORA',
      accentColor: CHARACTERS.matteo.accentColor,
      isFlash: false,
    });

    const gloriaW1 = resolveAbilityButtonPresentation({
      characterId: 'gloria',
      unlockedAbilities: ['explorer_pulse', 'strategic_connection'],
      cameraFlashActive: false,
    });
    expect(gloriaW1).toMatchObject({
      label: 'ABILITÀ',
      subLabel: 'STRATEGIA',
      accentColor: CHARACTERS.gloria.accentColor,
      isFlash: false,
    });

    const gloriaW2 = resolveAbilityButtonPresentation({
      characterId: 'gloria',
      unlockedAbilities: ['explorer_pulse', 'strategic_connection', 'double_jump', 'tactical_map'],
      cameraFlashActive: false,
    });
    expect(gloriaW2.subLabel).toBe('MAPPA');

    const flashActive = resolveAbilityButtonPresentation({
      characterId: 'matteo',
      cameraFlashActive: true,
      cameraFlashShots: 4,
    });
    expect(flashActive).toMatchObject({
      label: 'FLASH!',
      subLabel: '4 SCATTI',
      isFlash: true,
    });

    // Swap button targets the other character
    expect(resolveSwapButtonPresentation('matteo')).toMatchObject({
      label: 'CAMBIA',
      subLabel: 'GLORIA',
      accentColor: CHARACTERS.gloria.accentColor,
    });
    expect(resolveSwapButtonPresentation('gloria')).toMatchObject({
      label: 'CAMBIA',
      subLabel: 'MATTEO',
      accentColor: CHARACTERS.matteo.accentColor,
    });

    // iOS Safari install banner detection
    const iphoneSafariUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const iphoneChromeUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1';
    const macSafariUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';

    expect(
      shouldShowIosInstallBanner({
        userAgent: iphoneSafariUa,
        maxTouchPoints: 5,
        isStandalone: false,
        dismissed: false,
      }),
    ).toBe(true);
    expect(
      shouldShowIosInstallBanner({
        userAgent: iphoneSafariUa,
        maxTouchPoints: 5,
        isStandalone: true,
        dismissed: false,
      }),
    ).toBe(false);
    expect(
      shouldShowIosInstallBanner({
        userAgent: iphoneSafariUa,
        maxTouchPoints: 5,
        isStandalone: false,
        dismissed: true,
      }),
    ).toBe(false);
    expect(
      shouldShowIosInstallBanner({
        userAgent: iphoneChromeUa,
        maxTouchPoints: 5,
        isStandalone: false,
        dismissed: false,
      }),
    ).toBe(false);
    expect(
      shouldShowIosInstallBanner({
        userAgent: macSafariUa,
        maxTouchPoints: 0,
        isStandalone: false,
        dismissed: false,
      }),
    ).toBe(false);
  });

  it('wires iOS PWA icons, non-flex #game-container, MobileGamepad, and UIScene PAD toggle cleanly', () => {
    const manifest = JSON.parse(manifestRaw) as {
      icons: Array<{ src: string; sizes: string; type: string }>;
    };

    // Index HTML metadata & structure (no display: flex conflict on #game-container)
    expect(indexHtmlSource).toContain('apple-touch-icon');
    expect(indexHtmlSource).toContain('assets/ui/apple-touch-icon.png');
    expect(indexHtmlSource).toContain('name="mobile-web-app-capable"');
    expect(indexHtmlSource).toContain('id="app-shell"');
    expect(indexHtmlSource).not.toContain('display: flex');

    // Main entry imports mobile.css, disables expandParent, and boots ViewportLayoutManager + MobileGamepad
    expect(mainTsSource).toContain("import '@/styles/mobile.css'");
    expect(mainTsSource).toContain('expandParent: false');
    expect(mainTsSource).toContain('new ViewportLayoutManager(');
    expect(mainTsSource).toContain('new MobileGamepad(');

    // UIScene removed old small Phaser touch rectangles and delegates PAD button to EventBus
    expect(uiSceneSource).not.toContain('createTouchControls(');
    expect(uiSceneSource).toContain("'gamepad:toggle'");
    expect(uiSceneSource).toContain("'gamepad:visibility'");

    // All main scenes broadcast scene:active so MobileGamepad shows only in LevelScene
    expect(titleSceneSource).toContain("'scene:active'");
    expect(worldMapSceneSource).toContain("'scene:active'");
    expect(levelSceneSource).toContain("'scene:active'");
    expect(victorySceneSource).toContain("'scene:active'");

    // PWA manifest lists both square HD icons
    expect(manifest.icons.some((i) => i.src === 'assets/ui/apple-touch-icon.png' && i.sizes === '180x180')).toBe(
      true,
    );
    expect(manifest.icons.some((i) => i.src === 'assets/ui/icon-512.png' && i.sizes === '512x512')).toBe(
      true,
    );
  });

  it('pre-bakes parallax layers into GPU-safe chunks and keeps mobile touch/HUD pipeline low-latency', () => {
    // Parallax chunks stay <= 1024px wide (safe for iOS Safari WebGL) and cover full span contiguously
    const chunks = computeParallaxChunks(-24, 3450, 1024);
    expect(chunks.length).toBe(4);
    expect(chunks[0].startX).toBe(-24);
    let totalW = 0;
    for (let i = 0; i < chunks.length; i++) {
      expect(chunks[i].width).toBeGreaterThan(0);
      expect(chunks[i].width).toBeLessThanOrEqual(1024);
      if (i > 0) {
        expect(chunks[i].startX).toBe(chunks[i - 1].startX + chunks[i - 1].width);
      }
      totalW += chunks[i].width;
    }
    expect(totalW).toBe(3474);

    // ParallaxBackdrop bakes into RenderTextures (zero live scene.add.graphics() per-frame redraws)
    expect(parallaxBackdropSource).toContain('.renderTexture(');
    expect(parallaxBackdropSource).not.toContain('scene.add\n    .graphics()');
    expect(parallaxBackdropSource).not.toContain('scene.add.graphics(');

    // MobileGamepad uses zero-delay native touchstart/touchmove + cached D-Pad rect (no reflow on slide)
    expect(mobileGamepadSource).toContain("'touchstart'");
    expect(mobileGamepadSource).toContain("'touchmove'");
    expect(mobileGamepadSource).toContain('cachedDpadRect');
    expect(mobileGamepadSource).toContain('translate3d(');

    // UIScene throttles 60Hz HUD countdown setText calls to avoid unnecessary WebGL texImage2D uploads
    expect(uiSceneSource).toContain('lastTimerStatusText');
    expect(uiSceneSource).toContain('lastFlashPowerText');
    expect(uiSceneSource).toContain('lastStarPowerText');
  });
});

describe('Task 3.A — Memory Album & Souvenir Catalog', () => {
  it('extracts 27 unique souvenirs across registered levels 1-1..3-3 without duplicates', () => {
    expect(REGISTERED_LEVELS).toHaveLength(9);
    expect(SOUVENIR_CATALOG).toHaveLength(27);
    expect(extractSouvenirCatalog(REGISTERED_LEVELS)).toHaveLength(27);

    const uniqueIds = new Set(SOUVENIR_CATALOG.map((s) => s.id));
    expect(uniqueIds.size).toBe(27);

    const world1Souvenirs = getSouvenirsForWorld(1);
    const world2Souvenirs = getSouvenirsForWorld(2);
    const world3Souvenirs = getSouvenirsForWorld(3);
    expect(world1Souvenirs).toHaveLength(9);
    expect(world2Souvenirs).toHaveLength(9);
    expect(world3Souvenirs).toHaveLength(9);
    expect(getSouvenirsForWorld(4)).toHaveLength(0);

    for (const entry of SOUVENIR_CATALOG) {
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.description.length).toBeGreaterThan(0);
      expect(entry.lockedHint).toBe(`Nascosto in ${entry.levelCode} · ${entry.levelName}`);
      expect(entry.badge.symbol.length).toBeGreaterThan(0);
      expect(entry.badge.tag.length).toBeGreaterThan(0);
      expect(entry.badge.portraitFrame).toBeGreaterThanOrEqual(0);
      expect(entry.badge.portraitFrame).toBeLessThanOrEqual(11);
      expect(getSouvenirById(entry.id)?.id).toBe(entry.id);
    }
  });

  it('computes album progress (unlocked vs locked, global counters, and per-world medals)', () => {
    const saveSys = new SaveSystem(new MemoryStorage());

    // Fresh save: 0 unlocked, all 8 worlds represented
    const initial = buildAlbumProgress(saveSys.loadSave());
    expect(initial.totalSouvenirs).toBe(27);
    expect(initial.unlockedSouvenirs).toBe(0);
    expect(initial.totalStars).toBe(0);
    expect(initial.totalPossibleStars).toBe(9);
    expect(initial.totalCoins).toBe(0);
    expect(initial.earnedMedals).toBe(0);
    expect(initial.totalMedals).toBe(27);
    expect(initial.completionPercent).toBe(0);
    expect(initial.worlds).toHaveLength(8);
    expect(initial.worlds[0].implemented).toBe(true);
    expect(initial.worlds[1].implemented).toBe(true);
    expect(initial.worlds[2].implemented).toBe(true);
    expect(initial.worlds[3].implemented).toBe(false);

    // Complete 1-1 with all 3 souvenirs and high coins (>=80%), 1-2 with 1 souvenir, 1-3 with 0, and 2-1 with 2 souvenirs
    const l11Totals = countLevelTotals(WORLD1_LEVEL1);
    const l11Souvenirs = getSouvenirsForWorld(1)
      .filter((s) => s.levelId === 'world1_level1')
      .map((s) => s.id);
    const l12FirstSouvenir = getSouvenirsForWorld(1).find(
      (s) => s.levelId === 'world1_level2',
    )!;
    const l21Souvenirs = getSouvenirsForWorld(2)
      .filter((s) => s.levelId === 'world2_level1')
      .slice(0, 2)
      .map((s) => s.id);

    saveSys.saveLevelCompletion({
      levelId: 'world1_level1',
      worldId: 1,
      coins: l11Totals.totalCoins,
      souvenirs: l11Souvenirs,
      timeSeconds: 85,
    });
    saveSys.saveLevelCompletion({
      levelId: 'world1_level2',
      worldId: 1,
      coins: 10,
      souvenirs: [l12FirstSouvenir.id],
      timeSeconds: 110,
    });
    saveSys.saveLevelCompletion({
      levelId: 'world1_level3',
      worldId: 1,
      coins: 5,
      souvenirs: [],
      timeSeconds: 140,
    });
    saveSys.saveLevelCompletion({
      levelId: 'world2_level1',
      worldId: 2,
      coins: 12,
      souvenirs: l21Souvenirs,
      timeSeconds: 95,
    });

    const progress = buildAlbumProgress(saveSys.loadSave());
    expect(progress.totalStars).toBe(4);
    expect(progress.totalCoins).toBe(l11Totals.totalCoins + 10 + 5 + 12);
    expect(progress.unlockedSouvenirs).toBe(6);
    expect(progress.totalSouvenirs).toBe(27);
    expect(progress.completionPercent).toBe(22);

    // World 1 medals: 1-1 earned 3/3, 1-2 earned 1/3 (completed), 1-3 earned 1/3 (completed) => 5/9
    const w1 = progress.worlds[0];
    expect(w1.unlockedSouvenirsCount).toBe(4);
    expect(w1.totalSouvenirsCount).toBe(9);
    expect(w1.earnedMedals).toBe(5);
    expect(w1.totalMedals).toBe(9);
    expect(w1.souvenirs.filter((s) => s.unlocked)).toHaveLength(4);
    expect(w1.souvenirs.filter((s) => !s.unlocked)).toHaveLength(5);
    expect(w1.levels[0].medals.earnedCount).toBe(3);
    expect(w1.levels[1].medals.earnedCount).toBe(1);

    // World 2 unlocked after 1-3, 2-1 completed (1/3 medals) with 2 souvenirs
    const w2 = progress.worlds[1];
    expect(w2.worldUnlocked).toBe(true);
    expect(w2.unlockedSouvenirsCount).toBe(2);
    expect(w2.earnedMedals).toBe(1);
    expect(progress.earnedMedals).toBe(6);
  });

  it('registers MemoryAlbumScene in Constants/main and wires Album buttons in TitleScene and WorldMapScene', () => {
    expect(SCENES.MEMORY_ALBUM).toBe('MemoryAlbumScene');
    expect(mainTsSource).toContain('MemoryAlbumScene');
    expect(memoryAlbumSceneSource).toContain('setupHdCamera(this)');
    expect(memoryAlbumSceneSource).toContain('uiTextStyle(');
    expect(memoryAlbumSceneSource).toContain("EventBus.emit('scene:active', { scene: SCENES.MEMORY_ALBUM })");
    expect(titleSceneSource).toContain('ALBUM DEI RICORDI');
    expect(titleSceneSource).toContain('SCENES.MEMORY_ALBUM');
    expect(worldMapSceneSource).toContain('ALBUM DEI RICORDI');
    expect(worldMapSceneSource).toContain('SCENES.MEMORY_ALBUM');
  });
});

describe('Task 4.3a — World 3 (Building Our World): Abilities, Assets, Audio & Levels 3-1 / 3-2', () => {
  it('auto-unlocks breaker_smash and blueprint_block at World 3 (including retrocompatible save migration) and updates HUD/Gamepad labels', () => {
    const newlyW3 = getNewlyUnlockedAbilitiesForWorld(3);
    expect(newlyW3.map((a) => a.id)).toEqual(['breaker_smash', 'blueprint_block']);

    const w3Abilities = getAbilitiesUnlockedForWorlds([1, 2, 3]);
    expect(w3Abilities).toContain('breaker_smash');
    expect(w3Abilities).toContain('blueprint_block');
    expect(w3Abilities).toContain('double_jump');
    expect(w3Abilities).toContain('tactical_map');

    // Retrocompatible migration: existing v3 save with World 3 unlocked but only W1/W2 abilities stored
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        version: CURRENT_SAVE_VERSION,
        lastPlayedCharacter: 'matteo',
        unlockedWorldIds: [1, 2, 3],
        unlockedAbilityIds: ['explorer_pulse', 'strategic_connection', 'double_jump', 'tactical_map'],
        levels: {
          world2_level3: {
            completed: true,
            stars: 1,
            bestCoins: 24,
            souvenirs: ['souvenir_tuscan_farewell'],
            bestTimeSeconds: 185,
          },
        },
        relaxMode: false,
      }),
    );

    const sys = new SaveSystem(storage);
    const migrated = sys.loadSave();
    expect(migrated.unlockedAbilityIds).toContain('breaker_smash');
    expect(migrated.unlockedAbilityIds).toContain('blueprint_block');
    expect(sys.hasAbility('breaker_smash')).toBe(true);
    expect(sys.hasAbility('blueprint_block')).toBe(true);

    // HUD & MobileGamepad dynamic labels reflect World 3 abilities clearly
    expect(formatCharacterHudAbilityHint('matteo', migrated.unlockedAbilityIds)).toContain(
      'Martello',
    );
    expect(formatCharacterHudAbilityHint('matteo', migrated.unlockedAbilityIds)).toContain(
      'Doppio Salto',
    );
    expect(formatCharacterHudAbilityHint('gloria', migrated.unlockedAbilityIds)).toContain(
      'Blocco',
    );
    expect(formatCharacterHudAbilityHint('gloria', migrated.unlockedAbilityIds)).toContain('Mappa');

    const matteoPadW3 = resolveAbilityButtonPresentation({
      characterId: 'matteo',
      unlockedAbilities: migrated.unlockedAbilityIds,
      cameraFlashActive: false,
    });
    expect(matteoPadW3).toMatchObject({
      label: 'ABILITÀ',
      subLabel: 'MARTELLO',
      isFlash: false,
    });

    const gloriaPadW3 = resolveAbilityButtonPresentation({
      characterId: 'gloria',
      unlockedAbilities: migrated.unlockedAbilityIds,
      cameraFlashActive: false,
    });
    expect(gloriaPadW3).toMatchObject({
      label: 'ABILITÀ',
      subLabel: 'BLOCCO',
      isFlash: false,
    });

    // Camera Flash still overrides World 3 gamepad label while active
    const flashOverride = resolveAbilityButtonPresentation({
      characterId: 'gloria',
      unlockedAbilities: migrated.unlockedAbilityIds,
      cameraFlashActive: true,
      cameraFlashShots: 3,
    });
    expect(flashOverride.label).toBe('FLASH!');
  });

  it('handles breaker_smash fragile block range + enemy stun and blueprint_block placement, max-1 replace, blink warning & expiry', () => {
    // 1. Matteo breaker_smash range checks
    const wall = { x: 448, y: 640, width: 32, height: 96 };
    // Facing right just in front of wall -> hits!
    expect(isBreakableBlockInSmashRange(380, 680, 1, wall)).toBe(true);
    // Too far away -> misses
    expect(isBreakableBlockInSmashRange(240, 680, 1, wall)).toBe(false);
    // Too far vertically -> misses
    expect(isBreakableBlockInSmashRange(400, 480, 1, wall)).toBe(false);
    // Facing away at distance -> misses
    expect(isBreakableBlockInSmashRange(380, 680, -1, wall)).toBe(false);

    // Enemy behavior hammer hooks stun/disarm/jam cleanly
    expect(createEnemyBehavior('charger').onHammerSmash?.(1000)?.label).toBe('STORDITO!');
    expect(createEnemyBehavior('shield_guard').onHammerSmash?.(1000)?.label).toBe('SCUDO ROTTO!');
    expect(createEnemyBehavior('turret').onHammerSmash?.(1000)?.label).toBe('STORDITA!');
    expect(createEnemyBehavior('spiky').onHammerSmash?.(1000)?.label).toBe('SBALZATO!');

    // 2. Gloria blueprint_block lifecycle (~5.5s, max 1 active, warning blink, expiry)
    expect(BLUEPRINT_BLOCK_DURATION_MS).toBe(5500);
    let state = createBlueprintBlockState();
    expect(state.active).toBe(false);

    const groundPlace = computeBlueprintBlockPlacement({
      playerX: 400,
      playerBottomY: 736,
      facing: 1,
      isGrounded: true,
      levelWidth: 6720,
      levelHeight: 864,
    });
    expect(groundPlace.x).toBeGreaterThan(400);
    expect(groundPlace.y).toBeLessThan(736);
    expect(groundPlace.width).toBe(96);
    expect(groundPlace.height).toBe(32);

    // Clamps safely within left/right level bounds
    const leftEdgePlace = computeBlueprintBlockPlacement({
      playerX: 24,
      playerBottomY: 736,
      facing: -1,
      isGrounded: true,
      levelWidth: 6720,
      levelHeight: 864,
    });
    expect(leftEdgePlace.x).toBeGreaterThanOrEqual(16);

    state = placeBlueprintBlock(1000, groundPlace);
    expect(state.active).toBe(true);
    expect(state.expiresAtMs).toBe(1000 + BLUEPRINT_BLOCK_DURATION_MS);

    // Mid-life: active, no warning blink yet
    let step = stepBlueprintBlock(state, 3500);
    expect(step.expired).toBe(false);
    expect(step.warningActive).toBe(false);
    expect(step.remainingMs).toBe(3000);

    // Final warning window (~1.6s): blinks before vanishing
    step = stepBlueprintBlock(state, 1000 + BLUEPRINT_BLOCK_DURATION_MS - BLUEPRINT_BLOCK_WARNING_MS + 100);
    expect(step.expired).toBe(false);
    expect(step.warningActive).toBe(true);

    // Re-placing replaces previous position & refreshes timer (max 1 active)
    const airPlace = computeBlueprintBlockPlacement({
      playerX: 820,
      playerBottomY: 560,
      facing: -1,
      isGrounded: false,
      levelWidth: 6720,
      levelHeight: 864,
    });
    state = placeBlueprintBlock(5200, airPlace);
    expect(state.x).toBe(airPlace.x);
    expect(state.expiresAtMs).toBe(5200 + BLUEPRINT_BLOCK_DURATION_MS);

    // Expires cleanly when duration elapses
    step = stepBlueprintBlock(state, 5200 + BLUEPRINT_BLOCK_DURATION_MS);
    expect(step.expired).toBe(true);
    expect(step.state.active).toBe(false);
  });

  it('registers World 3 HD tileset, enemy spritesheet, baked parallax chunks, and world3 audio/SFX', () => {
    expect(bootSceneSource).toContain("'assets/worlds/world3_tiles.png'");
    expect(bootSceneSource).toContain("'assets/enemies/world3_enemies.png'");
    expect(levelSceneSource).toContain('world3_level1: WORLD3_LEVEL1');
    expect(levelSceneSource).toContain('world3_level2: WORLD3_LEVEL2');
    expect(levelSceneSource).toContain("if (worldId === 3) return 'world3_tiles'");
    expect(parallaxBackdropSource).toContain('buildWorld3ConstructionParallax');

    expect(getWorldById(3)?.enemyTheme).toBe('construction_site');
    expect(resolveEnemyTextureKey(3)).toBe('world3_enemies');
    expect(resolveEnemyTextureKey(1, 'construction_site')).toBe('world3_enemies');

    // Distinct world3 music track & new SFX
    expect(resolveWorldMusicTrack(3)).toBe('world3');
    expect(MUSIC_TRACKS.world3.melody).not.toEqual(MUSIC_TRACKS.world1.melody);
    expect(MUSIC_TRACKS.world3.melody).not.toEqual(MUSIC_TRACKS.world2.melody);
    expect(MUSIC_TRACKS.world3.melody).not.toEqual(MUSIC_TRACKS.boss.melody);

    const audio = new RetroAudioSystem();
    audio.startMusic('world3');
    expect(audio.getCurrentTrack()).toBe('world3');
    expect(() => {
      audio.playBreakerSmash();
      audio.playBlueprintBlock();
    }).not.toThrow();
    audio.stopMusic();
  });

  it('validates 32x32 integrity of Levels 3-1 and 3-2, progression 3-1 -> 3-2, and 24-souvenir Memory Album catalog', () => {
    const world3 = getWorldById(3);
    expect(world3?.name).toBe('Building Our World');
    expect(world3?.levels.map((l) => l.id)).toEqual([
      'world3_level1',
      'world3_level2',
      'world3_level3',
    ]);
    expect(world3?.levels[0].implemented).toBe(true);
    expect(world3?.levels[1].implemented).toBe(true);
    expect(world3?.levels[2].implemented).toBe(true);
    expect(getNextLevelInWorld('world3_level1')?.id).toBe('world3_level2');
    expect(getNextLevelInWorld('world3_level2')?.id).toBe('world3_level3');

    // Full 32x32 structural integrity on both levels
    expect(WORLD3_LEVEL1.id).toBe('world3_level1');
    expect(WORLD3_LEVEL1.name).toBe('Blueprints & Bricks');
    assertWorldLevelIntegrity(WORLD3_LEVEL1, 3);

    expect(WORLD3_LEVEL2.id).toBe('world3_level2');
    expect(WORLD3_LEVEL2.name).toBe('Moving Day');
    assertWorldLevelIntegrity(WORLD3_LEVEL2, 3);

    // 3-1 showcases breakableBlocks + springs + crumbling platforms + timed switch
    expect((WORLD3_LEVEL1.breakableBlocks ?? []).length).toBeGreaterThanOrEqual(4);
    expect((WORLD3_LEVEL1.springPads ?? []).length).toBeGreaterThanOrEqual(2);
    expect((WORLD3_LEVEL1.crumblingPlatforms ?? []).length).toBeGreaterThanOrEqual(2);
    expect((WORLD3_LEVEL1.timedSwitches ?? []).length).toBeGreaterThanOrEqual(1);

    // 3-2 showcases P-Switches + all 3 key ? block power-ups (shield, camera_flash, star_sprint)
    expect((WORLD3_LEVEL2.timedSwitches ?? []).length).toBeGreaterThanOrEqual(2);
    const l32Rewards = new Set((WORLD3_LEVEL2.interactiveBlocks ?? []).map((b) => b.reward));
    expect(l32Rewards.has('shield')).toBe(true);
    expect(l32Rewards.has('camera_flash')).toBe(true);
    expect(l32Rewards.has('star_sprint')).toBe(true);

    // Breakable blocks & enemy patrol bounds alignment
    for (const lvl of [WORLD3_LEVEL1, WORLD3_LEVEL2]) {
      for (const b of lvl.breakableBlocks ?? []) {
        expect(b.x % TILE_SIZE).toBe(0);
        expect(b.y % TILE_SIZE).toBe(0);
        expect(b.width % TILE_SIZE).toBe(0);
        expect(b.height % TILE_SIZE).toBe(0);
      }
      for (const e of lvl.enemies) {
        expect(e.patrolMinX).toBeLessThanOrEqual(e.patrolMaxX);
        expect(e.x).toBeGreaterThanOrEqual(e.patrolMinX);
        expect(e.x).toBeLessThanOrEqual(e.patrolMaxX);
      }
    }

    // SaveSystem progression: 2-3 unlocks World 3 (3-1 + new abilities) -> 3-1 unlocks 3-2 -> 3-2 keeps World 4 locked until 3-3
    const sys = new SaveSystem(new MemoryStorage());
    sys.saveLevelCompletion({
      levelId: 'world2_level3',
      worldId: 2,
      coins: 24,
      souvenirs: ['souvenir_tuscan_farewell'],
      timeSeconds: 185,
    });
    expect(sys.loadSave().unlockedWorldIds).toContain(3);
    expect(sys.hasAbility('breaker_smash')).toBe(true);
    expect(sys.hasAbility('blueprint_block')).toBe(true);
    expect(sys.isLevelUnlocked('world3_level1')).toBe(true);
    expect(sys.isLevelUnlocked('world3_level2')).toBe(false);

    sys.saveLevelCompletion({
      levelId: 'world3_level1',
      worldId: 3,
      coins: 22,
      souvenirs: ['souvenir_house_keys', 'souvenir_first_blueprint', 'souvenir_paint_samples'],
      timeSeconds: 162,
    });
    expect(sys.isLevelUnlocked('world3_level2')).toBe(true);
    expect(sys.getFurthestUnlockedLevelId(3)).toBe('world3_level2');
    expect(sys.getGlobalFurthestUnlockedLevelId()).toBe('world3_level2');
    expect(sys.loadSave().unlockedWorldIds).not.toContain(4);

    sys.saveLevelCompletion({
      levelId: 'world3_level2',
      worldId: 3,
      coins: 25,
      souvenirs: ['souvenir_moving_boxes', 'souvenir_first_dinner_floor', 'souvenir_new_home_view'],
      timeSeconds: 174,
    });
    expect(sys.loadSave().unlockedWorldIds).not.toContain(4);

    // Souvenir catalog automatically includes all 27 unique souvenirs (9 from World 3)
    expect(SOUVENIR_CATALOG).toHaveLength(27);
    expect(getSouvenirsForWorld(3)).toHaveLength(9);
    const album = buildAlbumProgress(sys.loadSave());
    expect(album.totalSouvenirs).toBe(27);
    expect(album.worlds[2].unlockedSouvenirsCount).toBe(6);
    expect(album.worlds[2].totalSouvenirsCount).toBe(9);
  });
});

describe('Task 4.3b — World 3 Completion (Level 3-3 Home Sweet Boss, Renovation Foreman Boss & World 4 Unlock)', () => {
  it('validates 32x32 integrity, World 3 abilities showcase, 27 unique souvenirs, and boss arena for Level 3-3', () => {
    expect(WORLD3_LEVEL3.id).toBe('world3_level3');
    expect(WORLD3_LEVEL3.code).toBe('3-3');
    expect(WORLD3_LEVEL3.name).toBe('Home Sweet Boss');
    expect(WORLD3_LEVEL3.enemyTheme).toBe('construction_site');
    expect(levelSceneSource).toContain('world3_level3: WORLD3_LEVEL3');
    assertWorldLevelIntegrity(WORLD3_LEVEL3, 3);

    // Combines all World 3 & prior abilities/mechanics: breakableBlocks, springs, crumbling, P-Switches, ? power-ups
    expect((WORLD3_LEVEL3.breakableBlocks ?? []).length).toBeGreaterThanOrEqual(3);
    expect((WORLD3_LEVEL3.springPads ?? []).length).toBeGreaterThanOrEqual(2);
    expect((WORLD3_LEVEL3.crumblingPlatforms ?? []).length).toBeGreaterThanOrEqual(2);
    expect((WORLD3_LEVEL3.timedSwitches ?? []).length).toBeGreaterThanOrEqual(2);
    expect(WORLD3_LEVEL3.secretZones.length).toBeGreaterThanOrEqual(2);
    expect(WORLD3_LEVEL3.checkpoints.length).toBeGreaterThanOrEqual(2);

    const rewards = new Set((WORLD3_LEVEL3.interactiveBlocks ?? []).map((b) => b.reward));
    expect(rewards.has('shield')).toBe(true);
    expect(rewards.has('camera_flash')).toBe(true);
    expect(rewards.has('star_sprint')).toBe(true);
    expect(rewards.has('heart')).toBe(true);

    // Tile alignment for breakableBlocks, springPads, crumblingPlatforms, timedSwitches, and enemy patrol bounds
    for (const b of WORLD3_LEVEL3.breakableBlocks ?? []) {
      expect(b.x % TILE_SIZE).toBe(0);
      expect(b.y % TILE_SIZE).toBe(0);
      expect(b.width % TILE_SIZE).toBe(0);
      expect(b.height % TILE_SIZE).toBe(0);
    }
    for (const sp of WORLD3_LEVEL3.springPads ?? []) {
      expect(sp.x % TILE_SIZE).toBe(0);
      expect(sp.y % TILE_SIZE).toBe(0);
    }
    for (const cp of WORLD3_LEVEL3.crumblingPlatforms ?? []) {
      expect(cp.x % TILE_SIZE).toBe(0);
      expect(cp.y % TILE_SIZE).toBe(0);
      expect(cp.width % TILE_SIZE).toBe(0);
      expect(cp.height % TILE_SIZE).toBe(0);
    }
    for (const sw of WORLD3_LEVEL3.timedSwitches ?? []) {
      expect(sw.x % TILE_SIZE).toBe(0);
      expect(sw.y % TILE_SIZE).toBe(0);
      for (const p of sw.platforms ?? []) {
        expect(p.x % TILE_SIZE).toBe(0);
        expect(p.y % TILE_SIZE).toBe(0);
        expect(p.width % TILE_SIZE).toBe(0);
        expect(p.height % TILE_SIZE).toBe(0);
      }
    }
    for (const e of WORLD3_LEVEL3.enemies) {
      expect(e.patrolMinX).toBeLessThanOrEqual(e.patrolMaxX);
      expect(e.x).toBeGreaterThanOrEqual(e.patrolMinX);
      expect(e.x).toBeLessThanOrEqual(e.patrolMaxX);
    }

    // Boss arena & Journey Star strictly behind Boss Barrier
    expect(WORLD3_LEVEL3.boss).toBeDefined();
    const boss = WORLD3_LEVEL3.boss!;
    expect(boss.kind).toBe('renovation_foreman');
    expect(boss.maxHp).toBeGreaterThanOrEqual(6);
    expect(boss.triggerX).toBeGreaterThan(boss.arenaMinX);
    expect(boss.x).toBeGreaterThan(boss.triggerX);
    expect(boss.x).toBeLessThan(boss.arenaMaxX);
    expect(boss.barrierX).toBeGreaterThan(boss.arenaMaxX);
    expect(WORLD3_LEVEL3.journeyStar.x).toBeGreaterThan(boss.barrierX);
    expect(boss.introDialogue.some((l) => l.text.includes('[TODO_PERSONALIZE]'))).toBe(true);
    expect(boss.defeatDialogue.some((l) => l.text.includes('[TODO_PERSONALIZE]'))).toBe(true);

    // 27 total unique souvenirs in the Memory Album (9 per World 1..3)
    expect(SOUVENIR_CATALOG).toHaveLength(27);
    expect(new Set(SOUVENIR_CATALOG.map((s) => s.id)).size).toBe(27);
    expect(getSouvenirsForWorld(3)).toHaveLength(9);
  });

  it('configures the World 3 renovation_foreman boss variant and drives full 3-phase FSM cleanly', () => {
    expect(Object.keys(BOSS_VARIANTS)).toEqual(
      expect.arrayContaining(['lockdown_buffer', 'tuscan_sentinel', 'renovation_foreman']),
    );

    const foreman = getBossVariantConfig('renovation_foreman');
    const sentinel = getBossVariantConfig('tuscan_sentinel');
    expect(foreman.kind).toBe('renovation_foreman');
    expect(foreman.palette.defeatBanner).toBe('CANTIERE DOMATO!');
    expect(foreman.shields.matteoLabel).toContain('Matteo');
    expect(foreman.shields.gloriaLabel).toContain('Gloria');
    expect(foreman.shields.matteoDialogue).toContain('Martello');
    expect(foreman.shields.gloriaDialogue).toContain('Blocco Progetto');
    expect(foreman.attack.highArcVolley).toBe(true);
    expect(foreman.attack.chargeSpeeds[2]).toBeGreaterThan(sentinel.attack.chargeSpeeds[2]);

    // Walk FSM through intro -> phase 1 stomp -> phase 2 Matteo shield -> phase 3 Gloria shield -> defeat
    let fsm = createBossFsm(6);
    fsm = awakenBossFsm(fsm, 0);
    fsm = stepBossFsm(fsm, 1500).fsm;
    expect(fsm.state).toBe('patrol_cast');
    expect(fsm.phase).toBe(1);

    // 2 stomps drop HP 6 -> 4 -> enters phase 2 with Matteo's shield ('glitch_wall')
    fsm = applyBossStompHit(fsm, 2000, true).fsm;
    fsm = stepBossFsm(fsm, 2600).fsm;
    fsm = applyBossStompHit(fsm, 3000, true).fsm;
    const p2 = stepBossFsm(fsm, 3600);
    fsm = p2.fsm;
    expect(p2.action).toBe('shield_phase_started');
    expect(fsm.phase).toBe(2);
    expect(fsm.shieldKind).toBe('glitch_wall');

    // Matteo breaks shield in 1 hit -> vulnerable
    const matteoBreak = applyBossAbilityHit(fsm, 'matteo', 4000);
    expect(matteoBreak.idealMatch).toBe(true);
    expect(matteoBreak.shieldBroken).toBe(true);
    fsm = matteoBreak.fsm;
    expect(fsm.state).toBe('vulnerable');

    // 2 more stomps drop HP 4 -> 2 -> enters phase 3 with Gloria's shield ('signal_lock')
    fsm = applyBossStompHit(fsm, 4200, true).fsm;
    fsm = stepBossFsm(fsm, 4800).fsm;
    fsm = applyBossStompHit(fsm, 5200, true).fsm;
    const p3 = stepBossFsm(fsm, 5800);
    fsm = p3.fsm;
    expect(p3.action).toBe('shield_phase_started');
    expect(fsm.phase).toBe(3);
    expect(fsm.shieldKind).toBe('signal_lock');

    // Gloria breaks shield in 1 hit -> vulnerable -> final 2 stomps defeat boss
    const gloriaBreak = applyBossAbilityHit(fsm, 'gloria', 6200);
    expect(gloriaBreak.idealMatch).toBe(true);
    expect(gloriaBreak.shieldBroken).toBe(true);
    fsm = gloriaBreak.fsm;

    fsm = applyBossStompHit(fsm, 6400, true).fsm;
    fsm = stepBossFsm(fsm, 7000).fsm;
    const finalHit = applyBossStompHit(fsm, 7400, true);
    expect(finalHit.outcome).toBe('defeated');
    expect(finalHit.fsm.state).toBe('defeated');
    expect(finalHit.fsm.hp).toBe(0);
  });

  it('completes World 3 progression 3-1 -> 3-2 -> 3-3 and unlocks World 4 (Europe Adventures)', () => {
    const world3 = getWorldById(3);
    const world4 = getWorldById(4);
    expect(world3?.levels.every((l) => l.implemented)).toBe(true);
    expect(world4?.name).toBe('Europe Adventures');
    expect(getNextLevelInWorld('world3_level2')?.id).toBe('world3_level3');
    expect(getNextLevelInWorld('world3_level3')).toBeUndefined();

    const sys = new SaveSystem(new MemoryStorage());
    // Unlock World 3 via 2-3
    sys.saveLevelCompletion({
      levelId: 'world2_level3',
      worldId: 2,
      coins: 24,
      souvenirs: ['souvenir_tuscan_farewell'],
      timeSeconds: 185,
    });
    expect(sys.isLevelUnlocked('world3_level1')).toBe(true);
    expect(sys.isLevelUnlocked('world3_level2')).toBe(false);
    expect(sys.isLevelUnlocked('world3_level3')).toBe(false);

    // 3-1 -> unlocks 3-2
    sys.saveLevelCompletion({
      levelId: 'world3_level1',
      worldId: 3,
      coins: 22,
      souvenirs: ['souvenir_house_keys', 'souvenir_first_blueprint', 'souvenir_paint_samples'],
      timeSeconds: 160,
    });
    expect(sys.isLevelUnlocked('world3_level2')).toBe(true);
    expect(sys.isLevelUnlocked('world3_level3')).toBe(false);
    expect(sys.loadSave().unlockedWorldIds).not.toContain(4);

    // 3-2 -> unlocks 3-3 (World 4 still locked)
    sys.saveLevelCompletion({
      levelId: 'world3_level2',
      worldId: 3,
      coins: 25,
      souvenirs: ['souvenir_moving_boxes', 'souvenir_first_dinner_floor', 'souvenir_new_home_view'],
      timeSeconds: 170,
    });
    expect(sys.isLevelUnlocked('world3_level3')).toBe(true);
    expect(sys.getFurthestUnlockedLevelId(3)).toBe('world3_level3');
    expect(sys.getGlobalFurthestUnlockedLevelId()).toBe('world3_level3');
    expect(sys.loadSave().unlockedWorldIds).not.toContain(4);

    // 3-3 -> unlocks World 4 ("Europe Adventures") and completes all 9 World 3 souvenirs
    sys.saveLevelCompletion({
      levelId: 'world3_level3',
      worldId: 3,
      coins: 24,
      souvenirs: [
        'souvenir_final_inspection',
        'souvenir_home_blueprint',
        'souvenir_home_sweet_home',
      ],
      timeSeconds: 195,
    });
    const finalSave = sys.loadSave();
    expect(finalSave.unlockedWorldIds).toContain(4);
    expect(finalSave.levels.world3_level3.completed).toBe(true);

    const album = buildAlbumProgress(finalSave);
    expect(album.worlds[2].unlockedSouvenirsCount).toBe(9);
    expect(album.worlds[2].totalSouvenirsCount).toBe(9);
    expect(album.worlds[3].worldUnlocked).toBe(true);
  });
});
