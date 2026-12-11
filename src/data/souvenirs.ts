import { WORLD1_LEVEL1 } from '@/data/levels/world1_level1';
import { WORLD1_LEVEL2 } from '@/data/levels/world1_level2';
import { WORLD1_LEVEL3 } from '@/data/levels/world1_level3';
import { WORLD2_LEVEL1 } from '@/data/levels/world2_level1';
import { WORLD2_LEVEL2 } from '@/data/levels/world2_level2';
import { WORLD2_LEVEL3 } from '@/data/levels/world2_level3';
import { WORLD3_LEVEL1 } from '@/data/levels/world3_level1';
import { WORLD3_LEVEL2 } from '@/data/levels/world3_level2';
import { WORLD3_LEVEL3 } from '@/data/levels/world3_level3';
import type { GameSaveData, LevelDefinition } from '@/data/types';
import { getWorldById, WORLDS } from '@/data/worlds';
import {
  computeLevelMedalsFromRecord,
  countLevelTotals,
  type LevelMedals,
} from '@/systems/LevelMedals';

export interface SouvenirBadgeMeta {
  /** Simbolo compatto mostrato nella Polaroid e nei chip */
  symbol: string;
  /** Etichetta breve tematica della foto ricordo */
  tag: string;
  /** Frame del ritratto in `portraits.png` (0..5 Matteo, 6..11 Gloria) */
  portraitFrame: number;
  /** Colore accento CSS */
  accentColor: string;
  /** Colore accento esadecimale Phaser */
  accentHex: number;
}

export interface SouvenirCatalogEntry {
  id: string;
  worldId: number;
  worldName: string;
  levelId: string;
  levelCode: string;
  levelName: string;
  /** Indice progressivo nel mondo (1..N) */
  orderInWorld: number;
  /** Indice progressivo nel livello (1..3) */
  orderInLevel: number;
  title: string;
  description: string;
  /** Indizio mostrato finché il Souvenir è bloccato */
  lockedHint: string;
  badge: SouvenirBadgeMeta;
}

export interface SouvenirEntryWithStatus extends SouvenirCatalogEntry {
  unlocked: boolean;
}

export interface AlbumLevelProgress {
  levelId: string;
  code: string;
  name: string;
  implemented: boolean;
  completed: boolean;
  bestCoins: number;
  totalCoins: number;
  souvenirsCollected: number;
  totalSouvenirs: number;
  bestTimeSeconds: number | null;
  medals: LevelMedals;
}

export interface AlbumWorldProgress {
  worldId: number;
  worldName: string;
  italianSubtitle: string;
  themeSummary: string;
  accentColor: string;
  accentHex: number;
  worldUnlocked: boolean;
  implemented: boolean;
  souvenirs: SouvenirEntryWithStatus[];
  unlockedSouvenirsCount: number;
  totalSouvenirsCount: number;
  levels: AlbumLevelProgress[];
  earnedMedals: number;
  totalMedals: number;
  earnedStars: number;
  totalStars: number;
}

export interface AlbumGlobalProgress {
  totalStars: number;
  totalPossibleStars: number;
  totalCoins: number;
  unlockedSouvenirs: number;
  totalSouvenirs: number;
  earnedMedals: number;
  totalMedals: number;
  completionPercent: number;
  worlds: AlbumWorldProgress[];
}

/**
 * Elenco ordinato di tutti i livelli attualmente registrati nel gioco.
 * Aggiungendo i livelli dei Mondi 3–8 qui, l'Album dei Ricordi li include automaticamente.
 */
export const REGISTERED_LEVELS: readonly LevelDefinition[] = [
  WORLD1_LEVEL1,
  WORLD1_LEVEL2,
  WORLD1_LEVEL3,
  WORLD2_LEVEL1,
  WORLD2_LEVEL2,
  WORLD2_LEVEL3,
  WORLD3_LEVEL1,
  WORLD3_LEVEL2,
  WORLD3_LEVEL3,
];

export const REGISTERED_LEVELS_BY_ID: Readonly<Record<string, LevelDefinition>> =
  Object.fromEntries(REGISTERED_LEVELS.map((lvl) => [lvl.id, lvl]));

/**
 * Metadati visivi opzionali per singolo Souvenir (fallback automatico per Mondi 3–8).
 */
