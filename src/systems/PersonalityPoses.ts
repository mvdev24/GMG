import type { CharacterId } from '@/data/types';

export type PersonalityPoseId =
  | 'matteo_photo'
  | 'matteo_anxious'
  | 'gloria_ironic'
  | 'gloria_point';

export type PersonalityPoseTrigger = 'photo' | 'point' | 'ironic';

export interface PersonalityPoseDef {
  characterId: CharacterId;
  frame: number;
  durationMs: number;
}

/**
 * Mappatura dei frame 10 e 11 di `matteo.png` e `gloria.png` alle 4 Pose di Personalità:
 * - `matteo_photo` (10): scatto foto (Souvenir o Flash Fotocamera)
 * - `matteo_anxious` (11): Matteo fermo con 1 HP rimasto
 * - `gloria_ironic` (10): braccia incrociate ironica dopo un danno o respawn da burrone
 * - `gloria_point` (11): "Di qua!" su Mappa Tattica o attivazione meccanismo/terminale
 */
export const PERSONALITY_POSE_DEFS: Record<PersonalityPoseId, PersonalityPoseDef> = {
  matteo_photo: { characterId: 'matteo', frame: 10, durationMs: 650 },
  matteo_anxious: { characterId: 'matteo', frame: 11, durationMs: 0 },
  gloria_ironic: { characterId: 'gloria', frame: 10, durationMs: 1100 },
  gloria_point: { characterId: 'gloria', frame: 11, durationMs: 900 },
};

/** Finestra massima dopo danno/respawn entro cui Gloria esegue `gloria_ironic` appena torna ferma. */
export const GLORIA_IRONIC_ARM_WINDOW_MS = 4500;

export interface PersonalityPoseState {
  poseId: PersonalityPoseId | null;
  poseUntilMs: number;
  /** Timestamp fino a cui la posa ironica di Gloria è armata in attesa che si fermi a terra. */
  ironicArmedUntilMs: number;
}

export interface PersonalityAnimInput {
  characterId: CharacterId;
  hp: number;
  maxHp: number;
  isGrounded: boolean;
  speedX: number;
  isCrouching: boolean;
  isHurt: boolean;
  justJumped: boolean;
  nowMs: number;
}

export function createPersonalityPoseState(): PersonalityPoseState {
  return {
    poseId: null,
    poseUntilMs: 0,
    ironicArmedUntilMs: 0,
  };
}

export function clearPersonalityPose(): PersonalityPoseState {
  return createPersonalityPoseState();
}

export function armIronicPose(
  state: PersonalityPoseState,
  nowMs: number,
  windowMs = GLORIA_IRONIC_ARM_WINDOW_MS,
): PersonalityPoseState {
  return {
    ...state,
    ironicArmedUntilMs: nowMs + windowMs,
  };
}

export function triggerPersonalityPose(
  state: PersonalityPoseState,
  characterId: CharacterId,
  trigger: PersonalityPoseTrigger,
  nowMs: number,
): PersonalityPoseState {
  if (trigger === 'photo' && characterId === 'matteo') {
    return {
      ...state,
      poseId: 'matteo_photo',
      poseUntilMs: nowMs + PERSONALITY_POSE_DEFS.matteo_photo.durationMs,
    };
  }
  if (trigger === 'point' && characterId === 'gloria') {
    return {
      ...state,
      poseId: 'gloria_point',
      poseUntilMs: nowMs + PERSONALITY_POSE_DEFS.gloria_point.durationMs,
      ironicArmedUntilMs: 0,
    };
  }
  if (trigger === 'ironic' && characterId === 'gloria') {
    return {
      ...state,
      poseId: 'gloria_ironic',
      poseUntilMs: nowMs + PERSONALITY_POSE_DEFS.gloria_ironic.durationMs,
      ironicArmedUntilMs: 0,
    };
  }
  return state;
}

export function selectPersonalityAnimation(
  state: PersonalityPoseState,
  input: PersonalityAnimInput,
): { state: PersonalityPoseState; animKey: PersonalityPoseId | null } {
  const { characterId, hp, isGrounded, speedX, isCrouching, isHurt, justJumped, nowMs } = input;
  const isMoving = Math.abs(speedX) > 28;

  if (isHurt) {
    return {
      state: { ...state, poseId: null, poseUntilMs: 0 },
      animKey: null,
    };
  }

  let nextState = state;

  // 1. Posa attiva a tempo (`matteo_photo`, `gloria_point`, `gloria_ironic`)
  if (nextState.poseId) {
    const def = PERSONALITY_POSE_DEFS[nextState.poseId];
    const expired = nowMs >= nextState.poseUntilMs;
    const wrongCharacter = def.characterId !== characterId;
    // `matteo_photo` e `gloria_point` restano visibili anche durante un salto leggero;
    // `gloria_ironic` si interrompe subito se Gloria riprende a correre, saltare o accucciarsi.
    const interrupted =
      wrongCharacter ||
      isCrouching ||
      (nextState.poseId === 'gloria_ironic' && (isMoving || !isGrounded || justJumped)) ||
      ((nextState.poseId === 'matteo_photo' || nextState.poseId === 'gloria_point') &&
        (isMoving || justJumped));

    if (!expired && !interrupted) {
      return { state: nextState, animKey: nextState.poseId };
    }
    nextState = { ...nextState, poseId: null, poseUntilMs: 0 };
  }

  // 2. Gloria: se la posa ironica era armata dopo danno/respawn e ora è ferma a terra, avviala!
  if (
    characterId === 'gloria' &&
    nextState.ironicArmedUntilMs > nowMs &&
    isGrounded &&
    !isMoving &&
    !isCrouching &&
    !justJumped
  ) {
    const started = triggerPersonalityPose(nextState, 'gloria', 'ironic', nowMs);
    return { state: started, animKey: 'gloria_ironic' };
  }
  if (nextState.ironicArmedUntilMs > 0 && nowMs >= nextState.ironicArmedUntilMs) {
    nextState = { ...nextState, ironicArmedUntilMs: 0 };
  }

  // 3. Matteo fermo a terra con 1 HP rimasto -> `matteo_anxious`
  if (
    characterId === 'matteo' &&
    hp === 1 &&
    isGrounded &&
    !isMoving &&
    !isCrouching &&
    !justJumped
  ) {
    return { state: nextState, animKey: 'matteo_anxious' };
  }

  return { state: nextState, animKey: null };
}
