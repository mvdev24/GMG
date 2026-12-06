import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES, setupHdCamera, uiTextStyle } from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import { getNewlyUnlockedAbilitiesForWorld } from '@/data/abilities';
import { WORLD1_LEVEL1 } from '@/data/levels/world1_level1';
import type { DialogueLine, LevelDefinition } from '@/data/types';
import { getNextLevelInWorld, getWorldById } from '@/data/worlds';
import { audioSystem, resolveWorldMusicTrack } from '@/systems/AudioSystem';
import { computeLevelMedals } from '@/systems/LevelMedals';

interface VictorySceneData {
  level?: LevelDefinition;
  coins?: number;
  totalCoins?: number;
  souvenirs?: string[];
  totalSouvenirs?: number;
  elapsedSeconds?: number;
}

export class VictoryCutsceneScene extends Phaser.Scene {
  private levelDef: LevelDefinition = WORLD1_LEVEL1;
  private coins = 0;
  private totalCoins = 24;
  private souvenirs: string[] = [];
  private totalSouvenirs = 3;
  private elapsedSeconds = 0;

  private dialogueIndex = 0;
  private dialogueContainer!: Phaser.GameObjects.Container;
  private speakerText!: Phaser.GameObjects.Text;
  private bodyText!: Phaser.GameObjects.Text;
  private summaryContainer!: Phaser.GameObjects.Container;

  constructor() {
    super(SCENES.VICTORY);
  }

  init(data?: VictorySceneData): void {
    this.levelDef = data?.level ?? WORLD1_LEVEL1;
    this.coins = data?.coins ?? 0;
    this.totalCoins = data?.totalCoins ?? 24;
    this.souvenirs = data?.souvenirs ?? [];
    this.totalSouvenirs = data?.totalSouvenirs ?? 3;
    this.elapsedSeconds = data?.elapsedSeconds ?? 0;
    this.dialogueIndex = 0;
  }

  create(): void {
    setupHdCamera(this);
    EventBus.emit('scene:active', { scene: SCENES.VICTORY });
    this.cameras.main.fadeIn(500, 12, 10, 26);
    this.drawStarlitScene();
    this.createDialoguePhase();
    this.createSummaryCard();
    this.showDialogueLine(0);

    this.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
  }

