import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  SCENES,
  setupHdCamera,
  uiTextStyle,
} from '@/core/Constants';
import { EventBus } from '@/core/EventBus';
import {
  type AlbumGlobalProgress,
  type AlbumWorldProgress,
  buildAlbumProgress,
  type SouvenirEntryWithStatus,
} from '@/data/souvenirs';
import { audioSystem } from '@/systems/AudioSystem';
import { saveSystem } from '@/systems/SaveSystem';

export interface MemoryAlbumSceneData {
  returnScene?: string;
  initialWorldId?: number;
}

interface WorldTabEntry {
  worldId: number;
  bg: Phaser.GameObjects.Rectangle;
  topAccent: Phaser.GameObjects.Rectangle;
  codeText: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
}

const SHORT_WORLD_LABELS: Readonly<Record<number, string>> = {
  1: 'Beginning',
  2: 'Toscana',
  3: 'Casa',
  4: 'Europa',
  5: 'Monti',
  6: 'Giappone',
  7: 'Lontani',
  8: 'Scozia',
};

export class MemoryAlbumScene extends Phaser.Scene {
  private returnScene: string = SCENES.TITLE;
  private albumProgress!: AlbumGlobalProgress;
  private selectedWorldIndex = 0;

  private worldTabs: WorldTabEntry[] = [];
  private worldSummaryContainer!: Phaser.GameObjects.Container;
  private contentContainer!: Phaser.GameObjects.Container;
  private detailModalContainer: Phaser.GameObjects.Container | null = null;
  private modalSouvenirIndex = -1;

  constructor() {
    super(SCENES.MEMORY_ALBUM);
  }

  create(data?: MemoryAlbumSceneData): void {
    setupHdCamera(this);
    EventBus.emit('scene:active', { scene: SCENES.MEMORY_ALBUM });

    this.returnScene = data?.returnScene ?? SCENES.TITLE;
    this.albumProgress = buildAlbumProgress(saveSystem.loadSave());
    this.worldTabs = [];
    this.detailModalContainer = null;
    this.modalSouvenirIndex = -1;

    const initialIndex =
      data?.initialWorldId != null
        ? Math.max(
            0,
            this.albumProgress.worlds.findIndex((w) => w.worldId === data.initialWorldId),
          )
        : 0;
    this.selectedWorldIndex = initialIndex;

    this.drawBackdrop();
    this.drawHeader();
    this.drawWorldTabs();

    this.worldSummaryContainer = this.add.container(0, 0).setDepth(15);
    this.contentContainer = this.add.container(0, 0).setDepth(16);

    this.drawFooter();
    this.selectWorld(this.selectedWorldIndex);
    this.bindKeyboard();
  }

