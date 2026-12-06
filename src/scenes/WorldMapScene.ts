import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES, setupHdCamera, uiTextStyle } from '@/core/Constants';
import { isDebugUnlockAll, isDevMode, setDebugUnlockAll } from '@/core/DebugTools';
import { EventBus } from '@/core/EventBus';
import { getNewlyUnlockedAbilitiesForWorld } from '@/data/abilities';
import type { WorldDefinition, WorldLevelSummary } from '@/data/types';
import { WORLDS } from '@/data/worlds';
import { LEVELS_REGISTRY } from '@/scenes/LevelScene';
import { audioSystem, resolveWorldMusicTrack } from '@/systems/AudioSystem';
import { computeLevelMedalsFromRecord, countLevelTotals } from '@/systems/LevelMedals';
import { saveSystem } from '@/systems/SaveSystem';

interface LevelButtonEntry {
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  level: WorldLevelSummary;
  unlocked: boolean;
}

export class WorldMapScene extends Phaser.Scene {
  private selectedWorldIndex = 0;
  private selectedLevelIndex = 0;
  private detailTitle!: Phaser.GameObjects.Text;
  private detailSubtitle!: Phaser.GameObjects.Text;
  private detailTheme!: Phaser.GameObjects.Text;
  private detailStatus!: Phaser.GameObjects.Text;
  private levelSelectorContainer!: Phaser.GameObjects.Container;
  private levelButtons: LevelButtonEntry[] = [];
  private actionButton!: Phaser.GameObjects.Rectangle;
  private actionButtonText!: Phaser.GameObjects.Text;
  private selectorRing!: Phaser.GameObjects.Arc;
  private unlockedIds: number[] = [1];

  constructor() {
    super(SCENES.WORLD_MAP);
  }

  create(): void {
    setupHdCamera(this);
    EventBus.emit('scene:active', { scene: SCENES.WORLD_MAP });
    const save = saveSystem.loadSave();
    this.unlockedIds = save.unlockedWorldIds;
    this.selectedWorldIndex = 0;
    this.selectedLevelIndex = 0;
    this.levelButtons = [];

    this.drawMapBackground();
    this.drawWorldNodes();
    this.drawDetailPanel();
    this.drawHeader();
    this.selectWorld(0);

    this.input.keyboard?.on('keydown-LEFT', () => {
      this.selectWorld((this.selectedWorldIndex - 1 + WORLDS.length) % WORLDS.length);
    });
    this.input.keyboard?.on('keydown-RIGHT', () => {
      this.selectWorld((this.selectedWorldIndex + 1) % WORLDS.length);
    });
    this.input.keyboard?.on('keydown-UP', () => {
      this.cycleSelectedLevel(-1);
    });
    this.input.keyboard?.on('keydown-DOWN', () => {
      this.cycleSelectedLevel(1);
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      this.launchSelectedLevel();
    });
  }

  private drawMapBackground(): void {
    const gfx = this.add.graphics();
    gfx.fillGradientStyle(0x101830, 0x101830, 0x1b2b4a, 0x1b2b4a, 1);
    gfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle sea grid across the journey map
    gfx.fillStyle(0x213b5c, 0.55);
    for (let x = 0; x < GAME_WIDTH; x += 48) {
      gfx.fillRect(x, 68, 1, 300);
    }
    for (let y = 68; y < 376; y += 48) {
      gfx.fillRect(0, y, GAME_WIDTH, 1);
    }

    // Decorative islands under nodes
    const islands = [
      { x: 112, y: 356, rx: 68, ry: 34, c: 0x2c426e },
      { x: 224, y: 264, rx: 56, ry: 30, c: 0x5c4738 },
      { x: 336, y: 332, rx: 56, ry: 30, c: 0x3b5870 },
      { x: 448, y: 232, rx: 72, ry: 34, c: 0x2f5e4e },
      { x: 560, y: 316, rx: 60, ry: 30, c: 0x4b6b82 },
      { x: 672, y: 216, rx: 56, ry: 30, c: 0x6e3556 },
      { x: 772, y: 324, rx: 64, ry: 32, c: 0x2b6e6d },
      { x: 864, y: 236, rx: 60, ry: 30, c: 0x325e49 },
    ];
    for (const isl of islands) {
      gfx.fillStyle(isl.c, 0.85);
      gfx.fillEllipse(isl.x, isl.y + 8, isl.rx * 2, isl.ry * 2);
    }

    // Travel path connecting all 8 worlds
    gfx.lineStyle(3, 0xffd166, 0.45);
    for (let i = 0; i < WORLDS.length - 1; i++) {
      const a = WORLDS[i].mapPos;
      const b = WORLDS[i + 1].mapPos;
      const steps = 8;
      for (let s = 0; s < steps; s++) {
        if (s % 2 === 0) {
          const t1 = s / steps;
          const t2 = (s + 0.65) / steps;
          gfx.lineBetween(
            Phaser.Math.Linear(a.x, b.x, t1),
            Phaser.Math.Linear(a.y, b.y, t1),
            Phaser.Math.Linear(a.x, b.x, t2),
            Phaser.Math.Linear(a.y, b.y, t2),
          );
        }
      }
    }
  }

