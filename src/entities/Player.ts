import Phaser from 'phaser';
import {
  computeGravityMultiplier,
  isWithinCoyoteTime,
  isWithinJumpBuffer,
  PHYSICS,
  uiTextStyle,
} from '@/core/Constants';
import {
  canPerformDoubleJump,
  DOUBLE_JUMP_VELOCITY,
} from '@/data/abilities';
import { CHARACTERS, getOtherCharacter } from '@/data/characters';
import type { AbilityId, CharacterId, CharacterStats } from '@/data/types';
import { audioSystem } from '@/systems/AudioSystem';
import type { InputSystem } from '@/systems/InputSystem';
import {
  armIronicPose,
  clearPersonalityPose,
  createPersonalityPoseState,
  type PersonalityPoseTrigger,
  selectPersonalityAnimation,
  triggerPersonalityPose,
} from '@/systems/PersonalityPoses';
import {
  type CameraFlashState,
  computeCameraFlashZone,
  computePowerUpHudStatus,
  computeStarAuraColor,
  computeStarSprintSpeed,
  consumeCameraFlashShot,
  createCameraFlashState,
  createStarSprintState,
  type FlashZone,
  grantCameraFlash,
  grantStarSprint,
  isCameraFlashActive,
  isStarSprintActive,
  type PowerUpHudStatus,
  STAR_SPRINT_SPEED_MULTIPLIER,
  type StarSprintState,
} from '@/systems/PowerUps';
import { adaptHpToMaxHp } from '@/systems/RelaxMode';

export interface AbilityPulseEvent {
  characterId: CharacterId;
  x: number;
  y: number;
  bottomY: number;
  facing: 1 | -1;
  isGrounded: boolean;
  radius: number;
  tacticalMapActivated: boolean;
  breakerSmashActivated: boolean;
  blueprintBlockUnlocked: boolean;
}

/** Lampo orizzontale del Flash Fotocamera (power-up attivo, `[E]` / `ABILITÀ`). */
export interface CameraFlashEvent {
  x: number;
  y: number;
  facing: 1 | -1;
  zone: FlashZone;
  shotsRemaining: number;
  depleted: boolean;
}

export interface PlayerUpdateResult {
  abilityTriggered: AbilityPulseEvent | null;
  cameraFlash: CameraFlashEvent | null;
  swapped: boolean;
  doubleJumped: boolean;
}

export interface PlayerOptions {
  /** HP massimi (3 di base, 5 in Modalità Relax). */
  maxHp?: number;
}

export class Player {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public characterId: CharacterId;
  public hp: number = PHYSICS.MAX_HP;
  public maxHp: number = PHYSICS.MAX_HP;
  public hasShield = false;
  public isCrouching = false;

