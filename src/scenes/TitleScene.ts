import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES, setupHdCamera, uiTextStyle } from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import { SOUVENIR_CATALOG } from '@/data/souvenirs';
import { WORLDS } from '@/data/worlds';
import { audioSystem } from '@/systems/AudioSystem';
import { saveSystem } from '@/systems/SaveSystem';

export class TitleScene extends Phaser.Scene {
  private controlsOverlay: Phaser.GameObjects.Container | null = null;
  private relaxBtnRect: Phaser.GameObjects.Rectangle | null = null;
  private relaxBtnText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    setupHdCamera(this);
    EventBus.emit('scene:active', { scene: SCENES.TITLE });
    this.drawNightBackdrop();
    this.drawTitleAndCharacters();
    this.drawActionButtons();
    this.drawSavedProgress();
    this.createControlsOverlay();

    this.input.keyboard?.once('keydown-ENTER', () => {
      this.startFirstLevel();
    });
  }

  private drawNightBackdrop(): void {
    const gfx = this.add.graphics();
    gfx.fillGradientStyle(0x0b0917, 0x0b0917, 0x261e47, 0x261e47, 1);
    gfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Twinkling night sky stars
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 149 + 37) % (GAME_WIDTH - 24)) + 12;
      const sy = ((i * 83 + 21) % 260) + 12;
      const size = i % 5 === 0 ? 3 : 2;
      const star = this.add.rectangle(
        sx,
        sy,
        size,
        size,
        i % 3 === 0 ? 0xffd166 : 0xffffff,
        0.8,
      );
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: 900 + (i % 6) * 240,
        yoyo: true,
        repeat: -1,
        delay: i * 50,
      });
    }

    // Moon
    gfx.fillStyle(0xfff4c2, 0.92);
    gfx.fillCircle(836, 84, 34);
    gfx.fillStyle(0x0f0c21, 1);
    gfx.fillCircle(848, 76, 28);

    // Distant city rooftops silhouette
    const buildings = [
      { x: 0, w: 112, h: 136 },
      { x: 104, w: 96, h: 184 },
      { x: 192, w: 124, h: 116 },
      { x: 308, w: 88, h: 164 },
      { x: 560, w: 108, h: 156 },
      { x: 660, w: 128, h: 192 },
      { x: 780, w: 100, h: 128 },
      { x: 872, w: 100, h: 168 },
    ];
    for (const b of buildings) {
      const topY = GAME_HEIGHT - b.h;
      gfx.fillStyle(0x16122b, 1);
      gfx.fillRect(b.x, topY, b.w, b.h);
      for (let wy = topY + 16; wy < GAME_HEIGHT - 24; wy += 24) {
        for (let wx = b.x + 16; wx < b.x + b.w - 20; wx += 20) {
          if ((wx + wy) % 3 !== 0) {
            gfx.fillStyle((wx * wy) % 2 === 0 ? 0xffd166 : 0xff9f43, 0.55);
            gfx.fillRect(wx, wy, 8, 10);
          }
        }
      }
    }

    // Foreground rooftop ledge
    gfx.fillStyle(0x2a2447, 1);
    gfx.fillRect(0, GAME_HEIGHT - 48, GAME_WIDTH, 48);
    gfx.fillStyle(0x635994, 1);
    gfx.fillRect(0, GAME_HEIGHT - 48, GAME_WIDTH, 6);
  }

  private drawTitleAndCharacters(): void {
    const cx = GAME_WIDTH / 2;

    // Shadow + Main Title
    this.add
      .text(
        cx + 3,
        66,
        'OUR JOURNEY',
        uiTextStyle({
          fontSize: '48px',
          color: '#181226',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        62,
        'OUR JOURNEY',
        uiTextStyle({
          fontSize: '48px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        106,
        'TWO PLAYERS, ONE STORY',
        uiTextStyle({
          fontSize: '20px',
          color: '#49e2ff',
          fontStyle: 'bold',
          letterSpacing: 2,
        }),
      )
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        136,
        'Mondo 1: The Beginning · Mondo 2: Toscana · Mondo 3: Building Our World',
        uiTextStyle({
          fontSize: '13.5px',
          color: '#d9d4f2',
        }),
      )
      .setOrigin(0.5);

    // Matteo & Gloria standing on the rooftop with Journey Star above them
    const matteo = this.add.sprite(cx - 92, GAME_HEIGHT - 96, 'matteo', 0).setScale(0.52);
    matteo.play('matteo_idle');

    const gloria = this.add.sprite(cx + 92, GAME_HEIGHT - 96, 'gloria', 0).setScale(0.52);
    gloria.setFlipX(true);
    gloria.play('gloria_idle');

    const star = this.add.sprite(cx, GAME_HEIGHT - 142, 'journey_star', 0).setScale(0.36);
    star.play('star_glow');
    this.tweens.add({
      targets: star,
      y: star.y - 10,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.add
      .text(
        cx - 92,
        GAME_HEIGHT - 24,
        'Matteo · Explorer',
        uiTextStyle({
          fontSize: '13px',
          color: '#6ee0d5',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    this.add
      .text(
        cx + 92,
        GAME_HEIGHT - 24,
        'Gloria · Strategist',
        uiTextStyle({
          fontSize: '13px',
          color: '#ff96ae',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);
  }

  private drawActionButtons(): void {
    const cx = GAME_WIDTH / 2;
    const targetLevelId = saveSystem.getGlobalFurthestUnlockedLevelId();
    const targetSummary = WORLDS.flatMap((w) => w.levels).find((l) => l.id === targetLevelId);
    const code = targetSummary?.code ?? '1-1';
    const buttonText =
      targetLevelId === 'world1_level1'
        ? `INIZIA AVVENTURA (${code})`
        : `CONTINUA AVVENTURA (${code})`;

    this.createButton(cx, 194, 420, 44, buttonText, 0x2c7d78, 0x48a89f, () => {
      this.startFirstLevel();
    });

    this.createButton(
      cx - 108,
      248,
      204,
      38,
      'MAPPA DEI MONDI',
      0x3b3166,
      0x7664bd,
      () => {
        audioSystem.playSwap();
        this.scene.start(SCENES.WORLD_MAP);
      },
      '14px',
    );

    this.createButton(
      cx + 108,
      248,
      204,
      38,
      '◈ ALBUM DEI RICORDI',
      0x4d2a5c,
      0xffd166,
      () => {
        audioSystem.playSwap();
        this.scene.start(SCENES.MEMORY_ALBUM, { returnScene: SCENES.TITLE });
      },
      '13.5px',
    );

    this.createButton(
      cx - 108,
      296,
      204,
      36,
      'COMANDI & AIUTO',
      0x282145,
      0x5c508a,
      () => {
        this.controlsOverlay?.setVisible(!this.controlsOverlay.visible);
      },
      '14px',
    );

    this.drawRelaxToggleButton(cx + 108, 296, 204, 36);
  }

  private drawRelaxToggleButton(x: number, y: number, width: number, height: number): void {
    const rect = this.add
      .rectangle(x, y, width, height, 0x282145)
      .setStrokeStyle(2, 0x5c508a)
      .setInteractive({ useHandCursor: true });

    const text = this.add
      .text(
        x,
        y,
        '',
        uiTextStyle({
          fontSize: '13px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    this.relaxBtnRect = rect;
    this.relaxBtnText = text;
    this.syncRelaxToggleVisual(saveSystem.isRelaxMode());

    rect.on('pointerdown', () => {
      const next = !saveSystem.isRelaxMode();
      saveSystem.setRelaxMode(next);
      audioSystem.playSwap();
      this.syncRelaxToggleVisual(next);
    });
    rect.on('pointerover', () => text.setScale(1.03));
    rect.on('pointerout', () => text.setScale(1));
  }

  private syncRelaxToggleVisual(relaxMode: boolean): void {
    if (!this.relaxBtnRect || !this.relaxBtnText) return;
    this.relaxBtnRect
      .setFillStyle(relaxMode ? 0x246b68 : 0x282145)
      .setStrokeStyle(2, relaxMode ? 0x7bf1e8 : 0x5c508a);
    this.relaxBtnText.setText(relaxMode ? '♥ RELAX: ON (5 HP)' : '♥ RELAX: OFF');
    this.relaxBtnText.setColor(relaxMode ? '#d8fff9' : '#d9d4f2');
  }

  private drawSavedProgress(): void {
    const stars = saveSystem.getTotalStars();
    const coins = saveSystem.getTotalCoins();
    const souvenirs = saveSystem.getCollectedSouvenirs().length;

    const pillBg = this.add.rectangle(GAME_WIDTH / 2, 344, 460, 30, 0x16122b, 0.9);
    pillBg.setStrokeStyle(1.5, 0x494075);

    const totalSouvenirsAvailable = SOUVENIR_CATALOG.length;

    this.add
      .text(
        GAME_WIDTH / 2,
        344,
        `★ Journey Stars: ${stars}   ● Monete: ${coins}   ◈ Souvenir: ${souvenirs}/${totalSouvenirsAvailable}`,
        uiTextStyle({
          fontSize: '13px',
          color: '#ffe599',
        }),
      )
      .setOrigin(0.5);
  }

  private createControlsOverlay(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const container = this.add.container(cx, cy).setDepth(40).setVisible(false);
    const backdrop = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x090714, 0.78)
      .setInteractive();
    const panel = this.add.rectangle(0, 0, 700, 376, 0x1a1533).setStrokeStyle(3, 0x49e2ff);

    const title = this.add
      .text(
        0,
        -152,
        'COMANDI & ABILITÀ',
        uiTextStyle({
          fontSize: '22px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    const lines = [
      '← → oppure A / D     : Muovi personaggio',
      'SPAZIO / ↑ / W       : Salta (Matteo sblocca il Doppio Salto nel Mondo 2!)',
      'TAB                  : Cambia tra Matteo e Gloria',
      'E                    : Abilità speciale (o scatta Flash Fotocamera se attivo)',
      '   • Matteo          : Impulso Esploratore + Martello da Cantiere (Mondo 3)',
      '   • Gloria          : Connessione + Mappa Tattica (M2) + Blocco Progetto (M3)',
      'Power-Up (?)         : Scudo Luce · Flash Fotocamera · Stella Sprint',
      'Modalità Relax       : 5 ♥ e cadute nei burroni senza perdere cuori',
      'P / M · Touch        : Pausa / Audio · Controlli touch automatici su iPhone',
    ];

    const body = this.add
      .text(
        -316,
        -118,
        lines.join('\n'),
        uiTextStyle({
          fontSize: '14px',
          color: '#ece8ff',
          lineSpacing: 9,
        }),
      )
      .setOrigin(0, 0);

    const closeBtn = this.add
      .rectangle(0, 148, 180, 36, 0xd9486b)
      .setStrokeStyle(2, 0xffa6bc)
      .setInteractive({ useHandCursor: true });
    const closeLabel = this.add
      .text(
        0,
        148,
        'CHIUDI',
        uiTextStyle({
          fontSize: '15px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    closeBtn.on('pointerdown', () => container.setVisible(false));
    backdrop.on('pointerdown', () => container.setVisible(false));

    container.add([backdrop, panel, title, body, closeBtn, closeLabel]);
    this.controlsOverlay = container;
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    fillColor: number,
    borderColor: number,
    onClick: () => void,
    fontSize = '16px',
  ): void {
    const rect = this.add
      .rectangle(x, y, width, height, fillColor)
      .setStrokeStyle(2, borderColor)
      .setInteractive({ useHandCursor: true });

    const text = this.add
      .text(
        x,
        y,
        label,
        uiTextStyle({
          fontSize,
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    rect.on('pointerover', () => {
      rect.setFillStyle(borderColor);
      text.setScale(1.03);
    });
    rect.on('pointerout', () => {
      rect.setFillStyle(fillColor);
      text.setScale(1);
    });
    rect.on('pointerdown', onClick);
  }

  private startFirstLevel(): void {
    audioSystem.playCoin();
    audioSystem.startMusic();
    const targetLevelId = saveSystem.getGlobalFurthestUnlockedLevelId();
    this.scene.start(SCENES.LEVEL, { levelId: targetLevelId });
  }
}
