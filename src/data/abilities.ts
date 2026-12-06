import type { AbilityDefinition, AbilityId, CharacterId } from './types';

export const DOUBLE_JUMP_VELOCITY = -635;
export const TACTICAL_MAP_DURATION_MS = 3000;
export const TACTICAL_MAP_SLOW_FACTOR = 0.52;
export const TACTICAL_MAP_RADIUS = 560;

export const BREAKER_SMASH_RANGE_X = 116;
export const BREAKER_SMASH_MAX_DELTA_Y = 88;
export const BREAKER_SMASH_ENEMY_RADIUS = 136;
export const BREAKER_SMASH_STUN_MS = 1800;

export const BLUEPRINT_BLOCK_DURATION_MS = 5500;
export const BLUEPRINT_BLOCK_WARNING_MS = 1600;
export const BLUEPRINT_BLOCK_WIDTH = 96;
export const BLUEPRINT_BLOCK_HEIGHT = 32;
export const BLUEPRINT_BLOCK_OFFSET_X = 64;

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
  breaker_smash: {
    id: 'breaker_smash',
    characterId: 'matteo',
    name: 'Martello da Cantiere',
    shortLabel: '[E] Martello',
    description:
      'Potenzia [E]: spacca blocchi e muri di mattoni fragili con detriti e sbalza/stordisce eventuali nemici vicini.',
    unlockWorldId: 3,
    kind: 'active',
    accentColor: '#ff9f43',
    accentHex: 0xff9f43,
  },
  blueprint_block: {
    id: 'blueprint_block',
    characterId: 'gloria',
    name: 'Blocco Progetto',
    shortLabel: '[E] Blocco',
    description:
      'Con [E] lontano da un terminale piazza davanti a sé una piattaforma blueprint temporanea (5.5s, max 1 attiva).',
    unlockWorldId: 3,
    kind: 'active',
    accentColor: '#48c6ff',
    accentHex: 0x48c6ff,
    durationMs: BLUEPRINT_BLOCK_DURATION_MS,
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
    const hasBreaker = hasAbility(unlockedAbilityIds, 'breaker_smash');
    const hasDoubleJump = hasAbility(unlockedAbilityIds, 'double_jump');
    if (hasBreaker && hasDoubleJump) {
      return '[E] Martello · ✦ Doppio Salto';
    }
    if (hasBreaker) {
      return '[E] Esplora + Martello';
    }
    return hasDoubleJump ? '[E] Esplora · ✦ Doppio Salto' : '[E] Esplora';
  }

  const hasBlueprint = hasAbility(unlockedAbilityIds, 'blueprint_block');
  const hasTactical = hasAbility(unlockedAbilityIds, 'tactical_map');
  if (hasBlueprint && hasTactical) {
    return '[E] Mappa + Blocco';
  }
  if (hasBlueprint) {
    return '[E] Strategia + Blocco';
  }
  return hasTactical ? '[E] Strategia + Mappa' : '[E] Strategia';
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

/**
 * Helper puro per il Martello da Cantiere di Matteo (`breaker_smash`):
 * verifica se un blocco/muro fragile è entro il raggio del colpo (davanti a Matteo o adiacente).
 */
export function isBreakableBlockInSmashRange(
  playerX: number,
  playerY: number,
  facing: 1 | -1,
  block: { x: number; y: number; width: number; height: number },
  rangeX: number = BREAKER_SMASH_RANGE_X,
  maxDeltaY: number = BREAKER_SMASH_MAX_DELTA_Y,
): boolean {
  const nearestX = Math.max(block.x, Math.min(playerX, block.x + block.width));
  const nearestY = Math.max(block.y, Math.min(playerY, block.y + block.height));
  const dx = nearestX - playerX;
  const dy = Math.abs(nearestY - playerY);
  if (dy > maxDeltaY) return false;
  // Generoso di fronte (fino a rangeX) + piccolo margine ravvicinato se appoggiato al muro
  const directedDx = dx * facing;
  return directedDx >= -32 && directedDx <= rangeX;
}

export interface BlueprintBlockPlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BlueprintBlockState extends BlueprintBlockPlacement {
  active: boolean;
  placedAtMs: number;
  expiresAtMs: number;
  durationMs: number;
}

export function createBlueprintBlockState(): BlueprintBlockState {
  return {
    active: false,
    x: 0,
    y: 0,
    width: BLUEPRINT_BLOCK_WIDTH,
    height: BLUEPRINT_BLOCK_HEIGHT,
    placedAtMs: 0,
    expiresAtMs: 0,
    durationMs: BLUEPRINT_BLOCK_DURATION_MS,
  };
}

/**
 * Calcola la posizione sicura del Blocco Progetto di Gloria davanti a lei.
 * - A terra: gradino rialzato comodo da saltare subito per raggiungere tetti o scavalcare trappole.
 * - A mezz'aria: appoggio diretto appena sotto/davanti ai piedi per continuare il percorso in volo.
 */
export function computeBlueprintBlockPlacement(params: {
  playerX: number;
  playerBottomY: number;
  facing: 1 | -1;
  isGrounded?: boolean;
  levelWidth: number;
  levelHeight: number;
  width?: number;
  height?: number;
}): BlueprintBlockPlacement {
  const width = params.width ?? BLUEPRINT_BLOCK_WIDTH;
  const height = params.height ?? BLUEPRINT_BLOCK_HEIGHT;
  const isGrounded = params.isGrounded ?? true;
  const rawCenterX = params.playerX + params.facing * BLUEPRINT_BLOCK_OFFSET_X;
  const rawX = Math.round((rawCenterX - width / 2) / 8) * 8;
  const x = Math.max(16, Math.min(params.levelWidth - width - 16, rawX));

  const verticalOffset = isGrounded ? -44 : -4;
  const rawY = Math.round((params.playerBottomY + verticalOffset) / 8) * 8;
  const y = Math.max(64, Math.min(params.levelHeight - height - 32, rawY));

  return { x, y, width, height };
}

/**
 * Piazza (o sostituisce, garantendo max 1 attivo) il Blocco Progetto temporaneo di Gloria.
 */
export function placeBlueprintBlock(
  nowMs: number,
  placement: BlueprintBlockPlacement,
  durationMs: number = BLUEPRINT_BLOCK_DURATION_MS,
): BlueprintBlockState {
  return {
    active: true,
    x: placement.x,
    y: placement.y,
    width: placement.width,
    height: placement.height,
    placedAtMs: nowMs,
    expiresAtMs: nowMs + durationMs,
    durationMs,
  };
}

export function stepBlueprintBlock(
  state: BlueprintBlockState,
  nowMs: number,
): {
  state: BlueprintBlockState;
  remainingMs: number;
  warningActive: boolean;
  expired: boolean;
} {
  if (!state.active) {
    return { state, remainingMs: 0, warningActive: false, expired: false };
  }
  const remainingMs = Math.max(0, state.expiresAtMs - nowMs);
  if (remainingMs <= 0) {
    return {
      state: { ...state, active: false },
      remainingMs: 0,
      warningActive: false,
      expired: true,
    };
  }
  return {
    state,
    remainingMs,
    warningActive: remainingMs <= BLUEPRINT_BLOCK_WARNING_MS,
    expired: false,
  };
}
