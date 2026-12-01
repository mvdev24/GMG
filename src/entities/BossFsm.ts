import type { CharacterId } from '@/data/types';

export type BossState =
  | 'dormant'
  | 'intro'
  | 'patrol_cast'
  | 'telegraph_charge'
  | 'charging'
  | 'shielded'
  | 'vulnerable'
  | 'hurt'
  | 'defeated';

export type BossPhase = 1 | 2 | 3;
export type BossShieldKind = 'glitch_wall' | 'signal_lock';

export interface BossFsmState {
  state: BossState;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  stateEnteredAtMs: number;
  shieldKind: BossShieldKind | null;
  shieldHitsRemaining: number;
  facing: 1 | -1;
  cycleCount: number;
  nextFireAtMs: number;
}

export interface BossStepOutput {
  fsm: BossFsmState;
  action:
    | 'none'
    | 'fire_volley'
    | 'start_charge'
    | 'enter_vulnerable'
    | 'shield_overload'
    | 'resume_patrol'
    | 'shield_phase_started';
}

export interface BossStompResult {
  fsm: BossFsmState;
  outcome: 'damaged' | 'defeated' | 'bounced_off_shield' | 'hurt_player' | 'ignored';
}

export interface BossAbilityHitResult {
  fsm: BossFsmState;
  hit: boolean;
  shieldBroken: boolean;
  idealMatch: boolean;
}

const PATROL_DURATION_BY_PHASE: Record<BossPhase, number> = {
  1: 3600,
  2: 3000,
  3: 2400,
};

const FIRE_INTERVAL_BY_PHASE: Record<BossPhase, number> = {
  1: 1750,
  2: 1450,
  3: 1120,
};

const TELEGRAPH_DURATION_BY_PHASE: Record<BossPhase, number> = {
  1: 780,
  2: 660,
  3: 560,
};

const CHARGE_DURATION_MS = 980;
const HURT_DURATION_MS = 560;
const VULNERABLE_DURATION_BY_PHASE: Record<BossPhase, number> = {
  1: 3800,
  2: 3600,
  3: 3200,
};
const SHIELD_OVERLOAD_MS = 11000;
const INTRO_DURATION_MS = 1400;

/**
 * Pure helper: computes phase (1..3) from remaining HP.
 */
export function computeBossPhase(hp: number, maxHp: number): BossPhase {
  if (hp <= Math.ceil(maxHp / 3)) return 3;
  if (hp <= Math.ceil((maxHp * 2) / 3)) return 2;
  return 1;
}

/**
 * Pure helper: initializes a Boss FSM snapshot.
 */
export function createBossFsm(maxHp = 6): BossFsmState {
  return {
    state: 'dormant',
    hp: maxHp,
    maxHp,
    phase: 1,
    stateEnteredAtMs: 0,
    shieldKind: null,
    shieldHitsRemaining: 0,
    facing: -1,
    cycleCount: 0,
    nextFireAtMs: 0,
  };
}

/**
 * Pure helper: awakens a dormant boss when the player enters its arena.
 */
export function awakenBossFsm(fsm: BossFsmState, nowMs: number): BossFsmState {
  if (fsm.state !== 'dormant') return fsm;
  return {
    ...fsm,
    state: 'intro',
    stateEnteredAtMs: nowMs,
    nextFireAtMs: nowMs + INTRO_DURATION_MS + 700,
  };
}

/**
 * Pure helper: advances Boss FSM timers and emits discrete state actions.
 */
