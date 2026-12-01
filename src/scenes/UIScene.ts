import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES, setupHdCamera, uiTextStyle } from '@/core/Constants';
import { EventBus, type BossHudPayload, type HudStatePayload } from '@/core/EventBus';
import { CHARACTERS } from '@/data/characters';
import type { DialogueEmotion, DialogueLine } from '@/data/types';
import { audioSystem } from '@/systems/AudioSystem';

const EMOTION_INDEX: Record<DialogueEmotion, number> = {
  neutral: 0,
  happy: 1,
  anxious: 2,
  ironic: 3,
  determined: 4,
  surprised: 5,
};

export class UIScene extends Phaser.Scene {
  private charBadgeBg!: Phaser.GameObjects.Rectangle;
  private charPortrait!: Phaser.GameObjects.Sprite;
  private charNameText!: Phaser.GameObjects.Text;
  private abilityText!: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];
  private shieldIcon!: Phaser.GameObjects.Image;
  private levelTitleText!: Phaser.GameObjects.Text;
  private souvenirText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private muteLabel!: Phaser.GameObjects.Text;

  private dialogueBox!: Phaser.GameObjects.Container;
  private dialogueSpeaker!: Phaser.GameObjects.Text;
  private dialogueBody!: Phaser.GameObjects.Text;
  private dialoguePortrait!: Phaser.GameObjects.Image;
  private dialogueLines: DialogueLine[] = [];
  private dialogueIdx = 0;
  private dialogueAutoTimer: Phaser.Time.TimerEvent | null = null;

  private souvenirToast!: Phaser.GameObjects.Container;
  private souvenirToastTitle!: Phaser.GameObjects.Text;
  private souvenirToastDesc!: Phaser.GameObjects.Text;

  private touchContainer!: Phaser.GameObjects.Container;
  private touchVisible = false;

  private pauseOverlay!: Phaser.GameObjects.Container;
  private bossBarContainer!: Phaser.GameObjects.Container;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossPhaseText!: Phaser.GameObjects.Text;
  private bossHintText!: Phaser.GameObjects.Text;
  private bossPips: Phaser.GameObjects.Rectangle[] = [];
  private currentLevelId = 'world1_level1';
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super(SCENES.UI);
  }

  create(data?: { levelId?: string; levelTitle?: string }): void {
    setupHdCamera(this);
    this.unsubscribers = [];
    this.hearts = [];
    this.bossPips = [];
    this.currentLevelId = data?.levelId ?? 'world1_level1';

    this.createTopHud(data?.levelTitle ?? '1-1 · Lockdown & Messages');
    this.createBossBar();
    this.createDialogueBox();
    this.createSouvenirToast();
    this.createTouchControls();
    this.createPauseOverlay();

    this.unsubscribers.push(
      EventBus.on('hud:update', (payload) => this.applyHudState(payload)),
      EventBus.on('boss:update', (payload) => this.applyBossHud(payload)),
      EventBus.on('dialogue:show', (payload) =>
        this.showDialogue(payload.lines, payload.autoCloseMs),
      ),
      EventBus.on('dialogue:hide', () => this.hideDialogue()),
      EventBus.on('souvenir:collected', (payload) =>
        this.showSouvenirToast(payload.title, payload.description),
      ),
      EventBus.on('audio:mute-changed', ({ muted }) => {
        this.muteLabel?.setText(muted ? '🔇' : '🔊');
      }),
      EventBus.on('level:pause-state', ({ paused }) => {
        this.pauseOverlay?.setVisible(paused);
      }),
    );

    this.events.once('shutdown', () => this.cleanup());
    EventBus.emit('ui:ready');
  }

  private createTopHud(initialTitle: string): void {
    // Top translucent bar
    this.add.rectangle(GAME_WIDTH / 2, 26, GAME_WIDTH, 52, 0x0d0b1e, 0.86).setDepth(10);

    // Character badge
    this.charBadgeBg = this.add
      .rectangle(116, 26, 212, 40, 0x1a2c38)
      .setStrokeStyle(1.5, 0x48a89f)
      .setDepth(11)
      .setInteractive({ useHandCursor: true });
    this.charBadgeBg.on('pointerdown', () => {
      EventBus.emit('touch:input', { swapPressed: true });
    });

    this.charPortrait = this.add
      .sprite(34, 26, 'portraits', 0)
      .setScale(0.21)
      .setDepth(12);

    this.charNameText = this.add
      .text(
        58,
        10,
        'MATTEO',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setDepth(12);

    this.abilityText = this.add
      .text(
        58,
        28,
        '[E] Esplora',
        uiTextStyle({
          fontSize: '11px',
          color: '#8debe2',
        }),
      )
      .setDepth(12);

    // Hearts (3 HP) + Shield badge
    for (let i = 0; i < 3; i++) {
      const heart = this.add
        .image(252 + i * 28, 26, 'collectibles', 5)
        .setScale(0.425)
        .setDepth(12);
      this.hearts.push(heart);
    }
    this.shieldIcon = this.add
      .image(342, 26, 'interactive_blocks', 2)
      .setScale(0.42)
      .setDepth(12)
      .setVisible(false);

    // Center level title + souvenirs
    this.levelTitleText = this.add
      .text(
        GAME_WIDTH / 2 + 24,
        15,
        initialTitle,
        uiTextStyle({
          fontSize: '13px',
          color: '#d9d4f2',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5)
      .setDepth(12);

    this.souvenirText = this.add
      .text(
        GAME_WIDTH / 2 + 24,
        36,
        '◈ Souvenir: 0/3',
        uiTextStyle({
          fontSize: '12px',
          color: '#49e2ff',
        }),
      )
      .setOrigin(0.5)
      .setDepth(12);

    // Right stats & quick action buttons
    this.coinText = this.add
      .text(
        GAME_WIDTH - 172,
        26,
        '● 0',
        uiTextStyle({
          fontSize: '16px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(1, 0.5)
      .setDepth(12);

    // Touch controls toggle button
    const touchBtn = this.add
      .rectangle(GAME_WIDTH - 126, 26, 40, 30, 0x262045)
      .setStrokeStyle(1.5, 0x5c508a)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.add
      .text(
        GAME_WIDTH - 126,
        26,
        'PAD',
        uiTextStyle({
          fontSize: '11px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5)
      .setDepth(13);
    touchBtn.on('pointerdown', () => {
      this.touchVisible = !this.touchVisible;
      this.touchContainer.setVisible(this.touchVisible);
    });

    // Mute toggle
    const muteBtn = this.add
      .rectangle(GAME_WIDTH - 78, 26, 36, 30, 0x262045)
      .setStrokeStyle(1.5, 0x5c508a)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.muteLabel = this.add
      .text(
        GAME_WIDTH - 78,
        26,
        audioSystem.isMuted() ? '🔇' : '🔊',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffffff',
        }),
      )
      .setOrigin(0.5)
      .setDepth(13);
    muteBtn.on('pointerdown', () => {
      audioSystem.toggleMute();
    });

    // Pause button
    const pauseBtn = this.add
      .rectangle(GAME_WIDTH - 32, 26, 40, 30, 0x3b3166)
      .setStrokeStyle(1.5, 0x7664bd)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.add
      .text(
        GAME_WIDTH - 32,
        26,
        'II',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5)
      .setDepth(13);
    pauseBtn.on('pointerdown', () => EventBus.emit('level:pause-toggle'));
  }

  private applyHudState(payload: HudStatePayload): void {
    const stats = CHARACTERS[payload.characterId];
    this.charPortrait.setTexture('portraits', payload.characterId === 'matteo' ? 0 : 6);
    this.charBadgeBg.setStrokeStyle(1.5, stats.accentHex);
    this.charNameText.setText(stats.name.toUpperCase());
    this.abilityText.setText(
      payload.characterId === 'matteo' ? '[E] Esplora' : '[E] Strategia',
    );

    this.hearts.forEach((h, idx) => {
      h.setAlpha(idx < payload.hp ? 1 : 0.22);
    });
    this.shieldIcon?.setVisible(Boolean(payload.hasShield));

    this.levelTitleText.setText(payload.levelTitle);
    this.souvenirText.setText(
      `◈ Souvenir: ${payload.souvenirsCollected}/${payload.souvenirsTotal}`,
    );
    this.coinText.setText(`● ${payload.coins}`);
  }

  private createBossBar(): void {
    const container = this.add
      .container(GAME_WIDTH / 2, 76)
      .setDepth(20)
      .setVisible(false);

    const bg = this.add
      .rectangle(0, 0, 540, 38, 0x140e28, 0.9)
      .setStrokeStyle(1.5, 0xff4d79, 0.9);

    this.bossNameText = this.add
      .text(
        -254,
        -12,
        'BOSS',
        uiTextStyle({
          fontSize: '12px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0, 0);

    this.bossPhaseText = this.add
      .text(
        254,
        -12,
        'FASE 1/3',
        uiTextStyle({
          fontSize: '11px',
          color: '#ff85b3',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(1, 0);

    this.bossHintText = this.add
      .text(
        254,
        5,
        '',
        uiTextStyle({
          fontSize: '11px',
          color: '#49e2ff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(1, 0);

    container.add([bg, this.bossNameText, this.bossPhaseText, this.bossHintText]);

    const pipCount = 6;
    const pipWidth = 36;
    const pipGap = 6;
    const startX = -252;
    for (let i = 0; i < pipCount; i++) {
      const pip = this.add
        .rectangle(startX + i * (pipWidth + pipGap) + pipWidth / 2, 9, pipWidth, 9, 0xff3b7f)
        .setStrokeStyle(1, 0xffb3c9, 0.7);
      this.bossPips.push(pip);
      container.add(pip);
    }

    this.bossBarContainer = container;
  }

  private applyBossHud(payload: BossHudPayload): void {
    if (!this.bossBarContainer) return;
    if (!payload.active) {
      this.bossBarContainer.setVisible(false);
      return;
    }

    this.bossBarContainer.setVisible(true);
    this.bossNameText.setText(payload.name);
    this.bossPhaseText.setText(`FASE ${payload.phase}/3`);
    this.bossHintText.setText(payload.shieldHint ?? '');

    this.bossPips.forEach((pip, idx) => {
      if (idx >= payload.maxHp) {
        pip.setVisible(false);
        return;
      }
      pip.setVisible(true);
      const filled = idx < payload.hp;
      const fill = payload.shieldActive ? 0x49e2ff : filled ? 0xff3b7f : 0x2b2247;
      pip.setFillStyle(fill, filled ? 1 : 0.45);
    });
  }

  private createDialogueBox(): void {
    const container = this.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT - 60)
      .setDepth(25)
      .setVisible(false);

    const bg = this.add
      .rectangle(0, 0, GAME_WIDTH - 48, 86, 0x131124, 0.94)
      .setStrokeStyle(2, 0x49e2ff)
      .setInteractive({ useHandCursor: true });

    this.dialogueSpeaker = this.add
      .text(
        -GAME_WIDTH / 2 + 44,
        -30,
        '',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0, 0);

    this.dialogueBody = this.add
      .text(
        -GAME_WIDTH / 2 + 44,
        -8,
        '',
        uiTextStyle({
          fontSize: '15px',
          color: '#f5f2ff',
          wordWrap: { width: GAME_WIDTH - 140 },
        }),
      )
      .setOrigin(0, 0);

    const nextHint = this.add
      .text(
        GAME_WIDTH / 2 - 42,
        24,
        '▼',
        uiTextStyle({
          fontSize: '14px',
          color: '#49e2ff',
        }),
      )
      .setOrigin(1, 0.5);

    this.dialoguePortrait = this.add
      .image(-GAME_WIDTH / 2 + 80, 2, 'portraits', 0)
      .setScale(0.4)
      .setVisible(false);

    bg.on('pointerdown', () => this.advanceDialogue());

    container.add([bg, this.dialoguePortrait, this.dialogueSpeaker, this.dialogueBody, nextHint]);
    this.dialogueBox = container;
  }

  private showDialogue(lines: DialogueLine[], autoCloseMs = 4500): void {
    if (lines.length === 0) return;
    this.dialogueLines = lines;
    this.dialogueIdx = 0;
    this.renderCurrentDialogueLine(autoCloseMs);
  }

  private renderCurrentDialogueLine(autoCloseMs = 4500): void {
    if (this.dialogueAutoTimer) {
      this.dialogueAutoTimer.remove(false);
      this.dialogueAutoTimer = null;
    }

    const line = this.dialogueLines[this.dialogueIdx];
    if (!line) {
      this.hideDialogue();
      return;
    }

    this.dialogueSpeaker.setText(line.speaker.toUpperCase());
    this.dialogueBody.setText(line.text);

    const hasPortrait = line.portrait === 'matteo' || line.portrait === 'gloria';
    if (hasPortrait) {
      const frame =
        EMOTION_INDEX[line.emotion ?? 'neutral'] + (line.portrait === 'gloria' ? 6 : 0);
      this.dialoguePortrait.setFrame(frame).setVisible(true);
    } else {
      this.dialoguePortrait.setVisible(false);
    }
    const textX = hasPortrait ? -GAME_WIDTH / 2 + 150 : -GAME_WIDTH / 2 + 44;
    this.dialogueSpeaker.setX(textX);
    this.dialogueBody.setX(textX);
    this.dialogueBody.setWordWrapWidth(hasPortrait ? GAME_WIDTH - 250 : GAME_WIDTH - 140);
    this.dialogueBox.setVisible(true);

    this.dialogueAutoTimer = this.time.delayedCall(autoCloseMs, () => {
      this.advanceDialogue(autoCloseMs);
    });
  }

  private advanceDialogue(autoCloseMs = 4200): void {
    this.dialogueIdx++;
    if (this.dialogueIdx >= this.dialogueLines.length) {
      this.hideDialogue();
    } else {
      this.renderCurrentDialogueLine(autoCloseMs);
    }
  }

  private hideDialogue(): void {
    if (this.dialogueAutoTimer) {
      this.dialogueAutoTimer.remove(false);
      this.dialogueAutoTimer = null;
    }
    this.dialogueBox.setVisible(false);
  }

  private createSouvenirToast(): void {
    const container = this.add
      .container(GAME_WIDTH / 2, 96)
      .setDepth(30)
      .setVisible(false);

    const bg = this.add
      .rectangle(0, 0, 520, 72, 0x162436, 0.96)
      .setStrokeStyle(2, 0xffd166);
    const icon = this.add.image(-224, 0, 'collectibles', 4).setScale(0.65);

    this.souvenirToastTitle = this.add
      .text(
        -188,
        -22,
        '',
        uiTextStyle({
          fontSize: '14px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0, 0);

    this.souvenirToastDesc = this.add
      .text(
        -188,
        0,
        '',
        uiTextStyle({
          fontSize: '13px',
          color: '#e0f7ff',
          wordWrap: { width: 425 },
        }),
      )
      .setOrigin(0, 0);

    container.add([bg, icon, this.souvenirToastTitle, this.souvenirToastDesc]);
    this.souvenirToast = container;
  }

  private showSouvenirToast(title: string, description: string): void {
    this.souvenirToastTitle.setText(`SOUVENIR: ${title}`);
    this.souvenirToastDesc.setText(description);
    this.souvenirToast.setVisible(true).setAlpha(0);
    this.tweens.killTweensOf(this.souvenirToast);
    this.tweens.add({
      targets: this.souvenirToast,
      alpha: 1,
      duration: 200,
      hold: 3400,
      yoyo: true,
      onComplete: () => this.souvenirToast.setVisible(false),
    });
  }

  private createTouchControls(): void {
    const isTouchDevice =
      this.sys.game.device.input.touch ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches);

    this.touchVisible = Boolean(isTouchDevice);
    const container = this.add.container(0, 0).setDepth(35).setVisible(this.touchVisible);

    // Left / Down / Right D-pad
    this.makeHoldPadButton(container, 56, GAME_HEIGHT - 56, 62, 62, '◀', (down) => {
      EventBus.emit('touch:input', { left: down });
    });
    this.makeHoldPadButton(container, 126, GAME_HEIGHT - 44, 54, 48, '▼', (down) => {
      EventBus.emit('touch:input', { down });
    });
    this.makeHoldPadButton(container, 196, GAME_HEIGHT - 56, 62, 62, '▶', (down) => {
      EventBus.emit('touch:input', { right: down });
    });

    // Swap, Ability, Jump on right side
    this.makeTapPadButton(
      container,
      GAME_WIDTH - 244,
      GAME_HEIGHT - 48,
      78,
      48,
      'CAMBIA',
      () => {
        EventBus.emit('touch:input', { swapPressed: true });
      },
    );
    this.makeTapPadButton(
      container,
      GAME_WIDTH - 156,
      GAME_HEIGHT - 48,
      82,
      48,
      'ABILITÀ',
      () => {
        EventBus.emit('touch:input', { abilityPressed: true });
      },
    );
    this.makeHoldPadButton(
      container,
      GAME_WIDTH - 60,
      GAME_HEIGHT - 60,
      84,
      84,
      'SALTA',
      (down) => {
        EventBus.emit('touch:input', { jumpPressed: down });
      },
    );

    this.touchContainer = container;
  }

  private makeHoldPadButton(
    parent: Phaser.GameObjects.Container,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    onState: (down: boolean) => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, h, 0x1c1736, 0.58)
      .setStrokeStyle(2, 0x7664bd, 0.8)
      .setInteractive();
    const txt = this.add
      .text(
        x,
        y,
        label,
        uiTextStyle({
          fontSize: '15px',
          color: '#ffffff',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    bg.on('pointerdown', () => {
      bg.setFillStyle(0x48a89f, 0.78);
      onState(true);
    });
    const release = () => {
      bg.setFillStyle(0x1c1736, 0.58);
      onState(false);
    };
    bg.on('pointerup', release);
    bg.on('pointerout', release);

    parent.add([bg, txt]);
  }

  private makeTapPadButton(
    parent: Phaser.GameObjects.Container,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    onTap: () => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, h, 0x261e47, 0.65)
      .setStrokeStyle(2, 0xf57693, 0.85)
      .setInteractive();
    const txt = this.add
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

    bg.on('pointerdown', () => {
      bg.setFillStyle(0xf57693, 0.8);
      onTap();
    });
    bg.on('pointerup', () => bg.setFillStyle(0x261e47, 0.65));
    bg.on('pointerout', () => bg.setFillStyle(0x261e47, 0.65));

    parent.add([bg, txt]);
  }

  private createPauseOverlay(): void {
    const container = this.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT / 2)
      .setDepth(50)
      .setVisible(false);

    const dim = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x090714, 0.75)
      .setInteractive();
    const card = this.add.rectangle(0, 0, 420, 260, 0x181330).setStrokeStyle(3, 0xffd166);
    const title = this.add
      .text(
        0,
        -88,
        'PAUSA',
        uiTextStyle({
          fontSize: '26px',
          color: '#ffd166',
          fontStyle: 'bold',
        }),
      )
      .setOrigin(0.5);

    const makeOption = (y: number, text: string, color: number, cb: () => void) => {
      const btn = this.add
        .rectangle(0, y, 320, 40, color)
        .setStrokeStyle(1.5, 0xffffff)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add
        .text(
          0,
          y,
          text,
          uiTextStyle({
            fontSize: '15px',
            color: '#ffffff',
            fontStyle: 'bold',
          }),
        )
        .setOrigin(0.5);
      btn.on('pointerdown', cb);
      container.add([btn, lbl]);
    };

    container.add([dim, card, title]);
    makeOption(-26, 'RIPRENDI', 0x2c7d78, () => EventBus.emit('level:pause-toggle'));
    makeOption(28, 'RICOMINCIA LIVELLO', 0x3b3166, () => {
      this.pauseOverlay.setVisible(false);
      this.scene.stop(SCENES.LEVEL);
      this.scene.start(SCENES.LEVEL, { levelId: this.currentLevelId });
      this.scene.stop(SCENES.UI);
    });
    makeOption(82, 'MAPPA DEI MONDI', 0x9e2b4b, () => {
      this.pauseOverlay.setVisible(false);
      EventBus.emit('level:exit-to-map');
    });

    this.pauseOverlay = container;
  }

  private cleanup(): void {
    if (this.dialogueAutoTimer) {
      this.dialogueAutoTimer.remove(false);
      this.dialogueAutoTimer = null;
    }
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}
