import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES, setupHdCamera, uiTextStyle } from '@/core/Constants';
import { resolveDebugLevelId } from '@/core/DebugTools';
import { WORLDS } from '@/data/worlds';
import { PERSONALITY_POSE_DEFS } from '@/systems/PersonalityPoses';

// All HD RGBA 32-bit spritesheets (characters, portraits, enemies, worlds, interactive blocks,
// collectibles, journey_star) use default LINEAR filtering on the 1920x1080 Retina backbuffer.
const PIXEL_ART_KEYS: readonly string[] = [];

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  preload(): void {
    setupHdCamera(this);
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.cameras.main.setBackgroundColor('#0d0b1e');

    this.add
      .text(
        cx,
        cy - 44,
        'OUR JOURNEY',
        uiTextStyle({
          fontSize: '34px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    const statusText = this.add
      .text(
        cx,
        cy - 8,
        'Caricamento grafica HD 16-bit...',
        uiTextStyle({
          fontSize: '16px',
          color: '#c7c2e8',
        }),
      )
      .setOrigin(0.5);

    const barBg = this.add.rectangle(cx, cy + 28, 360, 14, 0x221c3b);
    barBg.setStrokeStyle(2, 0x635994);
    const barFill = this.add.rectangle(cx - 176, cy + 28, 0, 8, 0x49e2ff).setOrigin(0, 0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.floor(352 * val);
    });

    this.load.on('complete', () => {
      statusText.setText('Pronto!');
    });

    this.load.spritesheet('matteo', 'assets/characters/matteo.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('gloria', 'assets/characters/gloria.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('portraits', 'assets/ui/portraits.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('world1_tiles', 'assets/worlds/world1_tiles.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('world2_tiles', 'assets/worlds/world2_tiles.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('world3_tiles', 'assets/worlds/world3_tiles.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('enemies', 'assets/enemies/enemies.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('world2_enemies', 'assets/enemies/world2_enemies.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('world3_enemies', 'assets/enemies/world3_enemies.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('interactive_blocks', 'assets/objects/interactive_blocks.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('collectibles', 'assets/objects/collectibles.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('environmental_mechanics', 'assets/objects/environmental_mechanics.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('journey_star', 'assets/objects/journey_star.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
  }

  create(): void {
    // Keep pixel-art spritesheets razor-sharp while UI & text stay anti-aliased
    for (const key of PIXEL_ART_KEYS) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }

    this.registerAnimations();
    const debugLevelId = resolveDebugLevelId(WORLDS);
    if (debugLevelId) {
      this.scene.start(SCENES.LEVEL, { levelId: debugLevelId });
      return;
    }
    this.scene.start(SCENES.TITLE);
  }

  private registerAnimations(): void {
    const characters = ['matteo', 'gloria'] as const;
    for (const key of characters) {
      if (!this.anims.exists(`${key}_idle`)) {
        this.anims.create({
          key: `${key}_idle`,
          frames: [{ key, frame: 0 }],
          frameRate: 1,
          repeat: -1,
        });
      }
      // Pose "da carattere" (Matteo guarda lontano / Gloria consulta la mappa)
      if (!this.anims.exists(`${key}_idle_special`)) {
        this.anims.create({
          key: `${key}_idle_special`,
          frames: [{ key, frame: 1 }],
          frameRate: 1,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`${key}_cheer`)) {
        this.anims.create({
          key: `${key}_cheer`,
          frames: [{ key, frame: 9 }],
          frameRate: 1,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`${key}_run`)) {
        this.anims.create({
          key: `${key}_run`,
          frames: [
            { key, frame: 2 },
            { key, frame: 3 },
            { key, frame: 5 },
            { key, frame: 4 },
          ],
          frameRate: 9.5,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`${key}_jump`)) {
        this.anims.create({
          key: `${key}_jump`,
          frames: [{ key, frame: 6 }],
          frameRate: 1,
        });
      }
      // Discesa composta pronta all'atterraggio (frame 8, non la caduta di schiena)
      if (!this.anims.exists(`${key}_fall`)) {
        this.anims.create({
          key: `${key}_fall`,
          frames: [{ key, frame: 8 }],
          frameRate: 1,
        });
      }
      if (!this.anims.exists(`${key}_land`)) {
        this.anims.create({
          key: `${key}_land`,
          frames: [{ key, frame: 8 }],
          frameRate: 1,
        });
      }
      if (!this.anims.exists(`${key}_crouch`)) {
        this.anims.create({
          key: `${key}_crouch`,
          frames: [{ key, frame: 12 }],
          frameRate: 1,
        });
      }
      // Frame 7 (sbilanciato all'indietro) riservato al colpo/knockback
      if (!this.anims.exists(`${key}_hurt`)) {
        this.anims.create({
          key: `${key}_hurt`,
          frames: [{ key, frame: 7 }],
          frameRate: 1,
        });
      }
    }

    // Pose di Personalità: matteo_photo (10), matteo_anxious (11), gloria_ironic (10), gloria_point (11)
    for (const [poseId, def] of Object.entries(PERSONALITY_POSE_DEFS)) {
      if (!this.anims.exists(poseId)) {
        this.anims.create({
          key: poseId,
          frames: [{ key: def.characterId, frame: def.frame }],
          frameRate: 1,
          repeat: -1,
        });
      }
    }

    if (!this.anims.exists('coin_spin')) {
      this.anims.create({
        key: 'coin_spin',
        frames: this.anims.generateFrameNumbers('collectibles', { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    }

    if (!this.anims.exists('star_glow')) {
      this.anims.create({
        key: 'star_glow',
        frames: this.anims.generateFrameNumbers('journey_star', { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }
  }
}
