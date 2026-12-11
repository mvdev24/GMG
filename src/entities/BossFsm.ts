import type { BossKind, CharacterId } from '@/data/types';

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

export interface BossVariantConfig {
  kind: BossKind;
  palette: {
    auraColor: number;
    barrierFill: number;
    barrierStroke: number;
    introTint: number;
    chargeTint: number;
    chargeFlashAltTint: number;
    chargeLabelColor: string;
    defeatBanner: string;
  };
  shields: {
    matteoLabel: string;
    matteoDialogue: string;
    matteoBrokenText: string;
    gloriaLabel: string;
    gloriaDialogue: string;
    gloriaBrokenText: string;
  };
  attack: {
    patrolSpeeds: [number, number, number];
    chargeSpeeds: [number, number, number];
    arcVx: number;
    arcVy: number;
    phase3SpreadVx: [number, number];
    phase3SpreadVy: [number, number];
    linearVx: number;
    linearPhase3Vx: number;
    /** Adds an extra high-arc boulder/orb volley tailored for Double Jump & Tactical Map */
    highArcVolley: boolean;
  };
}

export const BOSS_VARIANTS: Record<BossKind, BossVariantConfig> = {
  lockdown_buffer: {
    kind: 'lockdown_buffer',
    palette: {
      auraColor: 0xff3b7f,
      barrierFill: 0xff3b7f,
      barrierStroke: 0xff85b3,
      introTint: 0xc8a8ff,
      chargeTint: 0xff5e7e,
      chargeFlashAltTint: 0xffe066,
      chargeLabelColor: '#ff5c8a',
      defeatBanner: 'BLACKOUT SUPERATO!',
    },
    shields: {
      matteoLabel: 'Muro Glitch: usa Matteo [E]',
      matteoDialogue:
        'Ha alzato un Muro di Glitch! Avvicinati con Matteo e premi [E] per spaccarlo!',
      matteoBrokenText: 'MURO INFRANTO!',
      gloriaLabel: 'Blocco Segnale: usa Gloria [E]',
      gloriaDialogue:
        'Sta bloccando il segnale! Usa Connessione Strategica di Gloria [TAB -> E] per craccarlo!',
      gloriaBrokenText: 'SEGNALE CRACCATO!',
    },
    attack: {
      patrolSpeeds: [0.95, 1.25, 1.55],
      chargeSpeeds: [295, 335, 380],
      arcVx: 220,
      arcVy: -340,
      phase3SpreadVx: [185, 285],
      phase3SpreadVy: [-370, -320],
      linearVx: 265,
      linearPhase3Vx: 290,
      highArcVolley: false,
    },
  },
  tuscan_sentinel: {
    kind: 'tuscan_sentinel',
    palette: {
      auraColor: 0xffb347,
      barrierFill: 0xd96b38,
      barrierStroke: 0xffd166,
      introTint: 0xffe29a,
      chargeTint: 0xff8844,
      chargeFlashAltTint: 0xffd166,
      chargeLabelColor: '#ffd166',
      defeatBanner: 'SENTINELLA SUPERATA!',
    },
    shields: {
      matteoLabel: 'Scudo di Pietra: usa Matteo [E]',
      matteoDialogue:
        'Ha chiuso la corazza di pietra! Sfrutta il Doppio Salto con Matteo e premi [E] per incrinarla!',
      matteoBrokenText: 'PIETRA INFRANTA!',
      gloriaLabel: 'Sigillo del Tramonto: usa Gloria [E]',
      gloriaDialogue:
        'Attiva il Sigillo Solare! Usa la Mappa Tattica di Gloria [TAB -> E] per rallentarlo e romperlo!',
      gloriaBrokenText: 'SIGILLO SCIOLTO!',
    },
    attack: {
      patrolSpeeds: [1.05, 1.35, 1.65],
      chargeSpeeds: [315, 360, 410],
      arcVx: 245,
      arcVy: -420,
      phase3SpreadVx: [195, 315],
      phase3SpreadVy: [-450, -370],
      linearVx: 305,
      linearPhase3Vx: 340,
      highArcVolley: true,
    },
  },
  renovation_foreman: {
    kind: 'renovation_foreman',
    palette: {
      auraColor: 0xff9f43,
      barrierFill: 0xff9f43,
      barrierStroke: 0x48c6ff,
      introTint: 0xffe082,
      chargeTint: 0xff6b2b,
      chargeFlashAltTint: 0x48c6ff,
      chargeLabelColor: '#ff9f43',
      defeatBanner: 'CANTIERE DOMATO!',
    },
    shields: {
      matteoLabel: 'Muro di Mattoni: usa Matteo [E]',
      matteoDialogue:
        'Ha alzato un muro di mattoni blindato! Avvicinati con Matteo e spaccalo col Martello da Cantiere [E]!',
      matteoBrokenText: 'MATTONI FRANTUMATI!',
      gloriaLabel: 'Progetto Impazzito: usa Gloria [E]',
      gloriaDialogue:
        'Ha bloccato il cantiere col suo scudo blueprint! Usa Gloria [TAB -> E] per craccarlo e piazzare un Blocco Progetto!',
      gloriaBrokenText: 'PROGETTO SISTEMATO!',
    },
    attack: {
      patrolSpeeds: [1.1, 1.4, 1.7],
      chargeSpeeds: [330, 380, 430],
      arcVx: 255,
      arcVy: -410,
      phase3SpreadVx: [200, 325],
      phase3SpreadVy: [-440, -360],
      linearVx: 315,
      linearPhase3Vx: 355,
      highArcVolley: true,
    },
  },
};

export function getBossVariantConfig(kind: BossKind): BossVariantConfig {
  return BOSS_VARIANTS[kind];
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