  private drawBackdrop(): void {
    const gfx = this.add.graphics();
    gfx.fillGradientStyle(0x0b0917, 0x0b0917, 0x221b3f, 0x221b3f, 1);
    gfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle starry background matching TitleScene & WorldMapScene
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 173 + 29) % (GAME_WIDTH - 24)) + 12;
      const sy = ((i * 97 + 41) % (GAME_HEIGHT - 80)) + 54;
      const size = i % 4 === 0 ? 2.5 : 1.5;
      this.add.rectangle(
        sx,
        sy,
        size,
        size,
        i % 3 === 0 ? 0xffd166 : 0xffffff,
        0.35 + (i % 3) * 0.12,
      );
    }
  }

  private drawHeader(): void {
    const headerBg = this.add
      .rectangle(GAME_WIDTH / 2, 25, GAME_WIDTH, 50, 0x0d0b1e, 0.95)
      .setDepth(20);
    headerBg.setStrokeStyle(1, 0x3b3363);

    // Back button
    const backLabel =
      this.returnScene === SCENES.WORLD_MAP ? '← MAPPA' : '← TITOLO';
    const backBtn = this.add
      .rectangle(76, 25, 128, 34, 0x2a2447)
      .setStrokeStyle(1.5, 0x7664bd)
      .setInteractive({ useHandCursor: true })
      .setDepth(21);

    const backText = this.add
      .text(
        76,
        25,
        backLabel,
        uiTextStyle({
          fontSize: '13px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5)
      .setDepth(22);

    backBtn.on('pointerover', () => {
      backBtn.setFillStyle(0x3f356e);
      backText.setScale(1.03);
    });
    backBtn.on('pointerout', () => {
      backBtn.setFillStyle(0x2a2447);
      backText.setScale(1);
    });
    backBtn.on('pointerdown', () => {
      this.goBack();
    });

    // Title
    this.add
      .text(
        156,
        25,
        'ALBUM DEI RICORDI',
        uiTextStyle({
          fontSize: '18px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0, 0.5)
      .setDepth(22);

    // Global progress summary pill
    const p = this.albumProgress;
    const summaryText = `★ ${p.totalStars}/${p.totalPossibleStars}   ● Monete: ${p.totalCoins}   ◈ Souvenir: ${p.unlockedSouvenirs}/${p.totalSouvenirs}   ✦ Medaglie: ${p.earnedMedals}/${p.totalMedals}`;

    this.add
      .rectangle(692, 25, 496, 32, 0x171330, 0.95)
      .setStrokeStyle(1.5, 0x494075)
      .setDepth(21);

    this.add
      .text(
        692,
        25,
        summaryText,
        uiTextStyle({
          fontSize: '12px',
          color: '#ffe599',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5)
      .setDepth(22);
  }

  private drawWorldTabs(): void {
    const worlds = this.albumProgress.worlds;
    const marginX = 16;
    const gap = 6;
    const totalW = GAME_WIDTH - marginX * 2;
    const tabW = Math.floor((totalW - gap * (worlds.length - 1)) / worlds.length);
    const tabH = 38;
    const y = 75;

    worlds.forEach((world, idx) => {
      const x = marginX + tabW / 2 + idx * (tabW + gap);

      const bg = this.add
        .rectangle(x, y, tabW, tabH, 0x1a1533)
        .setStrokeStyle(1.5, 0x3b3460)
        .setInteractive({ useHandCursor: true })
        .setDepth(20);

      const topAccent = this.add
        .rectangle(x, y - tabH / 2 + 2, tabW - 4, 3, world.accentHex, 0.35)
        .setDepth(21);

      const countStr = world.implemented
        ? `${world.unlockedSouvenirsCount}/${world.totalSouvenirsCount}`
        : '⏳';
      const codeText = this.add
        .text(
          x,
          y - 7,
          `M${world.worldId} · ${countStr}`,
          uiTextStyle({
            fontSize: '11px',
            color: world.implemented ? '#ffffff' : '#9c98bd',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5)
        .setDepth(22);

      const shortLabel =
        SHORT_WORLD_LABELS[world.worldId] ??
        (world.worldName.length > 10 ? `${world.worldName.slice(0, 9)}…` : world.worldName);

      const nameText = this.add
        .text(
          x,
          y + 9,
          shortLabel,
          uiTextStyle({
            fontSize: '10px',
            color: world.implemented ? '#d0cbe8' : '#7b779c',
          }),
        )
        .setOrigin(0.5)
        .setDepth(22);

      bg.on('pointerdown', () => {
        if (this.detailModalContainer) return;
        if (this.selectedWorldIndex !== idx) {
          audioSystem.playSwap();
          this.selectWorld(idx);
        }
      });

      this.worldTabs.push({
        worldId: world.worldId,
        bg,
        topAccent,
        codeText,
        nameText,
      });
    });
  }

  private selectWorld(index: number): void {
    const count = this.albumProgress.worlds.length;
    this.selectedWorldIndex = ((index % count) + count) % count;
    const world = this.albumProgress.worlds[this.selectedWorldIndex];

    // Refresh tab visual state
    this.worldTabs.forEach((tab, idx) => {
      const w = this.albumProgress.worlds[idx];
      const isSelected = idx === this.selectedWorldIndex;
      if (isSelected) {
        tab.bg
          .setFillStyle(0x2d2554)
          .setStrokeStyle(2, w.accentHex);
        tab.topAccent.setAlpha(1);
        tab.codeText.setColor('#ffffff');
        tab.nameText.setColor(w.accentColor);
      } else {
        tab.bg
          .setFillStyle(w.implemented ? 0x1a1533 : 0x141126)
          .setStrokeStyle(1.5, w.implemented ? 0x3b3460 : 0x2b2645);
        tab.topAccent.setAlpha(w.implemented ? 0.45 : 0.2);
        tab.codeText.setColor(w.implemented ? '#dcd8f2' : '#8580a8');
        tab.nameText.setColor(w.implemented ? '#aba5cc' : '#6c688c');
      }
    });

    this.renderWorldSummary(world);
    if (world.implemented && world.souvenirs.length > 0) {
      this.renderPolaroidGrid(world);
    } else {
      this.renderFutureWorldPreview(world);
    }
  }

  private renderWorldSummary(world: AlbumWorldProgress): void {
    this.worldSummaryContainer.removeAll(true);

    const panelY = 124;
    const panel = this.add
      .rectangle(GAME_WIDTH / 2, panelY, GAME_WIDTH - 32, 48, 0x15112b, 0.94)
      .setStrokeStyle(1.5, world.accentHex, 0.65);

    const titleText = this.add.text(
      28,
      panelY - 17,
      `MONDO ${world.worldId} · ${world.worldName.toUpperCase()}`,
      uiTextStyle({
        fontSize: '14px',
        color: world.accentColor,
        fontStyle: 'bold',
      }),
    );

    const subLine = world.implemented
      ? `${world.italianSubtitle} · ◈ ${world.unlockedSouvenirsCount}/${world.totalSouvenirsCount} Souvenir`
      : world.italianSubtitle;

    const subtitleText = this.add.text(
      28,
      panelY + 2,
      subLine,
      uiTextStyle({
        fontSize: '11.5px',
        color: '#d9d4f2',
      }),
    );

    this.worldSummaryContainer.add([panel, titleText, subtitleText]);

    if (world.implemented) {
      // Per-level medals strip on the right side
      const implementedLevels = world.levels.filter((l) => l.implemented);
      const chipW = 156;
      const chipH = 36;
      const chipGap = 8;
      const totalChipsW =
        implementedLevels.length * chipW +
        Math.max(0, implementedLevels.length - 1) * chipGap;
      const startX = GAME_WIDTH - 24 - totalChipsW + chipW / 2;

      implementedLevels.forEach((lvl, idx) => {
        const cx = startX + idx * (chipW + chipGap);
        const chipBg = this.add
          .rectangle(
            cx,
            panelY,
            chipW,
            chipH,
            lvl.completed ? 0x221d42 : 0x1a1730,
          )
          .setStrokeStyle(1.5, lvl.completed ? 0x62559e : 0x373257);

        const shortLvlName =
          lvl.name.length > 14 ? `${lvl.name.slice(0, 13)}…` : lvl.name;
        const lvlHeader = this.add
          .text(
            cx,
            panelY - 8,
            `${lvl.code} ${shortLvlName}`,
            uiTextStyle({
              fontSize: '10.5px',
              color: lvl.completed ? '#ffffff' : '#9c98bd',
              fontStyle: 'bold',
            }),
          )
          .setOrigin(0.5);

        const m = lvl.medals;
        const mStar = this.add
          .text(
            cx - 46,
            panelY + 8,
            '★',
            uiTextStyle({
              fontSize: '12px',
              color: m.completed ? '#ffd166' : '#4a4569',
              fontStyle: 'bold',
            }),
          )
          .setOrigin(0.5);

        const mSouv = this.add
          .text(
            cx - 26,
            panelY + 8,
            '◈',
            uiTextStyle({
              fontSize: '12px',
              color: m.allSouvenirs ? '#49e2ff' : '#4a4569',
              fontStyle: 'bold',
            }),
          )
          .setOrigin(0.5);

        const mCoin = this.add
          .text(
            cx - 6,
            panelY + 8,
            '●',
            uiTextStyle({
              fontSize: '12px',
              color: m.highCoins ? '#ffb84d' : '#4a4569',
              fontStyle: 'bold',
            }),
          )
          .setOrigin(0.5);

        const countTxt = this.add
          .text(
            cx + 38,
            panelY + 8,
            `${lvl.souvenirsCollected}/${lvl.totalSouvenirs} · ${m.earnedCount}/3`,
            uiTextStyle({
              fontSize: '10px',
              color: '#cfc9e8',
            }),
          )
          .setOrigin(0.5);

        this.worldSummaryContainer.add([
          chipBg,
          lvlHeader,
          mStar,
          mSouv,
          mCoin,
          countTxt,
        ]);
      });
    } else {
      const statusBadge = this.add
        .rectangle(GAME_WIDTH - 134, panelY, 212, 30, 0x261f47)
        .setStrokeStyle(1.5, world.accentHex, 0.7);
      const statusText = this.add
        .text(
          GAME_WIDTH - 134,
          panelY,
          world.worldUnlocked ? '✦ SBLOCCATO · IN ARRIVO' : '🔒 CAPITOLO FUTURO',
          uiTextStyle({
            fontSize: '11px',
            color: world.accentColor,
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      this.worldSummaryContainer.add([statusBadge, statusText]);
    }
  }

  private renderPolaroidGrid(world: AlbumWorldProgress): void {
    this.contentContainer.removeAll(true);

    const cols = 3;
    const cardW = 300;
    const cardH = 108;
    const gapX = 14;
    const gapY = 10;
    const gridW = cols * cardW + (cols - 1) * gapX;
    const startX = (GAME_WIDTH - gridW) / 2 + cardW / 2;
    const startY = 158 + cardH / 2;

    world.souvenirs.forEach((souvenir, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);

      const card = this.createPolaroidCard(souvenir, cx, cy, cardW, cardH, idx);
      this.contentContainer.add(card);
    });
  }

  private createPolaroidCard(
    souvenir: SouvenirEntryWithStatus,
    cx: number,
    cy: number,
    cardW: number,
    cardH: number,
    indexInWorld: number,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(cx, cy);
    const unlocked = souvenir.unlocked;

    // Outer card shell
    const bgFill = unlocked ? 0x1e193b : 0x141226;
    const borderCol = unlocked ? souvenir.badge.accentHex : 0x353154;
    const cardBg = this.add
      .rectangle(0, 0, cardW, cardH, bgFill, 0.96)
      .setStrokeStyle(unlocked ? 2 : 1.5, borderCol)
      .setInteractive({ useHandCursor: true });

    // Left Polaroid photo frame (84 x 90)
    const photoX = -cardW / 2 + 52;
    const photoY = 0;
    const polaroidPaper = this.add
      .rectangle(photoX, photoY, 82, 90, unlocked ? 0xf6f1e7 : 0x221f38)
      .setStrokeStyle(1, unlocked ? 0xd9cfc0 : 0x3b365c);

    const photoWindow = this.add.rectangle(
      photoX,
      photoY - 8,
      70,
      62,
      unlocked ? 0x17132e : 0x0e0c1c,
    );

    const items: Phaser.GameObjects.GameObject[] = [cardBg, polaroidPaper, photoWindow];

    if (unlocked) {
      // Soft tinted backdrop inside Polaroid photo
      const photoTint = this.add.rectangle(
        photoX,
        photoY - 8,
        70,
        62,
        souvenir.badge.accentHex,
        0.16,
      );
      const portrait = this.add
        .image(photoX, photoY - 7, 'portraits', souvenir.badge.portraitFrame)
        .setScale(0.31);
      const miniSouvenir = this.add
        .image(photoX + 22, photoY + 11, 'collectibles', 4)
        .setScale(0.32);
      const photoCaption = this.add
        .text(
          photoX,
          photoY + 33,
          `${souvenir.levelCode} · #${souvenir.orderInWorld}`,
          uiTextStyle({
            fontSize: '9.5px',
            color: '#2c2545',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);

      items.push(photoTint, portrait, miniSouvenir, photoCaption);
    } else {
      // Mysterious shadow silhouette for locked Polaroid
      const shadowIcon = this.add
        .image(photoX, photoY - 8, 'collectibles', 4)
        .setScale(0.62)
        .setTint(0x282342)
        .setAlpha(0.6);
      const questionMark = this.add
        .text(
          photoX,
          photoY - 8,
          '?',
          uiTextStyle({
            fontSize: '28px',
            color: '#6b6594',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      const lockedCaption = this.add
        .text(
          photoX,
          photoY + 33,
          `${souvenir.levelCode} · ???`,
          uiTextStyle({
            fontSize: '9.5px',
            color: '#767199',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);

      items.push(shadowIcon, questionMark, lockedCaption);
    }

    // Right column text
    const textLeft = -cardW / 2 + 102;
    const textWrapW = cardW - 114;

    if (unlocked) {
      const badgeLine = this.add.text(
        textLeft,
        -cardH / 2 + 10,
        `${souvenir.badge.symbol} ${souvenir.levelCode} · ${souvenir.badge.tag}`,
        uiTextStyle({
          fontSize: '10px',
          color: souvenir.badge.accentColor,
          fontStyle: 'bold',
        }),
      );

      const titleLine = this.add.text(
        textLeft,
        -cardH / 2 + 26,
        souvenir.title,
        uiTextStyle({
          fontSize: '12.5px',
          color: '#ffffff',
          fontStyle: 'bold',
          wordWrap: { width: textWrapW },
        }),
      );

      const previewDesc =
        souvenir.description.length > 68
          ? `${souvenir.description.slice(0, 65).trimEnd()}…`
          : souvenir.description;

      const descLine = this.add.text(
        textLeft,
        -cardH / 2 + 57,
        previewDesc,
        uiTextStyle({
          fontSize: '10px',
          color: '#cfc9e8',
          wordWrap: { width: textWrapW },
          lineSpacing: 1,
        }),
      );

      const tapHint = this.add
        .text(
          cardW / 2 - 10,
          cardH / 2 - 10,
          'Apri ▸',
          uiTextStyle({
            fontSize: '10px',
            color: '#ffd166',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(1, 0.5);

      items.push(badgeLine, titleLine, descLine, tapHint);
    } else {
      const lockedTag = this.add.text(
        textLeft,
        -cardH / 2 + 12,
        '🔒 RICORDO NASCOSTO',
        uiTextStyle({
          fontSize: '10px',
          color: '#8882b0',
          fontStyle: 'bold',
        }),
      );

      const mysteryTitle = this.add.text(
        textLeft,
        -cardH / 2 + 30,
        `Polaroid #${souvenir.orderInWorld}`,
        uiTextStyle({
          fontSize: '13px',
          color: '#b4afd4',
          fontStyle: 'bold',
        }),
      );

      const clueText = this.add.text(
        textLeft,
        -cardH / 2 + 54,
        souvenir.lockedHint,
        uiTextStyle({
          fontSize: '11px',
          color: '#49e2ff',
          wordWrap: { width: textWrapW },
          lineSpacing: 2,
        }),
      );

      items.push(lockedTag, mysteryTitle, clueText);
    }

    container.add(items);

    cardBg.on('pointerover', () => {
      if (this.detailModalContainer) return;
      cardBg.setFillStyle(unlocked ? 0x292252 : 0x1d1936, 1);
      container.setScale(1.015);
    });
    cardBg.on('pointerout', () => {
      cardBg.setFillStyle(bgFill, 0.96);
      container.setScale(1);
    });
    cardBg.on('pointerdown', () => {
      if (this.detailModalContainer) return;
      audioSystem.playSwap();
      this.openSouvenirModal(indexInWorld);
    });

    return container;
  }

  private renderFutureWorldPreview(world: AlbumWorldProgress): void {
    this.contentContainer.removeAll(true);

    const cx = GAME_WIDTH / 2;
    const cy = 330;

    const panel = this.add
      .rectangle(cx, cy, 700, 286, 0x171330, 0.95)
      .setStrokeStyle(2, world.accentHex, 0.75);

    const title = this.add
      .text(
        cx,
        cy - 104,
        `MONDO ${world.worldId} · ${world.worldName.toUpperCase()}`,
        uiTextStyle({
          fontSize: '20px',
          color: world.accentColor,
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    const subtitle = this.add
      .text(
        cx,
        cy - 74,
        world.italianSubtitle,
        uiTextStyle({
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    const theme = this.add
      .text(
        cx,
        cy - 44,
        world.themeSummary,
        uiTextStyle({
          fontSize: '12.5px',
          color: '#cfc9e8',
          align: 'center',
          wordWrap: { width: 610 },
        }),
      )
      .setOrigin(0.5);

    const nodes: Phaser.GameObjects.GameObject[] = [panel, title, subtitle, theme];

    // 3 decorative Polaroid placeholders for future memories
    const placeholderOffsets = [-156, 0, 156];
    placeholderOffsets.forEach((dx, i) => {
      const px = cx + dx;
      const py = cy + 36;
      const frame = this.add
        .rectangle(px, py, 114, 108, 0x201b3d)
        .setStrokeStyle(1.5, world.accentHex, 0.45);
      const inner = this.add.rectangle(px, py - 10, 96, 68, 0x110e24);
      const q = this.add
        .text(
          px,
          py - 10,
          '?',
          uiTextStyle({
            fontSize: '28px',
            color: world.accentColor,
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5)
        .setAlpha(0.7);
      const cap = this.add
        .text(
          px,
          py + 38,
          `${world.worldId}-${i + 1} · In arrivo`,
          uiTextStyle({
            fontSize: '10px',
            color: '#9c98bd',
          }),
        )
        .setOrigin(0.5);
      nodes.push(frame, inner, q, cap);
    });

    const footerNote = this.add
      .text(
        cx,
        cy + 116,
        world.worldUnlocked
          ? 'Capitolo già sbloccato! Le Polaroid arriveranno con i prossimi aggiornamenti.'
          : `Completa il Mondo ${world.worldId - 1} per sbloccare questo capitolo nella Mappa dei Mondi.`,
        uiTextStyle({
          fontSize: '12px',
          color: '#ffe599',
        }),
      )
      .setOrigin(0.5);

    nodes.push(footerNote);
    this.contentContainer.add(nodes);
  }

  private openSouvenirModal(souvenirIndex: number): void {
    this.closeSouvenirModal();

    const world = this.albumProgress.worlds[this.selectedWorldIndex];
    if (!world || world.souvenirs.length === 0) return;

    const count = world.souvenirs.length;
    this.modalSouvenirIndex = ((souvenirIndex % count) + count) % count;
    const souvenir = world.souvenirs[this.modalSouvenirIndex];
    const unlocked = souvenir.unlocked;

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const modal = this.add.container(cx, cy).setDepth(50);

    const backdrop = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x070512, 0.82)
      .setInteractive();
    backdrop.on('pointerdown', () => this.closeSouvenirModal());

    const panelW = 700;
    const panelH = 356;
    const panel = this.add
      .rectangle(0, 0, panelW, panelH, 0x181332, 0.99)
      .setStrokeStyle(3, unlocked ? souvenir.badge.accentHex : 0x56507d)
      .setInteractive(); // Prevent clicks inside panel from closing modal

    // Large Polaroid frame on the left
    const polX = -212;
    const polY = -12;
    const polPaper = this.add
      .rectangle(polX, polY, 198, 232, unlocked ? 0xf6f1e7 : 0x221f38)
      .setStrokeStyle(2, unlocked ? 0xd9cfc0 : 0x45406b);
    const polWindow = this.add.rectangle(
      polX,
      polY - 20,
      174,
      158,
      unlocked ? 0x16122c : 0x0d0b1a,
    );

    const modalItems: Phaser.GameObjects.GameObject[] = [
      backdrop,
      panel,
      polPaper,
      polWindow,
    ];

    if (unlocked) {
      const tint = this.add.rectangle(
        polX,
        polY - 20,
        174,
        158,
        souvenir.badge.accentHex,
        0.18,
      );
      const portrait = this.add
        .image(polX, polY - 18, 'portraits', souvenir.badge.portraitFrame)
        .setScale(0.74);
      const sparkle = this.add
        .image(polX + 58, polY + 34, 'collectibles', 4)
        .setScale(0.68);
      const caption = this.add
        .text(
          polX,
          polY + 86,
          `Mondo ${souvenir.worldId} · ${souvenir.levelCode} · #${souvenir.orderInWorld}`,
          uiTextStyle({
            fontSize: '12px',
            color: '#2c2545',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      modalItems.push(tint, portrait, sparkle, caption);
    } else {
      const shadow = this.add
        .image(polX, polY - 20, 'collectibles', 4)
        .setScale(1.35)
        .setTint(0x282342)
        .setAlpha(0.55);
      const q = this.add
        .text(
          polX,
          polY - 20,
          '?',
          uiTextStyle({
            fontSize: '58px',
            color: '#736d9e',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      const caption = this.add
        .text(
          polX,
          polY + 86,
          `${souvenir.levelCode} · NON TROVATO`,
          uiTextStyle({
            fontSize: '11.5px',
            color: '#8882b0',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      modalItems.push(shadow, q, caption);
    }

    // Right side details
    const detailLeft = -88;
    const detailWrapW = 412;

    const topMeta = this.add.text(
      detailLeft,
      -140,
      unlocked
        ? `${souvenir.badge.symbol} MONDO ${souvenir.worldId} · ${souvenir.levelCode} ${souvenir.levelName.toUpperCase()}`
        : `🔒 MONDO ${souvenir.worldId} · RICORDO BLOCCATO`,
      uiTextStyle({
        fontSize: '12px',
        color: unlocked ? souvenir.badge.accentColor : '#948ec2',
        fontStyle: 'bold',
      }),
    );

    const heading = this.add.text(
      detailLeft,
      -114,
      unlocked ? souvenir.title : `Polaroid Nascosta #${souvenir.orderInWorld}`,
      uiTextStyle({
        fontSize: '21px',
        color: unlocked ? '#ffd166' : '#d2cde8',
        fontStyle: 'bold',
        wordWrap: { width: detailWrapW },
      }),
    );

    const divider = this.add
      .rectangle(detailLeft + detailWrapW / 2, -52, detailWrapW, 1.5, 0x3b3460)
      .setOrigin(0.5);

    const bodyText = unlocked
      ? souvenir.description
      : `${souvenir.lockedHint}\n\nEsplora piattaforme elevate, muri segreti con Matteo [E] e terminali/Mappa Tattica con Gloria [E] per raccogliere questa Polaroid!`;

    const body = this.add.text(
      detailLeft,
      -38,
      bodyText,
      uiTextStyle({
        fontSize: '14.5px',
        color: unlocked ? '#f2efff' : '#cfc9e8',
        wordWrap: { width: detailWrapW },
        lineSpacing: 7,
      }),
    );

    const statusPill = this.add.text(
      detailLeft,
      86,
      unlocked
        ? `◈ Ricordo sbloccato · ${souvenir.badge.tag}`
        : `◈ Indizio: ${souvenir.lockedHint}`,
      uiTextStyle({
        fontSize: '12px',
        color: unlocked ? '#7bf1e8' : '#49e2ff',
        fontStyle: 'bold',
      }),
    );

    modalItems.push(topMeta, heading, divider, body, statusPill);

    // Bottom navigation buttons: Prev, Close, Next
    const btnY = 140;
    const prevBtn = this.createModalButton(-212, btnY, 156, 36, '← PRECEDENTE', 0x282145, 0x6c5ea8, () => {
      audioSystem.playSwap();
      this.openSouvenirModal(this.modalSouvenirIndex - 1);
    });
    const closeBtn = this.createModalButton(0, btnY, 152, 36, 'CHIUDI', 0xd9486b, 0xffa6bc, () => {
      audioSystem.playSwap();
      this.closeSouvenirModal();
    });
    const nextBtn = this.createModalButton(212, btnY, 156, 36, 'SUCCESSIVO →', 0x282145, 0x6c5ea8, () => {
      audioSystem.playSwap();
      this.openSouvenirModal(this.modalSouvenirIndex + 1);
    });

    modalItems.push(...prevBtn, ...closeBtn, ...nextBtn);
    modal.add(modalItems);
    this.detailModalContainer = modal;
  }

  private createModalButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fillColor: number,
    borderColor: number,
    onClick: () => void,
  ): Phaser.GameObjects.GameObject[] {
    const rect = this.add
      .rectangle(x, y, w, h, fillColor)
      .setStrokeStyle(2, borderColor)
      .setInteractive({ useHandCursor: true });

    const text = this.add
      .text(
        x,
        y,
        label,
        uiTextStyle({
          fontSize: '13px',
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

    return [rect, text];
  }

  private closeSouvenirModal(): void {
    if (this.detailModalContainer) {
      this.detailModalContainer.destroy(true);
      this.detailModalContainer = null;
      this.modalSouvenirIndex = -1;
    }
  }

  private drawFooter(): void {
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 14, GAME_WIDTH, 28, 0x0d0b1e, 0.9)
      .setDepth(20);

    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 14,
        '← → Cambia Mondo  ·  Tocca/Clicca una Polaroid per aprirla  ·  ESC Indietro',
        uiTextStyle({
          fontSize: '11.5px',
          color: '#b7b1d6',
        }),
      )
      .setOrigin(0.5)
      .setDepth(21);
  }

  private bindKeyboard(): void {
    this.input.keyboard?.on('keydown-LEFT', () => {
      audioSystem.playSwap();
      if (this.detailModalContainer) {
        this.openSouvenirModal(this.modalSouvenirIndex - 1);
      } else {
        this.selectWorld(this.selectedWorldIndex - 1);
      }
    });

    this.input.keyboard?.on('keydown-RIGHT', () => {
      audioSystem.playSwap();
      if (this.detailModalContainer) {
        this.openSouvenirModal(this.modalSouvenirIndex + 1);
      } else {
        this.selectWorld(this.selectedWorldIndex + 1);
      }
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.detailModalContainer) {
        audioSystem.playSwap();
        this.closeSouvenirModal();
      } else {
        this.goBack();
      }
    });
  }

  private goBack(): void {
    audioSystem.playSwap();
    this.scene.start(this.returnScene);
  }
}