  private readonly scene: Phaser.Scene;
  private readonly baseScale = 0.36;
  private static readonly STAND_BODY_H = 138;
  private static readonly STAND_OFFSET_Y = 51; // 51 + 138 = 189 (piedi)
  private static readonly CROUCH_BODY_H = 74; // 74 * 0.36 = 26.64px logici (senza schiacciare lo sprite!)
  private static readonly CROUCH_OFFSET_Y = 115; // 115 + 74 = 189 (piedi bloccati allo stesso pixel!)
  private readonly shieldAura: Phaser.GameObjects.Arc;
  private readonly starAura: Phaser.GameObjects.Arc;
  private cameraFlash: CameraFlashState = createCameraFlashState();
  private starSprint: StarSprintState = createStarSprintState();
  private wasStarActive = false;
  private lastStarSparkleAt = -99999;
  private poseState = createPersonalityPoseState();
  private jumpedThisFrame = false;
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
  private unlockedAbilities = new Set<AbilityId>();
  private airJumpsRemaining = 1;
  private windTrailUntil = 0;
  private lastWindTrailAt = -99999;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    initialCharacter: CharacterId = 'matteo',
    unlockedAbilities: readonly AbilityId[] = ['explorer_pulse', 'strategic_connection'],
    options: PlayerOptions = {},
  ) {
    this.scene = scene;
    this.maxHp = options.maxHp ?? PHYSICS.MAX_HP;
    this.hp = this.maxHp;
    this.characterId = initialCharacter;
    this.setUnlockedAbilities(unlockedAbilities);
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

    this.starAura = scene.add
      .circle(x, y, 30, 0xffd84a, 0.2)
      .setStrokeStyle(3, 0xfff2a0, 0.9)
      .setDepth(19)
      .setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get stats(): CharacterStats {
    return CHARACTERS[this.characterId];
  }

  setUnlockedAbilities(abilities: readonly AbilityId[]): void {
    this.unlockedAbilities = new Set<AbilityId>(abilities);
  }

  hasAbility(abilityId: AbilityId): boolean {
    return this.unlockedAbilities.has(abilityId);
  }

  /** Invulnerabile dopo un colpo oppure durante la Stella Sprint. */
  isInvulnerable(nowMs: number): boolean {
    return nowMs < this.invulnerableUntil || this.isStarSprintActive(nowMs);
  }

  // ---- Power-up attivi (Flash Fotocamera / Stella Sprint) ------------------

  grantCameraFlash(nowMs: number): void {
    this.cameraFlash = grantCameraFlash(nowMs);
    audioSystem.playPowerUpGrab();
  }

  grantStarSprint(nowMs: number): void {
    this.starSprint = grantStarSprint(nowMs);
    audioSystem.playStarSprintJingle();
  }

  isCameraFlashActive(nowMs: number): boolean {
    return isCameraFlashActive(this.cameraFlash, nowMs);
  }

  isStarSprintActive(nowMs: number): boolean {
    return isStarSprintActive(this.starSprint, nowMs);
  }

  getPowerUpHudStatus(nowMs: number): PowerUpHudStatus {
    return computePowerUpHudStatus(this.cameraFlash, this.starSprint, nowMs);
  }

  get facing(): 1 | -1 {
    return this.sprite.flipX ? -1 : 1;
  }

  /** Cambia gli HP massimi (Modalità Relax): attivandola si guadagnano i cuori extra. */
  setMaxHp(nextMaxHp: number): void {
    this.hp = adaptHpToMaxHp(this.hp, this.maxHp, nextMaxHp);
    this.maxHp = nextMaxHp;
  }

  /** Avvia una posa di personalità breve (foto / ironica / "Di qua!") se pertinente al personaggio. */
  triggerPersonalityPose(trigger: PersonalityPoseTrigger, nowMs: number): void {
    this.poseState = triggerPersonalityPose(this.poseState, this.characterId, trigger, nowMs);
  }

  update(
    nowMs: number,
    dtSec: number,
    input: InputSystem,
  ): PlayerUpdateResult {
    const body = this.body;
    const stats = this.stats;
    const isGrounded = body.blocked.down || body.touching.down;
    const starActive = this.isStarSprintActive(nowMs);
    const topSpeed = computeStarSprintSpeed(stats.maxSpeed, starActive);
    const speedBoost = starActive ? STAR_SPRINT_SPEED_MULTIPLIER : 1;
    this.jumpedThisFrame = false;

    if (isGrounded) {
      this.lastGroundedAt = nowMs;
      this.jumpCutApplied = false;
      this.isAirborneFromJump = false;
      this.airJumpsRemaining = 1;
    }

    // Crouch (accucciarsi con Giù / S mentre a terra)
    const wantsCrouch = isGrounded && input.isCrouchHeld();
    this.setCrouching(wantsCrouch);

    // Horizontal movement with crisp Mario-style acceleration, skid, and crouch-slide
    const moveAxis = this.isCrouching ? 0 : input.getMoveAxis();
    const accel =
      (isGrounded ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL * stats.airControlMultiplier) *
      speedBoost;
    const decel = this.isCrouching
      ? PHYSICS.GROUND_DECEL * 0.48
      : isGrounded
        ? PHYSICS.GROUND_DECEL
        : PHYSICS.AIR_DECEL;

    if (moveAxis !== 0) {
      const turningAround =
        (moveAxis > 0 && body.velocity.x < -30) || (moveAxis < 0 && body.velocity.x > 30);
      const effectiveAccel = turningAround && isGrounded ? accel * 1.8 : accel;
      const nextVx = Phaser.Math.Clamp(
        body.velocity.x + moveAxis * effectiveAccel * dtSec,
        -topSpeed,
        topSpeed,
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

    // Coyote time + Jump buffer + Matteo Double Jump (rispetta Coyote Time e Jump Buffer)
    const canCoyoteJump = isWithinCoyoteTime(isGrounded, nowMs - this.lastGroundedAt);
    const hasBufferedJump = isWithinJumpBuffer(input.getJumpBufferAgeMs(nowMs));
    let doubleJumped = false;

    if (canCoyoteJump && hasBufferedJump) {
      this.setCrouching(false);
      body.setVelocityY(stats.jumpVelocity);
      input.consumeJumpBuffer();
      this.lastGroundedAt = -99999;
      this.jumpCutApplied = false;
      this.isAirborneFromJump = true;
      this.jumpedThisFrame = true;
      audioSystem.playJump();
      this.spawnDustBurst();
    } else if (
      canPerformDoubleJump({
        characterId: this.characterId,
        hasDoubleJump: this.hasAbility('double_jump'),
        isGrounded,
        canCoyoteJump,
        airJumpsRemaining: this.airJumpsRemaining,
        hasBufferedJump,
      })
    ) {
      this.setCrouching(false);
      this.airJumpsRemaining--;
      body.setVelocityY(DOUBLE_JUMP_VELOCITY);
      input.consumeJumpBuffer();
      this.jumpCutApplied = false;
      this.isAirborneFromJump = true;
      this.windTrailUntil = nowMs + 320;
      doubleJumped = true;
      this.jumpedThisFrame = true;
      audioSystem.playDoubleJump();
      this.spawnDoubleJumpWindBurst();
    }

    // Scia di vento leggera durante l'ascesa del Doppio Salto
    if (nowMs < this.windTrailUntil && nowMs - this.lastWindTrailAt >= 48) {
      this.lastWindTrailAt = nowMs;
      this.spawnWindTrailStreak();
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
    if (nowMs < this.invulnerableUntil) {
      this.sprite.setAlpha(Math.floor(nowMs / 75) % 2 === 0 ? 0.35 : 0.95);
    } else {
      this.sprite.setAlpha(1);
    }

    this.updateStarSprintVisuals(nowMs, starActive);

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

    // [E] / ABILITÀ: con il Flash Fotocamera attivo lancia il lampo, altrimenti l'abilità del personaggio
    let abilityTriggered: AbilityPulseEvent | null = null;
    let cameraFlashFired: CameraFlashEvent | null = null;
    if (input.consumeAbilityPressed() && nowMs - this.lastAbilityAt >= 320) {
      this.lastAbilityAt = nowMs;
      const shot = consumeCameraFlashShot(this.cameraFlash, nowMs);
      this.cameraFlash = shot.state;
      if (shot.fired) {
        cameraFlashFired = this.fireCameraFlash(nowMs, shot.state.shotsRemaining, shot.depleted);
      } else {
        abilityTriggered = this.triggerAbility();
      }
    }

    return { abilityTriggered, cameraFlash: cameraFlashFired, swapped, doubleJumped };
  }

  private fireCameraFlash(nowMs: number, shotsRemaining: number, depleted: boolean): CameraFlashEvent {
    const facing = this.facing;
    const x = this.sprite.x;
    const y = this.body.center.y;
    audioSystem.playCameraFlash();
    this.triggerPersonalityPose('photo', nowMs);
    return {
      x,
      y,
      facing,
      zone: computeCameraFlashZone(x, y, facing),
      shotsRemaining,
      depleted,
    };
  }

  /** Aura dorata/iridescente + scintille durante la Stella Sprint. */
  private updateStarSprintVisuals(nowMs: number, starActive: boolean): void {
    if (!starActive) {
      if (this.wasStarActive) {
        this.wasStarActive = false;
        this.starAura.setVisible(false);
        this.sprite.clearTint();
        audioSystem.playStarSprintEnd();
      }
      return;
    }
    this.wasStarActive = true;
    const color = computeStarAuraColor(nowMs);
    const remaining = this.starSprint.activeUntilMs - nowMs;
    // Lampeggio dell'aura negli ultimi 1.5s come avviso di fine effetto
    const warn = remaining < 1500 && Math.floor(remaining / 110) % 2 === 0;
    this.starAura
      .setVisible(true)
      .setPosition(this.sprite.x, this.sprite.y + (this.isCrouching ? 8 : 4))
      .setFillStyle(color, warn ? 0.08 : 0.24)
      .setStrokeStyle(3, 0xfff6c8, warn ? 0.35 : 0.95)
      .setScale((this.isCrouching ? 0.84 : 1) + Math.sin(nowMs * 0.016) * 0.1);
    this.sprite.setTint(this.blendWithWhite(color, 0.5));

    if (nowMs - this.lastStarSparkleAt >= 55) {
      this.lastStarSparkleAt = nowMs;
      const spark = this.scene.add
        .circle(
          this.sprite.x + (Math.random() - 0.5) * 30,
          this.sprite.y + (Math.random() - 0.5) * 44,
          2 + Math.random() * 2,
          color,
          0.95,
        )
        .setDepth(22);
      this.scene.tweens.add({
        targets: spark,
        y: spark.y - 18,
        alpha: 0,
        scale: 0.3,
        duration: 340,
        onComplete: () => spark.destroy(),
      });
    }
  }

  private blendWithWhite(color: number, amount: number): number {
    const mix = (shift: number): number => {
      const c = (color >> shift) & 0xff;
      return Math.round(c + (255 - c) * amount);
    };
    return (mix(16) << 16) | (mix(8) << 8) | mix(0);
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

    // Pose di personalità (Matteo foto/ansioso, Gloria ironica/"Di qua!")
    const pose = selectPersonalityAnimation(this.poseState, {
      characterId: this.characterId,
      hp: this.hp,
      maxHp: this.maxHp,
      isGrounded: effectivelyGrounded,
      speedX: this.body.velocity.x,
      isCrouching: this.isCrouching,
      isHurt: false,
      justJumped: this.jumpedThisFrame,
      nowMs,
    });
    this.poseState = pose.state;
    if (pose.animKey) {
      this.idleSince = nowMs;
      if (this.sprite.anims.currentAnim?.key !== pose.animKey) {
        this.sprite.play(pose.animKey, true);
      }
      this.wasGrounded = isGrounded;
      return;
    }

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
    this.poseState = clearPersonalityPose();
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
    const isGrounded = this.body.blocked.down || this.body.touching.down;
    const tacticalMapActivated =
      this.characterId === 'gloria' && this.hasAbility('tactical_map');
    const breakerSmashActivated =
      this.characterId === 'matteo' && this.hasAbility('breaker_smash');
    const blueprintBlockUnlocked =
      this.characterId === 'gloria' && this.hasAbility('blueprint_block');

    if (breakerSmashActivated) {
      audioSystem.playBreakerSmash();
    } else if (tacticalMapActivated) {
      audioSystem.playTacticalMap();
    } else {
      audioSystem.playAbility();
    }

    const ringColor = breakerSmashActivated
      ? 0xff9f43
      : blueprintBlockUnlocked
        ? 0x48c6ff
        : tacticalMapActivated
          ? 0xffd166
          : stats.accentHex;
    const ring = this.scene.add.circle(
      this.sprite.x,
      this.sprite.y,
      16,
      ringColor,
      0.22,
    );
    ring.setStrokeStyle(3, ringColor, 0.95);
    ring.setDepth(25);
    this.scene.tweens.add({
      targets: ring,
      radius: tacticalMapActivated ? stats.abilityRadius * 1.35 : stats.abilityRadius,
      alpha: 0,
      duration: 460,
      ease: 'Quad.Out',
      onComplete: () => ring.destroy(),
    });

    // Hammer shockwave arc in front of Matteo when Martello da Cantiere is active
    if (breakerSmashActivated) {
      const hammerX = this.sprite.x + this.facing * 42;
      const hammerY = this.sprite.y + 4;
      const arc = this.scene.add
        .ellipse(hammerX, hammerY, 30, 56, 0xff9f43, 0.42)
        .setStrokeStyle(3.5, 0xffe478, 0.95)
        .setDepth(26);
      this.scene.tweens.add({
        targets: arc,
        x: hammerX + this.facing * 36,
        scaleX: 1.7,
        scaleY: 1.35,
        alpha: 0,
        duration: 240,
        ease: 'Quad.Out',
        onComplete: () => arc.destroy(),
      });
    }

    const labelText =
      this.characterId === 'matteo'
        ? breakerSmashActivated
          ? 'MARTELLO!'
          : 'ESPLORA!'
        : blueprintBlockUnlocked
          ? 'PROGETTO!'
          : tacticalMapActivated
            ? 'MAPPA TATTICA!'
            : 'STRATEGIA!';
    const labelColor = breakerSmashActivated
      ? '#ffd180'
      : blueprintBlockUnlocked
        ? '#9cf7ff'
        : tacticalMapActivated
          ? '#ffe599'
          : '#ffffff';
    const label = this.scene.add
      .text(
        this.sprite.x,
        this.sprite.y - 44,
        labelText,
        uiTextStyle({
          fontSize: '14px',
          fontStyle: 'bold',
          color: labelColor,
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
      bottomY: this.body.bottom,
      facing: this.facing,
      isGrounded,
      radius: stats.abilityRadius,
      tacticalMapActivated,
      breakerSmashActivated,
      blueprintBlockUnlocked,
    };
  }

  private spawnDoubleJumpWindBurst(): void {
    const footY = this.sprite.y + 24;
    const ring = this.scene.add
      .ellipse(this.sprite.x, footY, 22, 9, 0x9cf7f0, 0.45)
      .setStrokeStyle(2.5, 0xe8fffe, 0.95)
      .setDepth(19);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 2.3,
      scaleY: 1.4,
      alpha: 0,
      duration: 240,
      ease: 'Quad.Out',
      onComplete: () => ring.destroy(),
    });

    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const wisp = this.scene.add
        .rectangle(this.sprite.x + i * 7, footY, 9, 3, 0xd4fffb, 0.85)
        .setDepth(19);
      this.scene.tweens.add({
        targets: wisp,
        x: wisp.x + i * 22,
        y: wisp.y + 8,
        alpha: 0,
        scaleX: 0.3,
        duration: 240,
        ease: 'Quad.Out',
        onComplete: () => wisp.destroy(),
      });
    }
  }

  private spawnWindTrailStreak(): void {
    const streak = this.scene.add
      .ellipse(
        this.sprite.x + (Math.random() - 0.5) * 14,
        this.sprite.y + 18,
        14,
        4,
        0xb3fff9,
        0.55,
      )
      .setDepth(19);
    this.scene.tweens.add({
      targets: streak,
      y: streak.y + 14,
      scaleX: 0.4,
      alpha: 0,
      duration: 210,
      onComplete: () => streak.destroy(),
    });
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

  bounceFromStomp(velocity: number = PHYSICS.STOMP_BOUNCE_VELOCITY): void {
    this.body.setVelocityY(velocity);
    this.jumpCutApplied = false;
    this.isAirborneFromJump = true;
    this.airJumpsRemaining = 1;
  }

  launchFromSpring(boostVelocity = -900): void {
    this.setCrouching(false);
    this.body.setVelocityY(boostVelocity);
    this.lastGroundedAt = -99999;
    this.jumpCutApplied = true;
    this.isAirborneFromJump = true;
    this.airJumpsRemaining = 1;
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
    // Gloria risponderà con la posa ironica (braccia incrociate) appena torna ferma
    this.poseState = armIronicPose({ ...this.poseState, poseId: null, poseUntilMs: 0 }, nowMs);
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
    this.poseState = armIronicPose({ ...this.poseState, poseId: null, poseUntilMs: 0 }, nowMs);
    if (resetHp) {
      this.hp = this.maxHp;
    }
  }
}