  private drawStarlitScene(): void {
    const gfx = this.add.graphics();
    gfx.fillGradientStyle(0x0b0917, 0x0b0917, 0x2d2154, 0x2d2154, 1);
    gfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Stars
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 157 + 31) % (GAME_WIDTH - 32)) + 16;
      const sy = ((i * 73 + 19) % 260) + 16;
      const star = this.add.rectangle(
        sx,
        sy,
        i % 4 === 0 ? 3 : 2,
        i % 4 === 0 ? 3 : 2,
        0xffe599,
        0.85,
      );
      this.tweens.add({
        targets: star,
        alpha: 0.25,
        duration: 850 + (i % 5) * 200,
        yoyo: true,
        repeat: -1,
      });
    }

    // Rooftop terrace floor
    gfx.fillStyle(0x2a2447, 1);
    gfx.fillRect(0, 292, GAME_WIDTH, GAME_HEIGHT - 292);
    gfx.fillStyle(0x635994, 1);
    gfx.fillRect(0, 292, GAME_WIDTH, 6);

    this.add
      .text(
        GAME_WIDTH / 2,
        46,
        'JOURNEY STAR RECUPERATA!',
        uiTextStyle({
          fontSize: '26px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        78,
        `${this.levelDef.code} · ${this.levelDef.name}`,
        uiTextStyle({
          fontSize: '16px',
          color: '#49e2ff',
        }),
      )
      .setOrigin(0.5);

    // Matteo & Gloria meeting together under the Journey Star
    const matteo = this.add.sprite(GAME_WIDTH / 2 - 56, 244, 'matteo', 0).setScale(0.52);
    matteo.play('matteo_cheer');

    const gloria = this.add.sprite(GAME_WIDTH / 2 + 56, 244, 'gloria', 0).setScale(0.52);
    gloria.setFlipX(true);
    gloria.play('gloria_cheer');

    const star = this.add.sprite(GAME_WIDTH / 2, 168, 'journey_star', 0).setScale(0.42);
    star.play('star_glow');
    this.tweens.add({
      targets: star,
      y: 156,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private createDialoguePhase(): void {
    const container = this.add.container(GAME_WIDTH / 2, 420);
    const box = this.add
      .rectangle(0, 0, GAME_WIDTH - 72, 166, 0x131124, 0.96)
      .setStrokeStyle(2, 0x49e2ff)
      .setInteractive({ useHandCursor: true });

    this.speakerText = this.add.text(
      -GAME_WIDTH / 2 + 68,
      -62,
      '',
      uiTextStyle({
        fontSize: '18px',
        color: '#ffd166',
        fontStyle: 'bold',
      }),
    );

    this.bodyText = this.add.text(
      -GAME_WIDTH / 2 + 68,
      -28,
      '',
      uiTextStyle({
        fontSize: '16px',
        color: '#f2efff',
        wordWrap: { width: GAME_WIDTH - 150 },
        lineSpacing: 6,
      }),
    );

    const nextHint = this.add
      .text(
        GAME_WIDTH / 2 - 68,
        58,
        'Tocca o premi SPAZIO per continuare ▶',
        uiTextStyle({
          fontSize: '13px',
          color: '#49e2ff',
        }),
      )
      .setOrigin(1, 0.5);

    box.on('pointerdown', () => this.advance());
    container.add([box, this.speakerText, this.bodyText, nextHint]);
    this.dialogueContainer = container;
  }

  private showDialogueLine(idx: number): void {
    const lines: DialogueLine[] = this.levelDef.outroDialogue;
    if (idx >= lines.length) {
      this.dialogueContainer.setVisible(false);
      this.summaryContainer.setVisible(true);
      return;
    }
    const line = lines[idx];
    this.speakerText.setText(line.speaker.toUpperCase());
    this.bodyText.setText(line.text);
  }

  private advance(): void {
    if (!this.dialogueContainer.visible) return;
    this.dialogueIndex++;
    this.showDialogueLine(this.dialogueIndex);
  }

  private createSummaryCard(): void {
    const container = this.add.container(GAME_WIDTH / 2, 408).setVisible(false);
    const card = this.add
      .rectangle(0, 0, 760, 232, 0x15122b, 0.96)
      .setStrokeStyle(2, 0xffd166);

    const mins = Math.floor(this.elapsedSeconds / 60);
    const secs = String(this.elapsedSeconds % 60).padStart(2, '0');
    const nextLevel = getNextLevelInWorld(this.levelDef.id);
    const nextWorld = getWorldById(this.levelDef.worldId + 1);
    const newWorldAbilities = nextWorld ? getNewlyUnlockedAbilitiesForWorld(nextWorld.id) : [];

    const medals = computeLevelMedals({
      completed: true,
      coins: this.coins,
      totalCoins: this.totalCoins,
      souvenirsCollected: this.souvenirs.length,
      totalSouvenirs: this.totalSouvenirs,
    });

    const unlockMessage =
      nextLevel && nextLevel.implemented
        ? `Livello ${nextLevel.code} ("${nextLevel.name}") sbloccato sulla Mappa!`
        : nextLevel && !nextLevel.implemented
          ? `Prossima tappa: ${nextLevel.code} ("${nextLevel.name}") in arrivo!`
          : nextWorld
            ? newWorldAbilities.length > 0
              ? `Mondo ${nextWorld.id} ("${nextWorld.name}") + Abilità ${newWorldAbilities.map((a) => a.name).join(' & ')} sbloccati!`
              : `Mondo ${nextWorld.id} ("${nextWorld.name} · ${nextWorld.italianSubtitle}") sbloccato sulla Mappa!`
            : 'Capitolo completato!';

    const title = this.add
      .text(
        0,
        -94,
        nextLevel
          ? `LIVELLO COMPLETATO · MEDAGLIE ${medals.earnedCount}/3`
          : `CAPITOLO COMPLETATO · MEDAGLIE ${medals.earnedCount}/3`,
        uiTextStyle({
          fontSize: '16px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    // 3 Medaglie di Livello (★ Completato, ◈ Tutti i Souvenir, ● ≥80% Monete)
    const medalSpecs = [
      {
        x: -222,
        symbol: '★',
        label: 'Completato',
        earned: medals.completed,
        accentHex: 0xffd166,
        color: '#ffd166',
      },
      {
        x: 0,
        symbol: '◈',
        label: 'Tutti i Souvenir',
        earned: medals.allSouvenirs,
        accentHex: 0x49e2ff,
        color: '#49e2ff',
      },
      {
        x: 222,
        symbol: '●',
        label: '≥80% Monete',
        earned: medals.highCoins,
        accentHex: 0xffb84d,
        color: '#ffb84d',
      },
    ];
    const medalBadges: Phaser.GameObjects.GameObject[] = [];
    for (const m of medalSpecs) {
      const pill = this.add
        .rectangle(m.x, -58, 206, 28, m.earned ? 0x242048 : 0x16142a, 0.96)
        .setStrokeStyle(1.5, m.earned ? m.accentHex : 0x3b3859);
      const txt = this.add
        .text(
          m.x,
          -58,
          `${m.symbol} ${m.label}`,
          uiTextStyle({
            fontSize: '12px',
            color: m.earned ? m.color : '#69668c',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      medalBadges.push(pill, txt);
    }

    const coinPct = Math.round(medals.coinRatio * 100);
    const statsText = this.add
      .text(
        0,
        2,
        [
          `⏱ Tempo: ${mins}:${secs}   ·   ● Monete: ${this.coins}/${this.totalCoins} (${coinPct}%)   ·   ◈ Souvenir: ${this.souvenirs.length}/${this.totalSouvenirs}`,
          unlockMessage,
        ].join('\n'),
        uiTextStyle({
          fontSize: '14px',
          color: '#ebe8ff',
          align: 'center',
          lineSpacing: 8,
        }),
      )
      .setOrigin(0.5);

    const makeCardBtn = (
      x: number,
      w: number,
      label: string,
      fill: number,
      border: number,
      onClick: () => void,
    ) => {
      const btn = this.add
        .rectangle(x, 76, w, 42, fill)
        .setStrokeStyle(2, border)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add
        .text(
          x,
          76,
          label,
          uiTextStyle({
            fontSize: '14px',
            color: '#ffffff',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      btn.on('pointerdown', onClick);
      return [btn, lbl];
    };

    const buttons: Phaser.GameObjects.GameObject[] = [];
    if (nextLevel && nextLevel.implemented) {
      buttons.push(
        ...makeCardBtn(
          -228,
          216,
          `PROSSIMO (${nextLevel.code}) ▶`,
          0x2c7d78,
          0x48a89f,
          () => {
            audioSystem.playCoin();
            audioSystem.startMusic(resolveWorldMusicTrack(this.levelDef.worldId));
            this.scene.start(SCENES.LEVEL, { levelId: nextLevel.id });
          },
        ),
        ...makeCardBtn(0, 212, 'MAPPA DEI MONDI', 0x3b3166, 0x7664bd, () => {
          audioSystem.playSwap();
          this.scene.start(SCENES.WORLD_MAP);
        }),
        ...makeCardBtn(228, 216, 'RIGIOCA', 0x2a2447, 0x5c508a, () => {
          audioSystem.playCoin();
          audioSystem.startMusic(resolveWorldMusicTrack(this.levelDef.worldId));
          this.scene.start(SCENES.LEVEL, { levelId: this.levelDef.id });
        }),
      );
    } else {
      buttons.push(
        ...makeCardBtn(-164, 280, 'MAPPA DEI MONDI', 0x2c7d78, 0x48a89f, () => {
          audioSystem.playSwap();
          this.scene.start(SCENES.WORLD_MAP);
        }),
        ...makeCardBtn(164, 280, 'RIGIOCA LIVELLO', 0x3b3166, 0x7664bd, () => {
          audioSystem.playCoin();
          audioSystem.startMusic(resolveWorldMusicTrack(this.levelDef.worldId));
          this.scene.start(SCENES.LEVEL, { levelId: this.levelDef.id });
        }),
      );
    }

    container.add([card, title, ...medalBadges, statsText, ...buttons]);
    this.summaryContainer = container;
  }
}
