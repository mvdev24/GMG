export interface ComboState {
  count: number;
}

export interface ComboRewardContext {
  hp: number;
  maxHp: number;
}

export interface ComboHitResult {
  nextState: ComboState;
  step: number;
  isCombo: boolean;
  label: string | null;
  extraCoins: number;
  healAmount: number;
  pitchStep: number;
}

export function createComboState(): ComboState {
  return { count: 0 };
}

export function resetComboState(): ComboState {
  return { count: 0 };
}

/**
 * Pure helper for Mario-style Stomp & Shell Combos:
 * - Step 1: normal hit (no combo banner)
 * - Step 2: x2 -> +2 bonus coins
 * - Step 3: x3 -> +4 bonus coins
 * - Step 4+: x4+ -> +1 ♥ bonus if hp < maxHp, otherwise +6 bonus coins
 */
export function registerComboHit(
  state: ComboState,
  context: ComboRewardContext,
): ComboHitResult {
  const step = state.count + 1;
  const nextState: ComboState = { count: step };

  if (step <= 1) {
    return {
      nextState,
      step,
      isCombo: false,
      label: null,
      extraCoins: 0,
      healAmount: 0,
      pitchStep: 1,
    };
  }

  if (step === 2) {
    return {
      nextState,
      step,
      isCombo: true,
      label: 'COMBO x2! +2',
      extraCoins: 2,
      healAmount: 0,
      pitchStep: 2,
    };
  }

  if (step === 3) {
    return {
      nextState,
      step,
      isCombo: true,
      label: 'COMBO x3! +4',
      extraCoins: 4,
      healAmount: 0,
      pitchStep: 3,
    };
  }

  // Step 4+: grant +1 HP if player is below maxHp, otherwise generous extra coins
  const canHeal = context.hp < context.maxHp;
  if (canHeal) {
    return {
      nextState,
      step,
      isCombo: true,
      label: `COMBO x${step}! +1 ♥`,
      extraCoins: 0,
      healAmount: 1,
      pitchStep: step,
    };
  }

  return {
    nextState,
    step,
    isCombo: true,
    label: `COMBO x${step}! +6`,
    extraCoins: 6,
    healAmount: 0,
    pitchStep: step,
  };
}
