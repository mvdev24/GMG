import type { LevelDefinition, LevelSaveRecord } from '@/data/types';

export const COIN_MEDAL_THRESHOLD = 0.8;

export interface LevelMedalsInput {
  completed: boolean;
  coins: number;
  totalCoins: number;
  souvenirsCollected: number;
  totalSouvenirs: number;
}

export interface LevelMedals {
  /** ★ Livello completato (Journey Star recuperata). */
  completed: boolean;
  /** ◈ Tutti i Souvenir del livello raccolti. */
  allSouvenirs: boolean;
  /** ● Almeno l'80% delle monete del livello raccolte. */
  highCoins: boolean;
  /** Numero di medaglie ottenute (0..3). */
  earnedCount: number;
  /** Rapporto monete raccolte / totali (0..1+). */
  coinRatio: number;
}

export function computeLevelMedals(input: LevelMedalsInput): LevelMedals {
  const completed = Boolean(input.completed);
  const totalSouvenirs = Math.max(0, input.totalSouvenirs);
  const allSouvenirs =
    totalSouvenirs > 0 ? input.souvenirsCollected >= totalSouvenirs : completed;
  const totalCoins = Math.max(0, input.totalCoins);
  const coinRatio = totalCoins > 0 ? input.coins / totalCoins : completed ? 1 : 0;
  // Confronto intero esatto per >= 80% (4/5), senza imprecisioni in virgola mobile
  const highCoins =
    totalCoins > 0 ? input.coins * 5 >= totalCoins * 4 : completed;

  const earnedCount = (completed ? 1 : 0) + (allSouvenirs ? 1 : 0) + (highCoins ? 1 : 0);

  return {
    completed,
    allSouvenirs,
    highCoins,
    earnedCount,
    coinRatio,
  };
}

export function countLevelTotals(level: LevelDefinition): {
  totalCoins: number;
  totalSouvenirs: number;
} {
  let totalCoins = 0;
  let totalSouvenirs = 0;
  for (const c of level.collectibles) {
    if (c.kind === 'coin') totalCoins++;
    else if (c.kind === 'souvenir') totalSouvenirs++;
  }
  return { totalCoins, totalSouvenirs };
}

export function computeLevelMedalsFromRecord(
  level: LevelDefinition,
  record?: LevelSaveRecord,
): LevelMedals {
  const { totalCoins, totalSouvenirs } = countLevelTotals(level);
  return computeLevelMedals({
    completed: Boolean(record?.completed),
    coins: record?.bestCoins ?? 0,
    totalCoins,
    souvenirsCollected: record?.souvenirs.length ?? 0,
    totalSouvenirs,
  });
}