const SOUVENIR_BADGE_OVERRIDES: Readonly<Record<string, SouvenirBadgeMeta>> = {
  // Mondo 1 · The Beginning
  souvenir_streaming: {
    symbol: '♫',
    tag: 'SERATA STREAMING',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ff70a6',
    accentHex: 0xff70a6,
  },
  souvenir_message: {
    symbol: '✉',
    tag: 'PRIMO MESSAGGIO',
    portraitFrame: 1, // Matteo happy
    accentColor: '#49e2ff',
    accentHex: 0x49e2ff,
  },
  souvenir_calendar: {
    symbol: '★',
    tag: 'CONTO ALLA ROVESCIA',
    portraitFrame: 4, // Matteo determined
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
  souvenir_watchlist: {
    symbol: '▶',
    tag: 'MARATONA SERIE',
    portraitFrame: 6, // Gloria neutral/focused
    accentColor: '#ff70a6',
    accentHex: 0xff70a6,
  },
  souvenir_videocall: {
    symbol: '✆',
    tag: 'NOTTE IN CHIAMATA',
    portraitFrame: 1, // Matteo happy
    accentColor: '#49e2ff',
    accentHex: 0x49e2ff,
  },
  souvenir_popcorn_midnight: {
    symbol: '✦',
    tag: 'SNACK DI MEZZANOTTE',
    portraitFrame: 9, // Gloria ironic
    accentColor: '#ffb84d',
    accentHex: 0xffb84d,
  },
  souvenir_window_dawn: {
    symbol: '☀',
    tag: 'ALBA ALLA FINESTRA',
    portraitFrame: 0, // Matteo neutral
    accentColor: '#7bf1e8',
    accentHex: 0x7bf1e8,
  },
  souvenir_jacket_keys: {
    symbol: '🗝',
    tag: 'PRONTI A USCIRE',
    portraitFrame: 10, // Gloria determined
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
  souvenir_first_hug: {
    symbol: '♥',
    tag: 'PRIMO INCONTRO',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ff85b3',
    accentHex: 0xff85b3,
  },

  // Mondo 2 · The First Escape (Toscana)
  souvenir_tuscany_road: {
    symbol: '➤',
    tag: 'VIAGGIO IN AUTO',
    portraitFrame: 4, // Matteo determined
    accentColor: '#ffb84d',
    accentHex: 0xffb84d,
  },
  souvenir_tuscany_cypress: {
    symbol: '❖',
    tag: 'VIALE DI CIPRESSI',
    portraitFrame: 1, // Matteo happy
    accentColor: '#7bf1a8',
    accentHex: 0x7bf1a8,
  },
  souvenir_tuscany_dinner: {
    symbol: '✧',
    tag: 'CENA SULLE COLLINE',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
  souvenir_borgo_alley: {
    symbol: '◈',
    tag: 'VICOLO AL TRAMONTO',
    portraitFrame: 10, // Gloria determined
    accentColor: '#ff9f43',
    accentHex: 0xff9f43,
  },
  souvenir_borgo_belltower: {
    symbol: '♜',
    tag: 'PIAZZA & CAMPANILE',
    portraitFrame: 1, // Matteo happy
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
  souvenir_borgo_sunset: {
    symbol: '☀',
    tag: 'TETTI DI TERRACOTTA',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ff8a5b',
    accentHex: 0xff8a5b,
  },
  souvenir_cypress_ridge: {
    symbol: '⛰',
    tag: 'CRINALE DORATO',
    portraitFrame: 4, // Matteo determined
    accentColor: '#ffb84d',
    accentHex: 0xffb84d,
  },
  souvenir_tuscan_tower: {
    symbol: '⚑',
    tag: 'TORRE SUL CRINALE',
    portraitFrame: 10, // Gloria determined
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
  souvenir_tuscan_farewell: {
    symbol: '♥',
    tag: 'SALUTO ALLA TOSCANA',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ff96ae',
    accentHex: 0xff96ae,
  },

  // Mondo 3 · Building Our World (Casa & Ristrutturazione)
  souvenir_house_keys: {
    symbol: '🗝',
    tag: 'CHIAVI DI CASA',
    portraitFrame: 1, // Matteo happy
    accentColor: '#ff9f43',
    accentHex: 0xff9f43,
  },
  souvenir_first_blueprint: {
    symbol: '❖',
    tag: 'PLANIMETRIA',
    portraitFrame: 10, // Gloria determined
    accentColor: '#48c6ff',
    accentHex: 0x48c6ff,
  },
  souvenir_paint_samples: {
    symbol: '✦',
    tag: 'COLORI DI CASA',
    portraitFrame: 9, // Gloria ironic
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
  souvenir_moving_boxes: {
    symbol: '▤',
    tag: 'TRASLOCO',
    portraitFrame: 4, // Matteo determined
    accentColor: '#ff9f43',
    accentHex: 0xff9f43,
  },
  souvenir_first_dinner_floor: {
    symbol: '♥',
    tag: 'PRIMA CENA',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ff85b3',
    accentHex: 0xff85b3,
  },
  souvenir_new_home_view: {
    symbol: '☀',
    tag: 'CASA NUOVA',
    portraitFrame: 1, // Matteo happy
    accentColor: '#7bf1e8',
    accentHex: 0x7bf1e8,
  },
  souvenir_final_inspection: {
    symbol: '⚒',
    tag: 'SOPRALLUOGO',
    portraitFrame: 4, // Matteo determined
    accentColor: '#ff9f43',
    accentHex: 0xff9f43,
  },
  souvenir_home_blueprint: {
    symbol: '◈',
    tag: 'PROGETTO FINITO',
    portraitFrame: 10, // Gloria determined
    accentColor: '#48c6ff',
    accentHex: 0x48c6ff,
  },
  souvenir_home_sweet_home: {
    symbol: '♥',
    tag: 'CASA DOLCE CASA',
    portraitFrame: 7, // Gloria happy
    accentColor: '#ffd166',
    accentHex: 0xffd166,
  },
};

function resolveDefaultBadge(worldId: number, orderInWorld: number): SouvenirBadgeMeta {
  const world = getWorldById(worldId);
  const accentColor = world?.palette.accent ?? '#ffd166';
  const accentHex = world?.palette.nodeColor ?? 0xffd166;
  return {
    symbol: '◈',
    tag: `RICORDO #${orderInWorld}`,
    portraitFrame: orderInWorld % 2 === 1 ? 1 : 7,
    accentColor,
    accentHex,
  };
}

/**
 * Estrae in modo deterministico e data-driven il catalogo Souvenir da un elenco di livelli.
 */
export function extractSouvenirCatalog(
  levels: readonly LevelDefinition[] = REGISTERED_LEVELS,
): SouvenirCatalogEntry[] {
  const entries: SouvenirCatalogEntry[] = [];
  const worldCounters = new Map<number, number>();

  for (const level of levels) {
    const world = getWorldById(level.worldId);
    const worldName = world?.name ?? `World ${level.worldId}`;
    let orderInLevel = 0;

    for (const collectible of level.collectibles) {
      if (collectible.kind !== 'souvenir') continue;
      orderInLevel += 1;
      const orderInWorld = (worldCounters.get(level.worldId) ?? 0) + 1;
      worldCounters.set(level.worldId, orderInWorld);

      const badge =
        SOUVENIR_BADGE_OVERRIDES[collectible.id] ??
        resolveDefaultBadge(level.worldId, orderInWorld);

      entries.push({
        id: collectible.id,
        worldId: level.worldId,
        worldName,
        levelId: level.id,
        levelCode: level.code,
        levelName: level.name,
        orderInWorld,
        orderInLevel,
        title: collectible.title?.trim() || `Souvenir ${level.code} #${orderInLevel}`,
        description:
          collectible.description?.trim() ||
          '[TODO_PERSONALIZE] Ricordo speciale da completare.',
        lockedHint: `Nascosto in ${level.code} · ${level.name}`,
        badge,
      });
    }
  }

  return entries;
}

export const SOUVENIR_CATALOG: readonly SouvenirCatalogEntry[] =
  extractSouvenirCatalog(REGISTERED_LEVELS);

export function getSouvenirsForWorld(
  worldId: number,
  catalog: readonly SouvenirCatalogEntry[] = SOUVENIR_CATALOG,
): SouvenirCatalogEntry[] {
  return catalog.filter((entry) => entry.worldId === worldId);
}

export function getSouvenirById(
  souvenirId: string,
  catalog: readonly SouvenirCatalogEntry[] = SOUVENIR_CATALOG,
): SouvenirCatalogEntry | undefined {
  return catalog.find((entry) => entry.id === souvenirId);
}

/**
 * Calcola lo stato completo dell'Album dei Ricordi a partire dal salvataggio `GameSaveData`:
 * - Souvenir sbloccati vs bloccati per ogni mondo
 * - Medaglie di livello (`computeLevelMedalsFromRecord`) e contatori globali
 */
export function buildAlbumProgress(
  save: GameSaveData,
  levels: readonly LevelDefinition[] = REGISTERED_LEVELS,
): AlbumGlobalProgress {
  const catalog = extractSouvenirCatalog(levels);
  const levelById = new Map<string, LevelDefinition>(levels.map((l) => [l.id, l]));

  const collectedSet = new Set<string>();
  for (const rec of Object.values(save.levels)) {
    for (const souvenirId of rec.souvenirs ?? []) {
      collectedSet.add(souvenirId);
    }
  }

  let totalStars = 0;
  let totalPossibleStars = 0;
  let totalCoins = 0;
  let unlockedSouvenirs = 0;
  let totalSouvenirs = 0;
  let earnedMedals = 0;
  let totalMedals = 0;

  const worlds: AlbumWorldProgress[] = WORLDS.map((world) => {
    const worldUnlocked =
      world.unlockedByDefault || save.unlockedWorldIds.includes(world.id);
    const implemented = world.levels.some((l) => l.implemented);

    const worldSouvenirs: SouvenirEntryWithStatus[] = catalog
      .filter((entry) => entry.worldId === world.id)
      .map((entry) => ({
        ...entry,
        unlocked: collectedSet.has(entry.id),
      }));

    const unlockedSouvenirsCount = worldSouvenirs.filter((s) => s.unlocked).length;
    const totalSouvenirsCount = worldSouvenirs.length;

    let worldEarnedMedals = 0;
    let worldTotalMedals = 0;
    let worldEarnedStars = 0;
    let worldTotalStars = 0;

    const levelProgressList: AlbumLevelProgress[] = world.levels.map((lvlSummary) => {
      const def = levelById.get(lvlSummary.id);
      const record = save.levels[lvlSummary.id];
      const totals = def
        ? countLevelTotals(def)
        : { totalCoins: 0, totalSouvenirs: 0 };
      const medals: LevelMedals = def
        ? computeLevelMedalsFromRecord(def, record)
        : {
            completed: false,
            allSouvenirs: false,
            highCoins: false,
            earnedCount: 0,
            coinRatio: 0,
          };

      if (lvlSummary.implemented) {
        worldTotalStars += 1;
        worldTotalMedals += 3;
        if (record?.completed) {
          worldEarnedStars += Math.max(1, record.stars || 0);
        }
        worldEarnedMedals += medals.earnedCount;
        totalCoins += record?.bestCoins ?? 0;
      }

      return {
        levelId: lvlSummary.id,
        code: lvlSummary.code,
        name: lvlSummary.name,
        implemented: lvlSummary.implemented,
        completed: Boolean(record?.completed),
        bestCoins: record?.bestCoins ?? 0,
        totalCoins: totals.totalCoins,
        souvenirsCollected: record?.souvenirs?.length ?? 0,
        totalSouvenirs: totals.totalSouvenirs,
        bestTimeSeconds: record?.bestTimeSeconds ?? null,
        medals,
      };
    });

    totalStars += worldEarnedStars;
    totalPossibleStars += worldTotalStars;
    unlockedSouvenirs += unlockedSouvenirsCount;
    totalSouvenirs += totalSouvenirsCount;
    earnedMedals += worldEarnedMedals;
    totalMedals += worldTotalMedals;

    return {
      worldId: world.id,
      worldName: world.name,
      italianSubtitle: world.italianSubtitle,
      themeSummary: world.themeSummary,
      accentColor: world.palette.accent,
      accentHex: world.palette.nodeColor,
      worldUnlocked,
      implemented,
      souvenirs: worldSouvenirs,
      unlockedSouvenirsCount,
      totalSouvenirsCount,
      levels: levelProgressList,
      earnedMedals: worldEarnedMedals,
      totalMedals: worldTotalMedals,
      earnedStars: worldEarnedStars,
      totalStars: worldTotalStars,
    };
  });

  const completionPercent =
    totalSouvenirs > 0 ? Math.round((unlockedSouvenirs / totalSouvenirs) * 100) : 0;

  return {
    totalStars,
    totalPossibleStars,
    totalCoins,
    unlockedSouvenirs,
    totalSouvenirs,
    earnedMedals,
    totalMedals,
    completionPercent,
    worlds,
  };
}
