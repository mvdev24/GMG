import { describe, expect, it } from 'vitest';
import {
  computeGravityMultiplier,
  computeParallaxOffset,
  GAME_HEIGHT,
  GAME_WIDTH,
  isWithinCoyoteTime,
  isWithinJumpBuffer,
  PHYSICS,
  TILE_SIZE,
} from '@/core/Constants';
import { CHARACTERS, getOtherCharacter } from '@/data/characters';
import { WORLD1_LEVEL1 } from '@/data/levels/world1_level1';
import { WORLD1_LEVEL2 } from '@/data/levels/world1_level2';
import { WORLD1_LEVEL3 } from '@/data/levels/world1_level3';
import type { LevelDefinition } from '@/data/types';
import { WORLDS, getNextLevelInWorld, getWorldById } from '@/data/worlds';
import {
  applyBossAbilityHit,
  applyBossStompHit,
  awakenBossFsm,
  computeBossPhase,
  createBossFsm,
  stepBossFsm,
} from '@/entities/BossFsm';
import {
  computeThrowArcVelocity,
  nextShellStateOnPlayerHit,
} from '@/entities/EnemyBehaviors';
import bootSceneSource from '@/scenes/BootScene.ts?raw';
import levelSceneSource from '@/scenes/LevelScene.ts?raw';
import { MemoryStorage, SaveSystem } from '@/systems/SaveSystem';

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
    expect(bootSceneSource).toContain("'/assets/worlds/world1_tiles.png'");
    expect(bootSceneSource).toContain("'/assets/objects/collectibles.png'");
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
