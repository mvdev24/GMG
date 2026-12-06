import { PHYSICS } from '@/core/Constants';

export const STANDARD_MAX_HP = PHYSICS.MAX_HP;
export const RELAX_MAX_HP = 5;

export function getMaxHpForMode(relaxMode: boolean): number {
  return relaxMode ? RELAX_MAX_HP : STANDARD_MAX_HP;
}

/**
 * Adatta gli HP correnti al cambio di `maxHp` (es. attivando/disattivando Modalità Relax in pausa):
 * - Attivando Relax (`3 -> 5`): aggiunge subito i cuori bonus (+2) fino al nuovo massimo.
 * - Disattivando Relax (`5 -> 3`): limita gli HP al nuovo massimo (`Math.min(hp, 3)`).
 */
export function adaptHpToMaxHp(currentHp: number, prevMaxHp: number, nextMaxHp: number): number {
  if (nextMaxHp > prevMaxHp) {
    return Math.min(nextMaxHp, Math.max(1, currentHp) + (nextMaxHp - prevMaxHp));
  }
  return Math.max(1, Math.min(nextMaxHp, currentHp));
}

export interface PitFallOutcome {
  nextHp: number;
  tookDamage: boolean;
  resetHp: boolean;
}

/**
 * Risolve una caduta nel burrone:
 * - In Modalità Relax (`relaxMode: true`): nessuna perdita di HP, respawn indolore al checkpoint.
 * - In Modalità Standard: -1 HP; se arriva a 0 HP, respawn al checkpoint con cuori ripristinati.
 */
export function resolvePitFallOutcome(currentHp: number, relaxMode: boolean): PitFallOutcome {
  if (relaxMode) {
    return {
      nextHp: currentHp,
      tookDamage: false,
      resetHp: false,
    };
  }
  const nextHp = Math.max(0, currentHp - 1);
  return {
    nextHp,
    tookDamage: true,
    resetHp: nextHp <= 0,
  };
}
