import type Phaser from 'phaser';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const RENDER_SCALE = 2; // Internal Full-HD 1920x1080 Retina backbuffer
export const TILE_SIZE = 32;

export const PHYSICS = {
  GRAVITY_Y: 1840,
  COYOTE_TIME_MS: 105,
  JUMP_BUFFER_MS: 120,
  JUMP_CUT_MULTIPLIER: 0.5,
  FALL_GRAVITY_MULTIPLIER: 1.38,
  APEX_VELOCITY_THRESHOLD: 90,
  APEX_GRAVITY_MULTIPLIER: 0.78,
  MAX_FALL_SPEED: 920,
  GROUND_ACCEL: 3600,
  GROUND_DECEL: 3800,
  AIR_ACCEL: 2450,
  AIR_DECEL: 1350,
  STOMP_BOUNCE_VELOCITY: -510,
  HURT_INVULN_MS: 1300,
  MAX_HP: 3,
} as const;

export const SCENES = {
  BOOT: 'BootScene',
  TITLE: 'TitleScene',
  WORLD_MAP: 'WorldMapScene',
  MEMORY_ALBUM: 'MemoryAlbumScene',
  LEVEL: 'LevelScene',
  UI: 'UIScene',
  VICTORY: 'VictoryCutsceneScene',
} as const;

/**
 * Centers and zooms a non-scrolling scene camera so logical 960x540 coordinates
 * render into the crisp 1920x1080 Retina canvas.
 */
export function setupHdCamera(scene: Phaser.Scene): void {
  scene.cameras.main.setZoom(RENDER_SCALE);
  scene.cameras.main.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
}

/**
 * Computes the origin offset for a parallax layer with scrollFactor `sf` so that
 * on the zoomed HD camera (`RENDER_SCALE = 2`) its top-left aligns with logical (0, 0).
 */
export function computeParallaxOffset(
  scrollFactor: number,
  renderScale: number = RENDER_SCALE,
): { x: number; y: number } {
  const baseX = (GAME_WIDTH * (renderScale - 1)) / 2;
  const baseY = (GAME_HEIGHT * (renderScale - 1)) / 2;
  return {
    x: baseX * (1 - scrollFactor),
    y: baseY * (1 - scrollFactor),
  };
}

export interface ParallaxChunkSlice {
  startX: number;
  width: number;
}

/**
 * Pure helper: splits a wide parallax layer `[minX, maxX]` into GPU-safe horizontal slices
 * (`<= maxChunkWidth`) so baked RenderTextures stay well below iOS Safari WebGL texture limits.
 */
export function computeParallaxChunks(
  minX: number,
  maxX: number,
  maxChunkWidth = 1024,
): ParallaxChunkSlice[] {
  const safeMaxChunk = Math.max(64, Math.floor(maxChunkWidth));
  const totalWidth = Math.max(1, Math.ceil(maxX - minX));
  const chunks: ParallaxChunkSlice[] = [];
  let cursor = Math.floor(minX);
  const end = cursor + totalWidth;

  while (cursor < end) {
    const width = Math.min(safeMaxChunk, end - cursor);
    chunks.push({ startX: cursor, width });
    cursor += width;
  }
  return chunks;
}

/**
 * Helper for crisp high-DPI UI & dialogue typography on 960x540 HD canvas.
 */
export function uiTextStyle(
  overrides: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, sans-serif',
    resolution: 2,
    ...overrides,
  };
}

/**
 * Pure platformer helper: checks whether a jump can use Coyote Time.
 */
export function isWithinCoyoteTime(
  isGrounded: boolean,
  timeSinceGroundedMs: number,
  coyoteWindowMs: number = PHYSICS.COYOTE_TIME_MS,
): boolean {
  return isGrounded || timeSinceGroundedMs <= coyoteWindowMs;
}

/**
 * Pure platformer helper: checks whether a buffered jump press is still valid.
 */
export function isWithinJumpBuffer(
  timeSinceJumpPressedMs: number,
  bufferWindowMs: number = PHYSICS.JUMP_BUFFER_MS,
): boolean {
  return timeSinceJumpPressedMs >= 0 && timeSinceJumpPressedMs <= bufferWindowMs;
}

/**
 * Pure platformer helper: returns gravity multiplier for crisp 16-bit jump arcs.
 */
export function computeGravityMultiplier(velocityY: number, isJumpHeld: boolean): number {
  if (Math.abs(velocityY) <= PHYSICS.APEX_VELOCITY_THRESHOLD) {
    return PHYSICS.APEX_GRAVITY_MULTIPLIER;
  }
  if (velocityY > 0) {
    return PHYSICS.FALL_GRAVITY_MULTIPLIER;
  }
  if (!isJumpHeld && velocityY < 0) {
    return 1.6;
  }
  return 1.0;
}
