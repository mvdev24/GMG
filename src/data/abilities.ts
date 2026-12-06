import type { AbilityDefinition, AbilityId, CharacterId } from './types';

export const DOUBLE_JUMP_VELOCITY = -635;
export const TACTICAL_MAP_DURATION_MS = 3000;
export const TACTICAL_MAP_SLOW_FACTOR = 0.52;
export const TACTICAL_MAP_RADIUS = 560;

export const ABILITIES: Record<AbilityId, AbilityDefinition> = {
  explorer_pulse: {
    id: 'explorer_pulse',
    characterId: 'matteo',
    name: 'Impulso Esploratore',
    shortLabel: '[E] Esplora',
    description: 'Rivela passaggi segreti, muri incrinati e blocchi nascosti nelle vicinanze.',
    unlockWorldId: 1,
    kind: 'active',
    accentColor: '#48a89f',
    accentHex: 0x48a89f,
  },
  strategic_connection: {
    id: 'strategic_connection',
    characterId: 'gloria',
    name: 'Connessione Strategica',
    shortLabel: '[E] Strategia',
    description: 'Attiva terminali e ponti, devia proiettili vicini e manda in jam le torrette.',
    unlockWorldId: 1,
    kind: 'active',
    accentColor: '#f57693',
    accentHex: 0xf57693,
  },
  double_jump: {
    id: 'double_jump',
    characterId: 'matteo',
    name: 'Doppio Salto',
    shortLabel: '✦ Doppio Salto',
    description: 'Un secondo salto a mezz’aria con scia di vento per raggiungere colline e segreti.',
    unlockWorldId: 2,
    kind: 'passive',
    accentColor: '#7bf1e8',
    accentHex: 0x7bf1e8,
  },
  tactical_map: {
    id: 'tactical_map',
    characterId: 'gloria',
    name: 'Mappa Tattica',
    shortLabel: '✦ Mappa Tattica',
    description:
      'Attivabile con [E]: per 3s rallenta nemici/proiettili vicini ed evidenzia traiettorie, trappole e blocchi segreti.',
    unlockWorldId: 2,
    kind: 'active',
    accentColor: '#ffd166',
    accentHex: 0xffd166,
    durationMs: TACTICAL_MAP_DURATION_MS,
  },
};

export const ABILITY_LIST: readonly AbilityDefinition[] = Object.values(ABILITIES);

export function isValidAbilityId(value: unknown): value is AbilityId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ABILITIES, value);
}

/**
 * Restituisce tutte le abilità garantite dai mondi sbloccati.
 * Mondo 1 mantiene sempre le abilità base; Mondo 2 aggiunge Doppio Salto e Mappa Tattica.
 */
export function getAbilitiesUnlockedForWorlds(unlockedWorldIds: readonly number[]): AbilityId[] {
  const maxUnlockedWorld = unlockedWorldIds.reduce((max, id) => Math.max(max, id), 1);
  const worldSet = new Set<number>([1, ...unlockedWorldIds]);
  return ABILITY_LIST.filter(
    (ab) => worldSet.has(ab.unlockWorldId) || ab.unlockWorldId <= maxUnlockedWorld,
  ).map((ab) => ab.id);
}

/**
 * Restituisce le abilità che si sbloccano specificamente raggiungendo `worldId`.
 */
export function getNewlyUnlockedAbilitiesForWorld(worldId: number): AbilityDefinition[] {
  return ABILITY_LIST.filter((ab) => ab.unlockWorldId === worldId);
}

export function hasAbility(
  unlockedAbilityIds: readonly AbilityId[],
  abilityId: AbilityId,
): boolean {
  return unlockedAbilityIds.includes(abilityId);
}

export function getCharacterAbilities(
  characterId: CharacterId,
  unlockedAbilityIds: readonly AbilityId[],
): AbilityDefinition[] {
  const set = new Set(unlockedAbilityIds);
  return ABILITY_LIST.filter((ab) => ab.characterId === characterId && set.has(ab.id));
}

export function formatCharacterHudAbilityHint(
  characterId: CharacterId,
  unlockedAbilityIds: readonly AbilityId[],
): string {
  if (characterId === 'matteo') {
    return hasAbility(unlockedAbilityIds, 'double_jump')
      ? '[E] Esplora · ✦ Doppio Salto'
      : '[E] Esplora';
  }
  return hasAbility(unlockedAbilityIds, 'tactical_map')
    ? '[E] Strategia + Mappa'
    : '[E] Strategia';
}

export interface DoubleJumpCheckParams {
  characterId: CharacterId;
  hasDoubleJump: boolean;
  isGrounded: boolean;
  canCoyoteJump: boolean;
  airJumpsRemaining: number;
  hasBufferedJump: boolean;
}

/**
 * Helper puro per la logica del Doppio Salto di Matteo:
 * - richiede Matteo + abilità `double_jump` sbloccata
 * - rispetta Coyote Time (se `canCoyoteJump` è true, si usa il salto base e NON si consuma il doppio salto)
 * - rispetta Jump Buffer (`hasBufferedJump`)
 * - richiede almeno 1 salto aereo disponibile (`airJumpsRemaining > 0`)
 */
export function canPerformDoubleJump(params: DoubleJumpCheckParams): boolean {
  if (params.characterId !== 'matteo') return false;
  if (!params.hasDoubleJump) return false;
  if (params.isGrounded || params.canCoyoteJump) return false;
  if (params.airJumpsRemaining <= 0) return false;
  return params.hasBufferedJump;
}

/**
 * Helper puro per la Mappa Tattica di Gloria:
 * restituisce il fattore di rallentamento (0.52) per nemici/proiettili entro `radiusPx`
 * durante la finestra attiva di 3 secondi, altrimenti `1.0`.
 */
export function computeTacticalTimeScale(
  nowMs: number,
  tacticalUntilMs: number,
  distPx: number,
  radiusPx: number = TACTICAL_MAP_RADIUS,
): number {
  if (nowMs >= tacticalUntilMs) return 1.0;
  if (distPx > radiusPx) return 1.0;
  return TACTICAL_MAP_SLOW_FACTOR;
}
