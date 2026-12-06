import '@/styles/mobile.css';
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PHYSICS, RENDER_SCALE } from '@/core/Constants';
import { BootScene } from '@/scenes/BootScene';
import { LevelScene } from '@/scenes/LevelScene';
import { MemoryAlbumScene } from '@/scenes/MemoryAlbumScene';
import { TitleScene } from '@/scenes/TitleScene';
import { UIScene } from '@/scenes/UIScene';
import { VictoryCutsceneScene } from '@/scenes/VictoryCutsceneScene';
import { WorldMapScene } from '@/scenes/WorldMapScene';
import { MobileGamepad } from '@/systems/MobileGamepad';
import { detectTouchDevice, ViewportLayoutManager } from '@/systems/ViewportLayout';

const isTouchDevice = detectTouchDevice();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: '#0b0917',
  pixelArt: false,
  antialias: !isTouchDevice,
  roundPixels: false,
  render: {
    powerPreference: 'high-performance',
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    expandParent: false,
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
    MemoryAlbumScene,
    LevelScene,
    UIScene,
    VictoryCutsceneScene,
  ],
};

const game = new Phaser.Game(config);

const shellEl = document.getElementById('app-shell');
const containerEl = document.getElementById('game-container');

if (shellEl && containerEl) {
  const viewportLayout = new ViewportLayoutManager({
    shellEl,
    containerEl,
    game,
    isTouchDevice,
  });

  const mobileGamepad = new MobileGamepad({
    shellEl,
    isTouchDevice,
    onVisibilityChange: (visible) => {
      viewportLayout.setGamepadVisible(visible);
    },
  });

  game.events.once(Phaser.Core.Events.READY, () => {
    viewportLayout.setGamepadVisible(mobileGamepad.getVisible());
    viewportLayout.refresh();
  });

  game.events.once(Phaser.Core.Events.DESTROY, () => {
    mobileGamepad.destroy();
    viewportLayout.destroy();
  });
}
