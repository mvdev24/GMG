import type { CharacterId, GameSaveData, LevelSaveRecord } from '@/data/types';
import { getWorldById, WORLDS } from '@/data/worlds';

export const SAVE_STORAGE_KEY = 'our_journey_save_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }
}

export interface SaveCompletionInput {
  levelId: string;
  worldId: number;
  coins: number;
  souvenirs: string[];
  timeSeconds: number;
  characterId?: CharacterId;
}

function createDefaultSave(): GameSaveData {
  return {
    version: 1,
    lastPlayedCharacter: 'matteo',
    unlockedWorldIds: [1],
    levels: {},
  };
}

function resolveDefaultStorage(): StorageLike {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Fallback to memory storage in restricted environments
  }
  return new MemoryStorage();
}

export class SaveSystem {
  private storage: StorageLike;

  constructor(storage?: StorageLike) {
    this.storage = storage ?? resolveDefaultStorage();
  }

  loadSave(): GameSaveData {
    try {
      const raw = this.storage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<GameSaveData>;
      return {
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        lastPlayedCharacter:
          parsed.lastPlayedCharacter === 'gloria' ? 'gloria' : 'matteo',
        unlockedWorldIds: Array.isArray(parsed.unlockedWorldIds) && parsed.unlockedWorldIds.length > 0
          ? Array.from(new Set([1, ...parsed.unlockedWorldIds]))
          : [1],
        levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      };
    } catch {
      return createDefaultSave();
    }
  }

  private persist(data: GameSaveData): void {
    try {
      this.storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  saveCharacterPreference(characterId: CharacterId): GameSaveData {
    const save = this.loadSave();
    save.lastPlayedCharacter = characterId;
    this.persist(save);
    return save;
  }

  saveLevelCompletion(input: SaveCompletionInput): GameSaveData {
    const save = this.loadSave();
    const existing: LevelSaveRecord | undefined = save.levels[input.levelId];

    const mergedSouvenirs = Array.from(
      new Set([...(existing?.souvenirs ?? []), ...input.souvenirs]),
    );
    const bestCoins = Math.max(existing?.bestCoins ?? 0, input.coins);
    const bestTimeSeconds =
      existing?.bestTimeSeconds != null
        ? Math.min(existing.bestTimeSeconds, input.timeSeconds)
        : input.timeSeconds;

    save.levels[input.levelId] = {
      completed: true,
      stars: Math.max(existing?.stars ?? 0, 1),
      bestCoins,
      souvenirs: mergedSouvenirs,
      bestTimeSeconds,
    };

    const currentWorld = getWorldById(input.worldId);
    const isFinalLevelOfWorld = currentWorld
      ? currentWorld.levels[currentWorld.levels.length - 1]?.id === input.levelId
      : true;

    const nextWorldId = input.worldId + 1;
    if (
      isFinalLevelOfWorld &&
      nextWorldId <= WORLDS.length &&
      !save.unlockedWorldIds.includes(nextWorldId)
    ) {
      save.unlockedWorldIds.push(nextWorldId);
    }

    if (input.characterId) {
      save.lastPlayedCharacter = input.characterId;
    }

    this.persist(save);
    return save;
  }

  isLevelUnlocked(levelId: string): boolean {
    if (levelId === 'world1_level1') return true;
    const save = this.loadSave();

    for (const world of WORLDS) {
      const idx = world.levels.findIndex((lvl) => lvl.id === levelId);
      if (idx === -1) continue;

      const worldUnlocked =
        world.unlockedByDefault || save.unlockedWorldIds.includes(world.id);
      if (!worldUnlocked) return false;
      if (idx === 0) return true;

      const prevLevel = world.levels[idx - 1];
      return Boolean(prevLevel && save.levels[prevLevel.id]?.completed);
    }

    const match = /^world(\d+)_/.exec(levelId);
    if (!match) return false;
    const worldId = Number(match[1]);
    return save.unlockedWorldIds.includes(worldId);
  }

  getFurthestUnlockedLevelId(worldId = 1): string {
    const world = getWorldById(worldId);
    if (!world || world.levels.length === 0) return 'world1_level1';
    const implemented = world.levels.filter((l) => l.implemented);
    if (implemented.length === 0) return world.levels[0].id;

    let chosen = implemented[0].id;
    for (const lvl of implemented) {
      if (this.isLevelUnlocked(lvl.id)) {
        chosen = lvl.id;
      }
    }
    return chosen;
  }

  getTotalStars(): number {
    const save = this.loadSave();
    return Object.values(save.levels).reduce((acc, rec) => acc + (rec.stars || 0), 0);
  }

  getTotalCoins(): number {
    const save = this.loadSave();
    return Object.values(save.levels).reduce((acc, rec) => acc + (rec.bestCoins || 0), 0);
  }

  getCollectedSouvenirs(): string[] {
    const save = this.loadSave();
    const all = new Set<string>();
    for (const rec of Object.values(save.levels)) {
      for (const s of rec.souvenirs ?? []) {
        all.add(s);
      }
    }
    return Array.from(all);
  }

  resetSave(): GameSaveData {
    this.storage.removeItem(SAVE_STORAGE_KEY);
    return createDefaultSave();
  }
}

export const saveSystem = new SaveSystem();
