import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PHYSICS, RENDER_SCALE } from '@/core/Constants';
import { BootScene } from '@/scenes/BootScene';
import { LevelScene } from '@/scenes/LevelScene';
import { TitleScene } from '@/scenes/TitleScene';
import { UIScene } from '@/scenes/UIScene';
import { VictoryCutsceneScene } from '@/scenes/VictoryCutsceneScene';
import { WorldMapScene } from '@/scenes/WorldMapScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: '#0b0917',
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 4,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: PHYSICS.GRAVITY_Y },
      debug: false,
    },
  },
  scene: [
    BootScene,
    TitleScene,
    WorldMapScene,
    LevelScene,
    UIScene,
    VictoryCutsceneScene,
  ],
};

new Phaser.Game(config);