export function stepBossFsm(fsm: BossFsmState, nowMs: number): BossStepOutput {
  const elapsed = nowMs - fsm.stateEnteredAtMs;

  switch (fsm.state) {
    case 'dormant':
    case 'defeated':
      return { fsm, action: 'none' };

    case 'intro': {
      if (elapsed >= INTRO_DURATION_MS) {
        return {
          fsm: {
            ...fsm,
            state: 'patrol_cast',
            stateEnteredAtMs: nowMs,
            nextFireAtMs: nowMs + 850,
          },
          action: 'resume_patrol',
        };
      }
      return { fsm, action: 'none' };
    }

    case 'patrol_cast': {
      if (elapsed >= PATROL_DURATION_BY_PHASE[fsm.phase]) {
        return {
          fsm: {
            ...fsm,
            state: 'telegraph_charge',
            stateEnteredAtMs: nowMs,
          },
          action: 'none',
        };
      }
      if (nowMs >= fsm.nextFireAtMs) {
        return {
          fsm: {
            ...fsm,
            nextFireAtMs: nowMs + FIRE_INTERVAL_BY_PHASE[fsm.phase],
          },
          action: 'fire_volley',
        };
      }
      return { fsm, action: 'none' };
    }

    case 'telegraph_charge': {
      if (elapsed >= TELEGRAPH_DURATION_BY_PHASE[fsm.phase]) {
        return {
          fsm: {
            ...fsm,
            state: 'charging',
            stateEnteredAtMs: nowMs,
          },
          action: 'start_charge',
        };
      }
      return { fsm, action: 'none' };
    }

    case 'charging': {
      if (elapsed >= CHARGE_DURATION_MS) {
        return {
          fsm: {
            ...fsm,
            state: 'vulnerable',
            stateEnteredAtMs: nowMs,
          },
          action: 'enter_vulnerable',
        };
      }
      return { fsm, action: 'none' };
    }

    case 'shielded': {
      if (elapsed >= SHIELD_OVERLOAD_MS) {
        return {
          fsm: {
            ...fsm,
            state: 'vulnerable',
            stateEnteredAtMs: nowMs,
            shieldKind: null,
            shieldHitsRemaining: 0,
          },
          action: 'shield_overload',
        };
      }
      if (nowMs >= fsm.nextFireAtMs) {
        return {
          fsm: {
            ...fsm,
            nextFireAtMs: nowMs + FIRE_INTERVAL_BY_PHASE[fsm.phase] + 250,
          },
          action: 'fire_volley',
        };
      }
      return { fsm, action: 'none' };
    }

    case 'vulnerable': {
      if (elapsed >= VULNERABLE_DURATION_BY_PHASE[fsm.phase]) {
        return {
          fsm: {
            ...fsm,
            state: 'patrol_cast',
            stateEnteredAtMs: nowMs,
            cycleCount: fsm.cycleCount + 1,
            nextFireAtMs: nowMs + 900,
          },
          action: 'resume_patrol',
        };
      }
      return { fsm, action: 'none' };
    }

    case 'hurt': {
      if (elapsed >= HURT_DURATION_MS) {
        const nextPhase = computeBossPhase(fsm.hp, fsm.maxHp);
        if (nextPhase > fsm.phase) {
          const shieldKind: BossShieldKind =
            nextPhase === 2 ? 'glitch_wall' : 'signal_lock';
          return {
            fsm: {
              ...fsm,
              state: 'shielded',
              phase: nextPhase,
              shieldKind,
              shieldHitsRemaining: 2,
              stateEnteredAtMs: nowMs,
              nextFireAtMs: nowMs + 1350,
            },
            action: 'shield_phase_started',
          };
        }
        return {
          fsm: {
            ...fsm,
            state: 'patrol_cast',
            phase: nextPhase,
            stateEnteredAtMs: nowMs,
            nextFireAtMs: nowMs + 950,
          },
          action: 'resume_patrol',
        };
      }
      return { fsm, action: 'none' };
    }
  }
}

/**
 * Pure helper: resolves a player collision / stomp attempt on the Boss.
 */
export function applyBossStompHit(
  fsm: BossFsmState,
  nowMs: number,
  isStomp: boolean,
): BossStompResult {
  if (
    fsm.state === 'dormant' ||
    fsm.state === 'intro' ||
    fsm.state === 'hurt' ||
    fsm.state === 'defeated'
  ) {
    return { fsm, outcome: 'ignored' };
  }

  if (fsm.state === 'shielded') {
    if (isStomp) {
      return { fsm, outcome: 'bounced_off_shield' };
    }
    return { fsm, outcome: 'hurt_player' };
  }

  if (fsm.state === 'charging' && !isStomp) {
    return { fsm, outcome: 'hurt_player' };
  }

  if (isStomp && fsm.state !== 'charging') {
    const nextHp = Math.max(0, fsm.hp - 1);
    if (nextHp <= 0) {
      return {
        fsm: {
          ...fsm,
          hp: 0,
          state: 'defeated',
          shieldKind: null,
          shieldHitsRemaining: 0,
          stateEnteredAtMs: nowMs,
        },
        outcome: 'defeated',
      };
    }
    return {
      fsm: {
        ...fsm,
        hp: nextHp,
        state: 'hurt',
        stateEnteredAtMs: nowMs,
      },
      outcome: 'damaged',
    };
  }

  return { fsm, outcome: 'hurt_player' };
}

/**
 * Pure helper: resolves Matteo/Gloria `[E]` ability pulse against an active Boss shield.
 */
export function applyBossAbilityHit(
  fsm: BossFsmState,
  characterId: CharacterId,
  nowMs: number,
): BossAbilityHitResult {
  if (fsm.state !== 'shielded' || !fsm.shieldKind) {
    return { fsm, hit: false, shieldBroken: false, idealMatch: false };
  }

  const idealMatch =
    (fsm.shieldKind === 'glitch_wall' && characterId === 'matteo') ||
    (fsm.shieldKind === 'signal_lock' && characterId === 'gloria');

  const damage = idealMatch ? 2 : 1;
  const remaining = Math.max(0, fsm.shieldHitsRemaining - damage);

  if (remaining <= 0) {
    return {
      fsm: {
        ...fsm,
        state: 'vulnerable',
        shieldKind: null,
        shieldHitsRemaining: 0,
        stateEnteredAtMs: nowMs,
      },
      hit: true,
      shieldBroken: true,
      idealMatch,
    };
  }

  return {
    fsm: {
      ...fsm,
      shieldHitsRemaining: remaining,
    },
    hit: true,
    shieldBroken: false,
    idealMatch,
  };
}
