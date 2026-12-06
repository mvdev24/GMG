import type Phaser from 'phaser';
import { TILE_SIZE } from '@/core/Constants';
import type { LevelDefinition } from '@/data/types';
import type { Player } from '@/entities/Player';
import type { AtmosphereSystem } from './AtmosphereSystem';

export const HALF_TILE = TILE_SIZE / 2;
/** world*_tiles.png, collectibles.png e environmental_mechanics.png sono 64x64 HD -> 32x32 logici. */
export const HD_TILE_SCALE = 0.5;

/** Contesto condiviso dai controller estratti da `LevelScene` (GP-4). */
export interface LevelControllerContext {
  readonly scene: Phaser.Scene;
  readonly atmosphere: AtmosphereSystem;
  readonly levelDef: LevelDefinition;
  readonly tilesetKey: string;
  getPlayer(): Player;
  addCoins(amount: number): void;
  spawnFloatingText(x: number, y: number, label: string, color: string): void;
  emitHudState(): void;
}
