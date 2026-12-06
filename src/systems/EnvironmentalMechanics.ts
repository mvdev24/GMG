export const DEFAULT_SPRING_BOOST_VELOCITY = -900;
export const DEFAULT_CRUMBLE_SHAKE_MS = 550;
export const DEFAULT_CRUMBLE_RESPAWN_MS = 3200;
export const DEFAULT_TIMED_SWITCH_DURATION_MS = 6000;
export const TIMED_SWITCH_WARNING_MS = 2000;
export const TIMED_SWITCH_TICK_INTERVAL_MS = 400;

// ---------------------------------------------------------------------------
// Crumbling Platform Pure State Machine
// ---------------------------------------------------------------------------
export type CrumblePhase = 'solid' | 'shaking' | 'collapsed';

export interface CrumblingPlatformState {
  phase: CrumblePhase;
  phaseUntilMs: number;
  shakeMs: number;
  respawnMs: number;
}

export interface CrumbleStepResult {
  state: CrumblingPlatformState;
  event: 'none' | 'collapsed' | 'respawned';
}

export function createCrumblingPlatformState(
  shakeMs = DEFAULT_CRUMBLE_SHAKE_MS,
  respawnMs = DEFAULT_CRUMBLE_RESPAWN_MS,
): CrumblingPlatformState {
  return {
    phase: 'solid',
    phaseUntilMs: 0,
    shakeMs,
    respawnMs,
  };
}

export function triggerCrumble(
  state: CrumblingPlatformState,
  nowMs: number,
): { state: CrumblingPlatformState; started: boolean } {
  if (state.phase !== 'solid') {
    return { state, started: false };
  }
  return {
    state: {
      ...state,
      phase: 'shaking',
      phaseUntilMs: nowMs + state.shakeMs,
    },
    started: true,
  };
}

export function stepCrumblingPlatform(
  state: CrumblingPlatformState,
  nowMs: number,
): CrumbleStepResult {
  if (state.phase === 'shaking' && nowMs >= state.phaseUntilMs) {
    return {
      state: {
        ...state,
        phase: 'collapsed',
        phaseUntilMs: nowMs + state.respawnMs,
      },
      event: 'collapsed',
    };
  }

  if (state.phase === 'collapsed' && nowMs >= state.phaseUntilMs) {
    return {
      state: {
        ...state,
        phase: 'solid',
        phaseUntilMs: 0,
      },
      event: 'respawned',
    };
  }

  return { state, event: 'none' };
}

// ---------------------------------------------------------------------------
// Timed Switch (P-Switch) Pure State Machine
// ---------------------------------------------------------------------------
export interface TimedSwitchState {
  active: boolean;
  durationMs: number;
  activatedAtMs: number;
  expiresAtMs: number;
  lastTickBucket: number;
}

export interface TimedSwitchStepResult {
  state: TimedSwitchState;
  remainingMs: number;
  warningActive: boolean;
  shouldPlayTick: boolean;
  expired: boolean;
}

export function createTimedSwitchState(
  durationMs = DEFAULT_TIMED_SWITCH_DURATION_MS,
): TimedSwitchState {
  return {
    active: false,
    durationMs,
    activatedAtMs: 0,
    expiresAtMs: 0,
    lastTickBucket: -1,
  };
}

export function activateTimedSwitch(
  state: TimedSwitchState,
  nowMs: number,
): { state: TimedSwitchState; activated: boolean } {
  if (state.active) {
    return { state, activated: false };
  }
  return {
    state: {
      ...state,
      active: true,
      activatedAtMs: nowMs,
      expiresAtMs: nowMs + state.durationMs,
      lastTickBucket: -1,
    },
    activated: true,
  };
}

export function stepTimedSwitch(
  state: TimedSwitchState,
  nowMs: number,
): TimedSwitchStepResult {
  if (!state.active) {
    return {
      state,
      remainingMs: 0,
      warningActive: false,
      shouldPlayTick: false,
      expired: false,
    };
  }

  const remainingMs = Math.max(0, state.expiresAtMs - nowMs);
  if (remainingMs <= 0) {
    return {
      state: {
        ...state,
        active: false,
        lastTickBucket: -1,
      },
      remainingMs: 0,
      warningActive: false,
      shouldPlayTick: false,
      expired: true,
    };
  }

  const warningActive = remainingMs <= TIMED_SWITCH_WARNING_MS;
  let shouldPlayTick = false;
  let nextBucket = state.lastTickBucket;

  if (warningActive) {
    // Emits discrete warning ticks across the final 2 seconds (e.g. 5 ticks at 400ms steps)
    const elapsedWarning = TIMED_SWITCH_WARNING_MS - remainingMs;
    const bucket = Math.floor(elapsedWarning / TIMED_SWITCH_TICK_INTERVAL_MS);
    if (bucket !== state.lastTickBucket) {
      shouldPlayTick = true;
      nextBucket = bucket;
    }
  }

  return {
    state: nextBucket === state.lastTickBucket ? state : { ...state, lastTickBucket: nextBucket },
    remainingMs,
    warningActive,
    shouldPlayTick,
    expired: false,
  };
}
