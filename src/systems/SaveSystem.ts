import {
  getAbilitiesUnlockedForWorlds,
  hasAbility as hasAbilityInList,
  isValidAbilityId,
} from '@/data/abilities';
import type { AbilityId, CharacterId, GameSaveData, LevelSaveRecord } from '@/data/types';
import { getWorldById, WORLDS } from '@/data/worlds';

export const SAVE_STORAGE_KEY = 'our_journey_save_v1';
export const CURRENT_SAVE_VERSION = 3;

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
    version: CURRENT_SAVE_VERSION,
    lastPlayedCharacter: 'matteo',
    unlockedWorldIds: [1],
    unlockedAbilityIds: getAbilitiesUnlockedForWorlds([1]),
    levels: {},
    relaxMode: false,
  };
}

function mergeUnlockedAbilities(
  unlockedWorldIds: readonly number[],
  existingAbilities?: unknown,
): AbilityId[] {
  const fromWorlds = getAbilitiesUnlockedForWorlds(unlockedWorldIds);
  const validStored = Array.isArray(existingAbilities)
    ? existingAbilities.filter(isValidAbilityId)
    : [];
  return Array.from(new Set<AbilityId>([...fromWorlds, ...validStored]));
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
      const unlockedWorldIds =
        Array.isArray(parsed.unlockedWorldIds) && parsed.unlockedWorldIds.length > 0
          ? Array.from(
              new Set(
                [1, ...parsed.unlockedWorldIds.filter((id): id is number => typeof id === 'number')],
              ),
            ).sort((a, b) => a - b)
          : [1];
      const unlockedAbilityIds = mergeUnlockedAbilities(
        unlockedWorldIds,
        parsed.unlockedAbilityIds,
      );
      const migrated: GameSaveData = {
        version: CURRENT_SAVE_VERSION,
        lastPlayedCharacter:
          parsed.lastPlayedCharacter === 'gloria' ? 'gloria' : 'matteo',
        unlockedWorldIds,
        unlockedAbilityIds,
        levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
        // v3: Modalità Relax opzionale (retrocompatibile: i salvataggi v1/v2 ripartono con `false`)
        relaxMode: parsed.relaxMode === true,
      };
      const storedAbilityCount = Array.isArray(parsed.unlockedAbilityIds)
        ? parsed.unlockedAbilityIds.length
        : -1;
      // Persist silent migration from v1/v2 (or newly added world abilities / relaxMode) once safely
      if (
        parsed.version !== CURRENT_SAVE_VERSION ||
        !Array.isArray(parsed.unlockedAbilityIds) ||
        unlockedAbilityIds.length !== storedAbilityCount ||
        typeof parsed.relaxMode !== 'boolean'
      ) {
        this.persist(migrated);
      }
      return migrated;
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

  isRelaxMode(): boolean {
    return this.loadSave().relaxMode;
  }

  setRelaxMode(enabled: boolean): GameSaveData {
    const save = this.loadSave();
    save.relaxMode = enabled;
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
      save.unlockedWorldIds.sort((a, b) => a - b);
    }

    // Sincronizza le abilità sbloccate con i mondi sbloccati
    save.unlockedAbilityIds = mergeUnlockedAbilities(
      save.unlockedWorldIds,
      save.unlockedAbilityIds,
    );

    if (input.characterId) {
      save.lastPlayedCharacter = input.characterId;
    }

    this.persist(save);
    return save;
  }

  getUnlockedAbilities(): AbilityId[] {
    return this.loadSave().unlockedAbilityIds;
  }

  hasAbility(abilityId: AbilityId): boolean {
    return hasAbilityInList(this.loadSave().unlockedAbilityIds, abilityId);
  }

  unlockAbility(abilityId: AbilityId): GameSaveData {
    const save = this.loadSave();
    if (!save.unlockedAbilityIds.includes(abilityId)) {
      save.unlockedAbilityIds.push(abilityId);
      this.persist(save);
    }
    return save;
  }

  getGlobalFurthestUnlockedLevelId(): string {
    const save = this.loadSave();
    let chosen = 'world1_level1';
    for (const world of WORLDS) {
      const worldUnlocked =
        world.unlockedByDefault || save.unlockedWorldIds.includes(world.id);
      if (!worldUnlocked) continue;
      for (const lvl of world.levels) {
        if (lvl.implemented && this.isLevelUnlocked(lvl.id)) {
          chosen = lvl.id;
        }
      }
    }
    return chosen;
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
