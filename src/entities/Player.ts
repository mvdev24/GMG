import Phaser from 'phaser';
import {
  computeGravityMultiplier,
  isWithinCoyoteTime,
  isWithinJumpBuffer,
  PHYSICS,
  uiTextStyle,
} from '@/core/Constants';
import { CHARACTERS, getOtherCharacter } from '@/data/characters';
import type { CharacterId, CharacterStats } from '@/data/types';
import { audioSystem } from '@/systems/AudioSystem';
import type { InputSystem } from '@/systems/InputSystem';

export interface AbilityPulseEvent {
  characterId: CharacterId;
  x: number;
  y: number;
  radius: number;
}

export class Player {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public characterId: CharacterId;
  public hp: number = PHYSICS.MAX_HP;
  public readonly maxHp: number = PHYSICS.MAX_HP;
  public hasShield = false;
  public isCrouching = false;

  private readonly scene: Phaser.Scene;
  private readonly baseScale = 0.36;
  private static readonly STAND_BODY_H = 138;
  private static readonly STAND_OFFSET_Y = 51; // 51 + 138 = 189 (piedi)
  private static readonly CROUCH_BODY_H = 74; // 74 * 0.36 = 26.64px logici (senza schiacciare lo sprite!)
  private static readonly CROUCH_OFFSET_Y = 115; // 115 + 74 = 189 (piedi bloccati allo stesso pixel!)
  private readonly shieldAura: Phaser.GameObjects.Arc;
  private lastGroundedAt = -99999;
  private wasGrounded = true;
  private isAirborneFromJump = false;
  private wasJumpHeld = false;
  private jumpCutApplied = false;
  private invulnerableUntil = 0;
  private hurtAnimUntil = 0;
  private landingUntil = 0;
  private lastAbilityAt = -99999;
  private idleSince = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    initialCharacter: CharacterId = 'matteo',
  ) {
    this.scene = scene;
    this.characterId = initialCharacter;
    this.sprite = scene.physics.add.sprite(x, y, initialCharacter, 0);
    this.sprite.setScale(this.baseScale);
    this.sprite.setDepth(20);

    const body = this.body;
    body.setSize(50, 138);
    body.setOffset(71, 51);
    body.setMaxVelocity(520, PHYSICS.MAX_FALL_SPEED);
    body.setCollideWorldBounds(true);
    // Allow falling out of bottom pit bounds so LevelScene handles respawn cleanly
    body.onWorldBounds = false;
    body.checkCollision.down = true;
    scene.physics.world.setBoundsCollision(true, true, true, false);

    this.shieldAura = scene.add
      .circle(x, y, 28, 0x49e2ff, 0.14)
      .setStrokeStyle(2.5, 0x7ef9ff, 0.85)
      .setDepth(21)
      .setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get stats(): CharacterStats {
    return CHARACTERS[this.characterId];
  }

  isInvulnerable(nowMs: number): boolean {
    return nowMs < this.invulnerableUntil;
  }

  update(
    nowMs: number,
    dtSec: number,
    input: InputSystem,
  ): { abilityTriggered: AbilityPulseEvent | null; swapped: boolean } {
    const body = this.body;
    const stats = this.stats;
    const isGrounded = body.blocked.down || body.touching.down;

    if (isGrounded) {
      this.lastGroundedAt = nowMs;
      this.jumpCutApplied = false;
      this.isAirborneFromJump = false;
    }

    // Crouch (accucciarsi con Giù / S mentre a terra)
    const wantsCrouch = isGrounded && input.isCrouchHeld();
    this.setCrouching(wantsCrouch);

    // Horizontal movement with crisp Mario-style acceleration, skid, and crouch-slide
    const moveAxis = this.isCrouching ? 0 : input.getMoveAxis();
    const accel = isGrounded
      ? PHYSICS.GROUND_ACCEL
      : PHYSICS.AIR_ACCEL * stats.airControlMultiplier;
    const decel = this.isCrouching
      ? PHYSICS.GROUND_DECEL * 0.48
      : isGrounded
        ? PHYSICS.GROUND_DECEL
        : PHYSICS.AIR_DECEL;

    if (moveAxis !== 0) {
      const turningAround =
        (moveAxis > 0 && body.velocity.x < -40) || (moveAxis < 0 && body.velocity.x > 40);
      const effectiveAccel = turningAround && isGrounded ? accel * 1.65 : accel;
      const nextVx = Phaser.Math.Clamp(
        body.velocity.x + moveAxis * effectiveAccel * dtSec,
        -stats.maxSpeed,
        stats.maxSpeed,
      );
      body.setVelocityX(nextVx);
      this.sprite.setFlipX(moveAxis < 0);
    } else {
      if (Math.abs(body.velocity.x) <= decel * dtSec) {
        body.setVelocityX(0);
      } else {
        const sign = Math.sign(body.velocity.x);
        body.setVelocityX(body.velocity.x - sign * decel * dtSec);
      }
    }

    // Coyote time + Jump buffer
    const canCoyoteJump = isWithinCoyoteTime(isGrounded, nowMs - this.lastGroundedAt);
    const hasBufferedJump = isWithinJumpBuffer(input.getJumpBufferAgeMs(nowMs));

    if (canCoyoteJump && hasBufferedJump) {
      this.setCrouching(false);
      body.setVelocityY(stats.jumpVelocity);
      input.consumeJumpBuffer();
      this.lastGroundedAt = -99999;
      this.jumpCutApplied = false;
      this.isAirborneFromJump = true;
      audioSystem.playJump();
      this.spawnDustBurst();
    }

    // Variable jump height cut on early release
    const isJumpHeld = input.isJumpHeld();
    if (this.wasJumpHeld && !isJumpHeld && body.velocity.y < -90 && !this.jumpCutApplied) {
      body.setVelocityY(body.velocity.y * PHYSICS.JUMP_CUT_MULTIPLIER);
      this.jumpCutApplied = true;
    }
    this.wasJumpHeld = isJumpHeld;

    // Apex hang-time and crisp fall gravity
    const gravMult = computeGravityMultiplier(body.velocity.y, isJumpHeld);
    body.setGravityY(PHYSICS.GRAVITY_Y * (gravMult - 1));
    if (body.velocity.y > PHYSICS.MAX_FALL_SPEED) {
      body.setVelocityY(PHYSICS.MAX_FALL_SPEED);
    }

    // Invulnerability blink feedback
    if (this.isInvulnerable(nowMs)) {
      this.sprite.setAlpha(Math.floor(nowMs / 75) % 2 === 0 ? 0.35 : 0.95);
    } else {
      this.sprite.setAlpha(1);
    }

    // Shield aura follows player
    if (this.hasShield) {
      this.shieldAura.setVisible(true);
      this.shieldAura.setPosition(
        this.sprite.x,
        this.sprite.y + (this.isCrouching ? 8 : 4),
      );
      const pulse = (this.isCrouching ? 0.82 : 1) + Math.sin(nowMs * 0.008) * 0.06;
      this.shieldAura.setScale(pulse);
    } else {
      this.shieldAura.setVisible(false);
    }

    // Animations
    this.updateAnimation(isGrounded, nowMs, moveAxis !== 0);

    // Character swap
    let swapped = false;
    if (input.consumeSwapPressed()) {
      this.swapCharacter();
      swapped = true;
    }

    // Character special ability
    let abilityTriggered: AbilityPulseEvent | null = null;
    if (input.consumeAbilityPressed() && nowMs - this.lastAbilityAt >= 320) {
      this.lastAbilityAt = nowMs;
      abilityTriggered = this.triggerAbility();
    }

    return { abilityTriggered, swapped };
  }

  private updateAnimation(isGrounded: boolean, nowMs: number, hasInput: boolean): void {
    const prefix = this.characterId;

    if (nowMs < this.hurtAnimUntil) {
      const anim = `${prefix}_hurt`;
      if (this.sprite.anims.currentAnim?.key !== anim) {
        this.sprite.play(anim, true);
      }
      this.wasGrounded = isGrounded;
      return;
    }

    // Tolleranza di 75ms quando non si è saltati, per evitare flash del frame salto su pedane mobili
    const effectivelyGrounded =
      isGrounded || (!this.isAirborneFromJump && nowMs - this.lastGroundedAt <= 75);

    if (!effectivelyGrounded) {
      this.idleSince = nowMs;
      const anim = this.body.velocity.y < 260 ? `${prefix}_jump` : `${prefix}_fall`;
      if (this.sprite.anims.currentAnim?.key !== anim) {
        this.sprite.play(anim, true);
      }
      this.wasGrounded = false;
      return;
    }

    // Breve posa raccolta all'atterraggio (senza modificare scaleY della hitbox fisica!)
    if (!this.wasGrounded) {
      this.landingUntil = nowMs + 80;
    }
    this.wasGrounded = true;

    if (this.isCrouching) {
      this.idleSince = nowMs;
      const anim = `${prefix}_crouch`;
      if (this.sprite.anims.currentAnim?.key !== anim) {
        this.sprite.play(anim, true);
      }
    } else if (Math.abs(this.body.velocity.x) > 28) {
      this.idleSince = nowMs;
      const anim = `${prefix}_run`;
      if (this.sprite.anims.currentAnim?.key !== anim) {
        this.sprite.play(anim, true);
      }
    } else if (nowMs < this.landingUntil) {
      const anim = `${prefix}_land`;
      if (this.sprite.anims.currentAnim?.key !== anim) {
        this.sprite.play(anim, true);
      }
    } else {
      if (hasInput) this.idleSince = nowMs;
      // Dopo qualche secondo fermo: posa "da carattere" (Matteo guarda lontano, Gloria controlla la mappa)
      const idleMs = nowMs - this.idleSince;
      const special = idleMs % 7000 > 3500 && idleMs % 7000 < 5400;
      const anim = special ? `${prefix}_idle_special` : `${prefix}_idle`;
      if (this.sprite.anims.currentAnim?.key !== anim) {
        this.sprite.play(anim, true);
      }
    }
  }

  playCheer(): void {
    this.sprite.play(`${this.characterId}_cheer`, true);
  }

  swapCharacter(): CharacterId {
    this.characterId = getOtherCharacter(this.characterId);
    const currentFlip = this.sprite.flipX;
    this.sprite.setTexture(this.characterId, 0);
    this.sprite.setFlipX(currentFlip);
    this.sprite.play(`${this.characterId}_idle`, true);
    audioSystem.playSwap();

    // Particle / ring feedback
    const ring = this.scene.add.circle(
      this.sprite.x,
      this.sprite.y,
      12,
      this.stats.accentHex,
      0.45,
    );
    ring.setDepth(25);
    this.scene.tweens.add({
      targets: ring,
      radius: 52,
      alpha: 0,
      duration: 260,
      ease: 'Cubic.Out',
      onComplete: () => ring.destroy(),
    });
    return this.characterId;
  }

  private triggerAbility(): AbilityPulseEvent {
    const stats = this.stats;
    audioSystem.playAbility();

    const ring = this.scene.add.circle(
      this.sprite.x,
      this.sprite.y,
      16,
      stats.accentHex,
      0.22,
    );
    ring.setStrokeStyle(3, stats.accentHex, 0.95);
    ring.setDepth(25);
    this.scene.tweens.add({
      targets: ring,
      radius: stats.abilityRadius,
      alpha: 0,
      duration: 420,
      ease: 'Quad.Out',
      onComplete: () => ring.destroy(),
    });

    const label = this.scene.add
      .text(
        this.sprite.x,
        this.sprite.y - 44,
        this.characterId === 'matteo' ? 'ESPLORA!' : 'STRATEGIA!',
        uiTextStyle({
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#181226',
          padding: { x: 6, y: 3 },
        }),
      )
      .setOrigin(0.5)
      .setDepth(30);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 28,
      alpha: 0,
      duration: 600,
      onComplete: () => label.destroy(),
    });

    return {
      characterId: this.characterId,
      x: this.sprite.x,
      y: this.sprite.y,
      radius: stats.abilityRadius,
    };
  }

  private spawnDustBurst(): void {
    for (let i = -1; i <= 1; i += 2) {
      const dust = this.scene.add.rectangle(
        this.sprite.x + i * 8,
        this.sprite.y + 28,
        5,
        5,
        0xd9d4f2,
        0.75,
      );
      dust.setDepth(19);
      this.scene.tweens.add({
        targets: dust,
        x: dust.x + i * 16,
        y: dust.y - 6,
        alpha: 0,
        duration: 220,
        onComplete: () => dust.destroy(),
      });
    }
  }

  bounceFromStomp(): void {
    this.body.setVelocityY(PHYSICS.STOMP_BOUNCE_VELOCITY);
    this.jumpCutApplied = false;
    this.isAirborneFromJump = true;
  }

  grantShield(): void {
    this.hasShield = true;
    this.shieldAura.setVisible(true);
    audioSystem.playShieldUp();
  }

  hurt(nowMs: number, knockbackDirX: number): boolean {
    if (this.isInvulnerable(nowMs)) return false;

    if (this.hasShield) {
      this.hasShield = false;
      this.shieldAura.setVisible(false);
      this.invulnerableUntil = nowMs + 1000;
      this.body.setVelocity(knockbackDirX * 190, -270);
      audioSystem.playShieldBreak();
      const burst = this.scene.add
        .circle(this.sprite.x, this.sprite.y, 26, 0x49e2ff, 0.35)
        .setStrokeStyle(3, 0xffffff, 0.95)
        .setDepth(26);
      this.scene.tweens.add({
        targets: burst,
        scale: 1.9,
        alpha: 0,
        duration: 280,
        onComplete: () => burst.destroy(),
      });
      return true;
    }

    this.setCrouching(false);
    this.hp = Math.max(0, this.hp - 1);
    this.invulnerableUntil = nowMs + PHYSICS.HURT_INVULN_MS;
    this.hurtAnimUntil = nowMs + 340;
    this.body.setVelocity(knockbackDirX * 270, -390);
    audioSystem.playHurt();
    this.scene.cameras.main.shake(120, 0.008);
    return true;
  }

  heal(amount = 1): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  private setCrouching(crouch: boolean): void {
    if (this.isCrouching === crouch) return;
    this.isCrouching = crouch;
    const body = this.body;

    // Mantiene sempre la scala naturale (0.36x0.36): usa lo sprite accucciato dedicato (frame 12)
    // e riduce solo la hitbox verso il basso tenendo offsetY + height = 189 (piedi fermi!)
    if (crouch) {
      body.setSize(50, Player.CROUCH_BODY_H, false);
      body.setOffset(71, Player.CROUCH_OFFSET_Y);
    } else {
      body.setSize(50, Player.STAND_BODY_H, false);
      body.setOffset(71, Player.STAND_OFFSET_Y);
    }
  }

  respawnAt(x: number, y: number, nowMs: number, resetHp = false): void {
    this.setCrouching(false);
    this.sprite.setPosition(x, y);
    this.body.setVelocity(0, 0);
    this.invulnerableUntil = nowMs + PHYSICS.HURT_INVULN_MS;
    if (resetHp) {
      this.hp = this.maxHp;
    }
  }
}