  private drawHeader(): void {
    this.add.rectangle(GAME_WIDTH / 2, 28, GAME_WIDTH, 56, 0x0d0b1e, 0.92);

    const backBtn = this.add
      .rectangle(84, 28, 132, 34, 0x2a2447)
      .setStrokeStyle(1.5, 0x7664bd)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(
        84,
        28,
        '← TITOLO',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    backBtn.on('pointerdown', () => {
      this.scene.start(SCENES.TITLE);
    });

    if (isDevMode()) {
      const active = isDebugUnlockAll();
      const devBtn = this.add
        .rectangle(216, 28, 114, 30, active ? 0x2c7d78 : 0x3b264d)
        .setStrokeStyle(1.5, active ? 0x7bf1e8 : 0xff9f43)
        .setInteractive({ useHandCursor: true });
      this.add
        .text(
          216,
          28,
          active ? 'DEV: ON' : 'DEV: SBLOCCA',
          uiTextStyle({
            fontSize: '11px',
            color: '#ffe599',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      devBtn.on('pointerdown', () => {
        audioSystem.playSwap();
        setDebugUnlockAll(!active);
        this.scene.restart();
      });
    }

    this.add
      .text(
        456,
        28,
        'MAPPA DEI MONDI · OUR JOURNEY',
        uiTextStyle({
          fontSize: '17px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    const albumBtn = this.add
      .rectangle(736, 28, 168, 34, 0x4d2a5c)
      .setStrokeStyle(1.5, 0xffd166)
      .setInteractive({ useHandCursor: true });
    const albumLabel = this.add
      .text(
        736,
        28,
        '◈ ALBUM DEI RICORDI',
        uiTextStyle({
          fontSize: '11.5px',
          color: '#fff6d6',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    albumBtn.on('pointerover', () => {
      albumBtn.setFillStyle(0x693a7d);
      albumLabel.setScale(1.03);
    });
    albumBtn.on('pointerout', () => {
      albumBtn.setFillStyle(0x4d2a5c);
      albumLabel.setScale(1);
    });
    albumBtn.on('pointerdown', () => {
      audioSystem.playSwap();
      const currentWorld = WORLDS[this.selectedWorldIndex];
      this.scene.start(SCENES.MEMORY_ALBUM, {
        returnScene: SCENES.WORLD_MAP,
        initialWorldId: currentWorld?.id ?? 1,
      });
    });

    const stars = saveSystem.getTotalStars();
    const relaxBadge = saveSystem.isRelaxMode() ? '♥ RELAX  ' : '';
    this.add
      .text(
        GAME_WIDTH - 18,
        28,
        `${relaxBadge}★ ${stars}`,
        uiTextStyle({
          fontSize: '14px',
          color: '#ffe599',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(1, 0.5);
  }

  private drawWorldNodes(): void {
    this.selectorRing = this.add.circle(0, 0, 28).setStrokeStyle(3, 0xffffff, 0.95).setDepth(15);
    this.tweens.add({
      targets: this.selectorRing,
      scale: 1.18,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    const save = saveSystem.loadSave();

    WORLDS.forEach((world, index) => {
      const unlocked =
        world.unlockedByDefault || this.unlockedIds.includes(world.id) || isDebugUnlockAll();
      const hasCompleted = world.levels.some((lvl) => save.levels[lvl.id]?.completed);

      const node = this.add
        .circle(
          world.mapPos.x,
          world.mapPos.y,
          19,
          unlocked ? world.palette.nodeColor : 0x3b3d54,
        )
        .setStrokeStyle(3, unlocked ? 0xffffff : 0x626685)
        .setInteractive({ useHandCursor: true })
        .setDepth(12);

      this.add
        .text(
          world.mapPos.x,
          world.mapPos.y,
          `${world.id}`,
          uiTextStyle({
            fontSize: '16px',
            color: unlocked ? '#120e24' : '#b2b6d4',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5)
        .setDepth(13);

      this.add
        .text(
          world.mapPos.x,
          world.mapPos.y + 34,
          world.name,
          uiTextStyle({
            fontSize: '12px',
            color: unlocked ? '#ffffff' : '#8a8fb5',
            backgroundColor: '#0f1224',
            padding: { x: 5, y: 2 },
          }),
        )
        .setOrigin(0.5)
        .setDepth(11);

      if (hasCompleted) {
        this.add
          .text(
            world.mapPos.x + 22,
            world.mapPos.y - 22,
            '★',
            uiTextStyle({
              fontSize: '18px',
              color: '#ffd166',
            }),
          )
          .setOrigin(0.5)
          .setDepth(14);
      }

      node.on('pointerdown', () => {
        audioSystem.playSwap();
        this.selectWorld(index);
      });
    });
  }

  private drawDetailPanel(): void {
    const panelY = GAME_HEIGHT - 80;
    this.add
      .rectangle(GAME_WIDTH / 2, panelY, GAME_WIDTH - 32, 136, 0x131124, 0.94)
      .setStrokeStyle(2, 0x494075)
      .setDepth(20);

    this.detailTitle = this.add
      .text(
        36,
        panelY - 54,
        '',
        uiTextStyle({
          fontSize: '18px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setDepth(21);

    this.detailSubtitle = this.add
      .text(
        36,
        panelY - 30,
        '',
        uiTextStyle({
          fontSize: '13px',
          color: '#49e2ff',
        }),
      )
      .setDepth(21);

    this.detailTheme = this.add
      .text(
        36,
        panelY - 2,
        '',
        uiTextStyle({
          fontSize: '13px',
          color: '#d9d4f2',
          wordWrap: { width: 590 },
        }),
      )
      .setDepth(21);

    this.levelSelectorContainer = this.add.container(0, 0).setDepth(22);

    this.detailStatus = this.add
      .text(
        36,
        panelY + 38,
        '',
        uiTextStyle({
          fontSize: '13px',
          color: '#ffe599',
        }),
      )
      .setDepth(21);

    this.actionButton = this.add
      .rectangle(GAME_WIDTH - 172, panelY + 4, 268, 56, 0x2c7d78)
      .setStrokeStyle(2, 0x48a89f)
      .setInteractive({ useHandCursor: true })
      .setDepth(21);

    this.actionButtonText = this.add
      .text(
        GAME_WIDTH - 172,
        panelY + 4,
        '',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
          align: 'center',
        }),
      )
      .setOrigin(0.5)
      .setDepth(22);

    this.actionButton.on('pointerdown', () => {
      this.launchSelectedLevel();
    });
  }

  private selectWorld(index: number): void {
    this.selectedWorldIndex = index;
    const world: WorldDefinition = WORLDS[index];
    this.selectorRing.setPosition(world.mapPos.x, world.mapPos.y);

    const unlocked =
      world.unlockedByDefault || this.unlockedIds.includes(world.id) || isDebugUnlockAll();
    const hasPlayableLevels = world.levels.some((l) => l.implemented);

    this.detailTitle.setText(`MONDO ${world.id}: ${world.name.toUpperCase()}`);
    const worldAbilities = getNewlyUnlockedAbilitiesForWorld(world.id);
    const abilitySuffix =
      world.id >= 2 && worldAbilities.length > 0
        ? ` · ✦ Abilità: ${worldAbilities.map((a) => a.name).join(' & ')}`
        : '';
    this.detailSubtitle.setText(`${world.italianSubtitle}${abilitySuffix}`);

    this.rebuildLevelSelector(world, unlocked);

    if (hasPlayableLevels && unlocked) {
      this.detailTheme.setVisible(false);
      // Pre-select the furthest unlocked level (preferring the first uncompleted unlocked one)
      const save = saveSystem.loadSave();
      let defaultIdx = 0;
      for (let i = 0; i < world.levels.length; i++) {
        const lvl = world.levels[i];
        if (lvl.implemented && (saveSystem.isLevelUnlocked(lvl.id) || isDebugUnlockAll())) {
          defaultIdx = i;
          if (!save.levels[lvl.id]?.completed) break;
        }
      }
      this.selectLevel(defaultIdx);
    } else if (unlocked) {
      this.detailTheme.setVisible(true).setText(world.themeSummary);
      this.detailStatus.setText('Mondo sbloccato! Nuovi livelli in arrivo nella Fase 4.');
      this.actionButton.setFillStyle(0x3b3166).setStrokeStyle(2, 0x7664bd);
      this.actionButtonText.setText('IN ARRIVO\n(Fase 4)');
    } else {
      this.detailTheme.setVisible(true).setText(world.themeSummary);
      this.detailStatus.setText(
        `Completa tutti i livelli del Mondo ${world.id - 1} per sbloccare questo capitolo.`,
      );
      this.actionButton.setFillStyle(0x2b2c3d).setStrokeStyle(2, 0x565975);
      this.actionButtonText.setText('BLOCCATO');
    }
  }

  private rebuildLevelSelector(world: WorldDefinition, worldUnlocked: boolean): void {
    this.levelSelectorContainer.removeAll(true);
    this.levelButtons = [];

    if (!worldUnlocked || !world.levels.some((l) => l.implemented)) {
      return;
    }

    const save = saveSystem.loadSave();
    const panelY = GAME_HEIGHT - 80;
    const pillY = panelY + 8;
    const pillW = 192;
    const pillGap = 10;
    const startX = 36 + pillW / 2;

    world.levels.forEach((lvl, idx) => {
      const unlocked =
        lvl.implemented && (saveSystem.isLevelUnlocked(lvl.id) || isDebugUnlockAll());
      const levelDef = LEVELS_REGISTRY[lvl.id];
      const record = save.levels[lvl.id];
      const medals = levelDef ? computeLevelMedalsFromRecord(levelDef, record) : null;
      const completed = Boolean(record?.completed);
      const icon = completed ? '★' : unlocked ? '▶' : !lvl.implemented ? '⏳' : '🔒';
      const shortName = lvl.name.length > 15 ? `${lvl.name.slice(0, 14)}…` : lvl.name;

      const x = startX + idx * (pillW + pillGap);
      const bg = this.add
        .rectangle(x, pillY, pillW, 42, unlocked ? 0x221d42 : 0x1a1a2b)
        .setStrokeStyle(1.5, unlocked ? 0x62559e : 0x3b3e58)
        .setInteractive({ useHandCursor: true });

      const label = this.add
        .text(
          x,
          pillY - 8,
          `${icon} ${lvl.code} ${shortName}`,
          uiTextStyle({
            fontSize: '11px',
            color: unlocked ? '#ffffff' : '#858aa8',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);

      const medalNodes: Phaser.GameObjects.GameObject[] = [];
      if (lvl.implemented && medals) {
        const specs = [
          { symbol: '★', earned: medals.completed, color: '#ffd166', dx: -26 },
          { symbol: '◈', earned: medals.allSouvenirs, color: '#49e2ff', dx: 0 },
          { symbol: '●', earned: medals.highCoins, color: '#ffb84d', dx: 26 },
        ];
        for (const s of specs) {
          const mTxt = this.add
            .text(
              x + s.dx,
              pillY + 10,
              s.symbol,
              uiTextStyle({
                fontSize: '12px',
                color: s.earned ? s.color : '#474566',
                fontStyle: 'bold',
              }),
            )
            .setOrigin(0.5);
          medalNodes.push(mTxt);
        }
      }

      bg.on('pointerdown', () => {
        if (this.selectedLevelIndex === idx && unlocked) {
          this.launchSelectedLevel();
          return;
        }
        audioSystem.playSwap();
        this.selectLevel(idx);
      });

      this.levelSelectorContainer.add([bg, label, ...medalNodes]);
      this.levelButtons.push({ bg, label, level: lvl, unlocked });
    });
  }

  private selectLevel(levelIdx: number): void {
    const world = WORLDS[this.selectedWorldIndex];
    if (!world || world.levels.length === 0) return;

    this.selectedLevelIndex = Phaser.Math.Clamp(levelIdx, 0, world.levels.length - 1);
    const lvl = world.levels[this.selectedLevelIndex];
    const unlocked =
      lvl.implemented && (saveSystem.isLevelUnlocked(lvl.id) || isDebugUnlockAll());
    const save = saveSystem.loadSave();
    const record = save.levels[lvl.id];

    this.levelButtons.forEach((entry, idx) => {
      const isSelected = idx === this.selectedLevelIndex;
      if (isSelected) {
        entry.bg
          .setFillStyle(entry.unlocked ? 0x334e70 : 0x26263a)
          .setStrokeStyle(2.5, entry.unlocked ? 0x49e2ff : 0x767aa0);
      } else {
        entry.bg
          .setFillStyle(entry.unlocked ? 0x221d42 : 0x1a1a2b)
          .setStrokeStyle(1.5, entry.unlocked ? 0x62559e : 0x3b3e58);
      }
    });

    if (unlocked) {
      const levelDef = LEVELS_REGISTRY[lvl.id];
      const totals = levelDef ? countLevelTotals(levelDef) : { totalCoins: 0, totalSouvenirs: 3 };
      const medals = levelDef ? computeLevelMedalsFromRecord(levelDef, record) : null;
      if (record?.completed && medals) {
        const mins =
          record.bestTimeSeconds != null ? Math.floor(record.bestTimeSeconds / 60) : 0;
        const secs =
          record.bestTimeSeconds != null
            ? String(record.bestTimeSeconds % 60).padStart(2, '0')
            : '00';
        const coinPct = Math.round(medals.coinRatio * 100);
        const mStar = medals.completed ? '★' : '☆';
        const mSouv = medals.allSouvenirs ? '◈' : '◇';
        const mCoin = medals.highCoins ? '●' : '○';
        this.detailStatus.setText(
          `Medaglie ${medals.earnedCount}/3 [${mStar}${mSouv}${mCoin}] · Souvenir ${record.souvenirs.length}/${totals.totalSouvenirs} · Monete ${record.bestCoins}/${totals.totalCoins} (${coinPct}%) · ${mins}:${secs}`,
        );
      } else {
        this.detailStatus.setText(
          `${lvl.subtitle} · Medaglie: ★ Completa · ◈ Tutti i Souvenir · ● ≥80% Monete`,
        );
      }
      this.actionButton.setFillStyle(0x2c7d78).setStrokeStyle(2, 0x48a89f);
      this.actionButtonText.setText(`GIOCA ${lvl.code}\n${lvl.name}`);
    } else if (!lvl.implemented) {
      this.detailStatus.setText(`${lvl.subtitle} · Prossimo aggiornamento del Mondo ${world.id}.`);
      this.actionButton.setFillStyle(0x3b3166).setStrokeStyle(2, 0x7664bd);
      this.actionButtonText.setText(`IN ARRIVO\n(${lvl.code})`);
    } else {
      const prev = world.levels[this.selectedLevelIndex - 1];
      this.detailStatus.setText(
        prev
          ? `Completa prima ${prev.code} (${prev.name}) per sbloccare questo livello.`
          : 'Livello bloccato.',
      );
      this.actionButton.setFillStyle(0x2b2c3d).setStrokeStyle(2, 0x565975);
      this.actionButtonText.setText(`BLOCCATO\n(${lvl.code})`);
    }
  }

  private cycleSelectedLevel(delta: number): void {
    const world = WORLDS[this.selectedWorldIndex];
    if (!world || !world.levels.some((l) => l.implemented)) return;
    const len = world.levels.length;
    const nextIdx = (this.selectedLevelIndex + delta + len) % len;
    audioSystem.playSwap();
    this.selectLevel(nextIdx);
  }

  private launchSelectedLevel(): void {
    const world = WORLDS[this.selectedWorldIndex];
    const worldUnlocked =
      world.unlockedByDefault || this.unlockedIds.includes(world.id) || isDebugUnlockAll();
    if (!worldUnlocked) return;

    const lvl = world.levels[this.selectedLevelIndex] ?? world.levels.find((l) => l.implemented);
    if (lvl && lvl.implemented && (saveSystem.isLevelUnlocked(lvl.id) || isDebugUnlockAll())) {
      audioSystem.playCoin();
      audioSystem.startMusic(resolveWorldMusicTrack(world.id));
      this.scene.start(SCENES.LEVEL, { levelId: lvl.id });
    }
  }
}
