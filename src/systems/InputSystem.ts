import Phaser from 'phaser';
import { EventBus, type TouchInputPayload } from '@/core/EventBus';

export class InputSystem {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keyA: Phaser.Input.Keyboard.Key | null = null;
  private keyD: Phaser.Input.Keyboard.Key | null = null;
  private keyW: Phaser.Input.Keyboard.Key | null = null;
  private keyS: Phaser.Input.Keyboard.Key | null = null;
  private keySpace: Phaser.Input.Keyboard.Key | null = null;
  private keyE: Phaser.Input.Keyboard.Key | null = null;
  private keyTab: Phaser.Input.Keyboard.Key | null = null;
  private keyP: Phaser.Input.Keyboard.Key | null = null;
  private keyM: Phaser.Input.Keyboard.Key | null = null;

  private touchLeft = false;
  private touchRight = false;
  private touchDown = false;
  private touchJumpHeld = false;
  private touchJumpJustPressed = false;
  private touchAbilityJustPressed = false;
  private touchSwapJustPressed = false;

  private lastJumpPressedAt = -99999;
  private unsubTouch: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyTab = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB, true);
      this.keyP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);
      this.keyM = kb.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    }

    this.unsubTouch = EventBus.on('touch:input', (payload: TouchInputPayload) => {
      if (payload.left !== undefined) this.touchLeft = payload.left;
      if (payload.right !== undefined) this.touchRight = payload.right;
      if (payload.down !== undefined) this.touchDown = payload.down;
      if (payload.jumpPressed !== undefined) {
        if (payload.jumpPressed && !this.touchJumpHeld) {
          this.touchJumpJustPressed = true;
        }
        this.touchJumpHeld = payload.jumpPressed;
      }
      if (payload.abilityPressed) {
        this.touchAbilityJustPressed = true;
      }
      if (payload.swapPressed) {
        this.touchSwapJustPressed = true;
      }
    });
  }

  update(nowMs: number): void {
    const kbJumpJustPressed =
      (this.keySpace ? Phaser.Input.Keyboard.JustDown(this.keySpace) : false) ||
      (this.cursors ? Phaser.Input.Keyboard.JustDown(this.cursors.up) : false) ||
      (this.keyW ? Phaser.Input.Keyboard.JustDown(this.keyW) : false);

    if (kbJumpJustPressed || this.touchJumpJustPressed) {
      this.lastJumpPressedAt = nowMs;
      this.touchJumpJustPressed = false;
    }
  }

  getMoveAxis(): -1 | 0 | 1 {
    const left =
      Boolean(this.cursors?.left.isDown) || Boolean(this.keyA?.isDown) || this.touchLeft;
    const right =
      Boolean(this.cursors?.right.isDown) || Boolean(this.keyD?.isDown) || this.touchRight;

    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  isCrouchHeld(): boolean {
    return (
      Boolean(this.cursors?.down.isDown) ||
      Boolean(this.keyS?.isDown) ||
      this.touchDown
    );
  }

  isJumpHeld(): boolean {
    return (
      Boolean(this.keySpace?.isDown) ||
      Boolean(this.cursors?.up.isDown) ||
      Boolean(this.keyW?.isDown) ||
      this.touchJumpHeld
    );
  }

  getJumpBufferAgeMs(nowMs: number): number {
    return nowMs - this.lastJumpPressedAt;
  }

  consumeJumpBuffer(): void {
    this.lastJumpPressedAt = -99999;
  }

  consumeAbilityPressed(): boolean {
    const kb = this.keyE ? Phaser.Input.Keyboard.JustDown(this.keyE) : false;
    const touch = this.touchAbilityJustPressed;
    this.touchAbilityJustPressed = false;
    return kb || touch;
  }

  consumeSwapPressed(): boolean {
    const kb = this.keyTab ? Phaser.Input.Keyboard.JustDown(this.keyTab) : false;
    const touch = this.touchSwapJustPressed;
    this.touchSwapJustPressed = false;
    return kb || touch;
  }

  consumePausePressed(): boolean {
    return this.keyP ? Phaser.Input.Keyboard.JustDown(this.keyP) : false;
  }

  consumeMutePressed(): boolean {
    return this.keyM ? Phaser.Input.Keyboard.JustDown(this.keyM) : false;
  }

  destroy(): void {
    this.unsubTouch?.();
    this.unsubTouch = null;
  }
}
