import type { PowerUpStatusPayload } from '@/core/EventBus';

export const CAMERA_FLASH_DURATION_MS = 12000;
export const CAMERA_FLASH_MAX_SHOTS = 5;
export const CAMERA_FLASH_RANGE_X = 240;
export const CAMERA_FLASH_HALF_HEIGHT = 68;

export const STAR_SPRINT_DURATION_MS = 7000;
export const STAR_SPRINT_SPEED_MULTIPLIER = 1.2;

export interface CameraFlashState {
  activeUntilMs: number;
  shotsRemaining: number;
  maxShots: number;
  durationMs: number;
}

export interface StarSprintState {
  activeUntilMs: number;
  durationMs: number;
}

export interface FlashZone {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  facing: 1 | -1;
}

export type PowerUpHudStatus = PowerUpStatusPayload;

export function createCameraFlashState(): CameraFlashState {
  return {
    activeUntilMs: 0,
    shotsRemaining: 0,
    maxShots: CAMERA_FLASH_MAX_SHOTS,
    durationMs: CAMERA_FLASH_DURATION_MS,
  };
}

export function grantCameraFlash(
  nowMs: number,
  durationMs = CAMERA_FLASH_DURATION_MS,
  maxShots = CAMERA_FLASH_MAX_SHOTS,
): CameraFlashState {
  return {
    activeUntilMs: nowMs + durationMs,
    shotsRemaining: maxShots,
    maxShots,
    durationMs,
  };
}

export function isCameraFlashActive(state: CameraFlashState, nowMs: number): boolean {
  return state.shotsRemaining > 0 && nowMs < state.activeUntilMs;
}

export function consumeCameraFlashShot(
  state: CameraFlashState,
  nowMs: number,
): { state: CameraFlashState; fired: boolean; depleted: boolean } {
  if (!isCameraFlashActive(state, nowMs)) {
    return {
      state:
        state.shotsRemaining > 0 && nowMs >= state.activeUntilMs
          ? { ...state, shotsRemaining: 0 }
          : state,
      fired: false,
      depleted: false,
    };
  }

  const nextShots = Math.max(0, state.shotsRemaining - 1);
  const depleted = nextShots === 0;
  return {
    state: {
      ...state,
      shotsRemaining: nextShots,
      activeUntilMs: depleted ? nowMs : state.activeUntilMs,
    },
    fired: true,
    depleted,
  };
}

export function computeCameraFlashZone(
  originX: number,
  originY: number,
  facing: 1 | -1,
  rangeX = CAMERA_FLASH_RANGE_X,
  halfHeight = CAMERA_FLASH_HALF_HEIGHT,
): FlashZone {
  const startOffset = 10;
  const x1 = originX + facing * startOffset;
  const x2 = originX + facing * (startOffset + rangeX);
  return {
    minX: Math.min(x1, x2),
    maxX: Math.max(x1, x2),
    minY: originY - halfHeight,
    maxY: originY + halfHeight,
    facing,
  };
}

export function isPointInFlashZone(x: number, y: number, zone: FlashZone): boolean {
  return x >= zone.minX && x <= zone.maxX && y >= zone.minY && y <= zone.maxY;
}

export function createStarSprintState(): StarSprintState {
  return {
    activeUntilMs: 0,
    durationMs: STAR_SPRINT_DURATION_MS,
  };
}

export function grantStarSprint(
  nowMs: number,
  durationMs = STAR_SPRINT_DURATION_MS,
): StarSprintState {
  return {
    activeUntilMs: nowMs + durationMs,
    durationMs,
  };
}

export function isStarSprintActive(state: StarSprintState, nowMs: number): boolean {
  return nowMs < state.activeUntilMs;
}

export function computeStarSprintSpeed(
  baseSpeed: number,
  starActive: boolean,
  multiplier = STAR_SPRINT_SPEED_MULTIPLIER,
): number {
  return starActive ? Math.round(baseSpeed * multiplier) : baseSpeed;
}

const STAR_AURA_PALETTE = [
  0xffd84a, // Oro caldo
  0xfff2a0, // Crema luminosa
  0xff8fd6, // Rosa iridescente
  0x7bf1e8, // Turchese cristallo
] as const;

export function computeStarAuraColor(nowMs: number): number {
  const idx = Math.abs(Math.floor(nowMs / 110)) % STAR_AURA_PALETTE.length;
  return STAR_AURA_PALETTE[idx];
}

export function computePowerUpHudStatus(
  cameraFlash: CameraFlashState,
  starSprint: StarSprintState,
  nowMs: number,
): PowerUpHudStatus {
  const flashActive = isCameraFlashActive(cameraFlash, nowMs);
  const starActive = isStarSprintActive(starSprint, nowMs);
  return {
    cameraFlash: {
      active: flashActive,
      remainingMs: flashActive ? Math.max(0, cameraFlash.activeUntilMs - nowMs) : 0,
      totalMs: cameraFlash.durationMs,
      shotsRemaining: flashActive ? cameraFlash.shotsRemaining : 0,
      maxShots: cameraFlash.maxShots,
    },
    starSprint: {
      active: starActive,
      remainingMs: starActive ? Math.max(0, starSprint.activeUntilMs - nowMs) : 0,
      totalMs: starSprint.durationMs,
    },
  };
}
