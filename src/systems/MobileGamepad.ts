import { SCENES } from '@/core/Constants';
import { EventBus, type HudStatePayload, type PowerUpStatusPayload } from '@/core/EventBus';
import { CHARACTERS, getOtherCharacter } from '@/data/characters';
import type { AbilityId, CharacterId } from '@/data/types';
import { detectTouchDevice } from '@/systems/ViewportLayout';

export type DpadVisualDirection = 'none' | 'left' | 'right' | 'down';

export interface DpadRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DpadDirectionResult {
  left: boolean;
  right: boolean;
  down: boolean;
  direction: DpadVisualDirection;
  /** Normalized clamped thumb offset in [-1, 1] for visual feedback */
  thumbNormX: number;
  thumbNormY: number;
}

export interface GamepadVisibilityState {
  activeScene: string;
  isTouchDevice: boolean;
  /** null = automatic (follows isTouchDevice), boolean = toggled via HUD PAD button */
  manualOverride: boolean | null;
  isPaused: boolean;
}

export interface AbilityButtonPresentation {
  label: string;
  subLabel: string;
  accentColor: string;
  isFlash: boolean;
}

export interface SwapButtonPresentation {
  label: string;
  subLabel: string;
  accentColor: string;
}

export const DEFAULT_DPAD_DEADZONE = 0.18;

/**
 * Pure slide-to-steer D-Pad evaluator.
 * Wide horizontal sectors keep Left/Right responsive for platforming while a dedicated
 * bottom cone (`58°..122°`) triggers Crouch (`down`) without accidental stops while running.
 */
export function computeDpadDirection(
  clientX: number,
  clientY: number,
  rect: DpadRect,
  deadzoneRatio = DEFAULT_DPAD_DEADZONE,
): DpadDirectionResult {
  const rx = Math.max(1, rect.width / 2);
  const ry = Math.max(1, rect.height / 2);
  const cx = rect.left + rx;
  const cy = rect.top + ry;

  const nx = (clientX - cx) / rx;
  const ny = (clientY - cy) / ry;
  const dist = Math.hypot(nx, ny);

  const clampedScale = dist > 1 ? 1 / dist : 1;
  const thumbNormX = nx * clampedScale;
  const thumbNormY = ny * clampedScale;

  if (dist < deadzoneRatio) {
    return {
      left: false,
      right: false,
      down: false,
      direction: 'none',
      thumbNormX,
      thumbNormY,
    };
  }

  const deg = (Math.atan2(ny, nx) * 180) / Math.PI;

  // Deliberate downward cone for crouch (58°..122°)
  if (deg >= 58 && deg <= 122) {
    return {
      left: false,
      right: false,
      down: true,
      direction: 'down',
      thumbNormX,
      thumbNormY,
    };
  }

  // Wide forgiving Right sector (-75°..58°)
  if (deg > -75 && deg < 58) {
    return {
      left: false,
      right: true,
      down: false,
      direction: 'right',
      thumbNormX,
      thumbNormY,
    };
  }

  // Wide symmetric Left sector (> 122° or < -105°)
  if (deg > 122 || deg < -105) {
    return {
      left: true,
      right: false,
      down: false,
      direction: 'left',
      thumbNormX,
      thumbNormY,
    };
  }

  // Straight-up neutral sector (-105°..-75°) avoids left/right jitter
  return {
    left: false,
    right: false,
    down: false,
    direction: 'none',
    thumbNormX,
    thumbNormY,
  };
}

/**
 * Pure visibility policy: active ONLY in unpaused LevelScene, auto-enabled on touch devices
 * and manually toggleable via the HUD PAD button (including on desktop for testing).
 */
export function computeGamepadVisibility(state: GamepadVisibilityState): boolean {
  if (state.activeScene !== SCENES.LEVEL) return false;
  if (state.isPaused) return false;
  if (state.manualOverride !== null) return state.manualOverride;
  return state.isTouchDevice;
}

/**
 * Pure helper to toggle the HUD PAD button override based on the current effective state.
 */
export function toggleGamepadOverride(state: GamepadVisibilityState): GamepadVisibilityState {
  const currentlyWanted =
    state.manualOverride !== null ? state.manualOverride : state.isTouchDevice;
  return {
    ...state,
    manualOverride: !currentlyWanted,
  };
}

/**
 * Pure helper computing label, sub-label, and accent color for the ABILITÀ button.
 */
export function resolveAbilityButtonPresentation(input: {
  characterId: CharacterId;
  unlockedAbilities?: readonly AbilityId[];
  cameraFlashActive: boolean;
  cameraFlashShots?: number;
}): AbilityButtonPresentation {
  if (input.cameraFlashActive) {
    const shots = input.cameraFlashShots ?? 0;
    return {
      label: 'FLASH!',
      subLabel: shots > 0 ? `${shots} SCATTI` : 'POLAROID',
      accentColor: '#fff3b0',
      isFlash: true,
    };
  }

  if (input.characterId === 'gloria') {
    const hasTactical = input.unlockedAbilities?.includes('tactical_map') ?? false;
    return {
      label: 'ABILITÀ',
      subLabel: hasTactical ? 'MAPPA' : 'STRATEGIA',
      accentColor: CHARACTERS.gloria.accentColor,
      isFlash: false,
    };
  }

  return {
    label: 'ABILITÀ',
    subLabel: 'ESPLORA',
    accentColor: CHARACTERS.matteo.accentColor,
    isFlash: false,
  };
}

/**
 * Pure helper computing label and accent color for the CAMBIA character switch button.
 */
export function resolveSwapButtonPresentation(
  characterId: CharacterId,
): SwapButtonPresentation {
  const target = getOtherCharacter(characterId);
  return {
    label: 'CAMBIA',
    subLabel: CHARACTERS[target].name.toUpperCase(),
    accentColor: CHARACTERS[target].accentColor,
  };
}

export class MobileGamepad {
  private readonly shellEl: HTMLElement;
  private readonly rootEl: HTMLElement;
  private readonly dpadEl: HTMLElement;
  private readonly jumpBtn: HTMLButtonElement;
  private readonly abilityBtn: HTMLButtonElement;
  private readonly abilityMainEl: HTMLElement;
  private readonly abilitySubEl: HTMLElement;
  private readonly swapBtn: HTMLButtonElement;
  private readonly swapSubEl: HTMLElement;

  private visibilityState: GamepadVisibilityState;
  private isVisible = false;
  private onVisibilityChange?: (visible: boolean) => void;

  // Active pointer tracking (multi-touch independent per control)
  private dpadPointerId: number | null = null;
  private dpadState: { left: boolean; right: boolean; down: boolean } = {
    left: false,
    right: false,
    down: false,
  };
  private jumpPointers = new Set<number>();
  private abilityPointers = new Set<number>();
  private swapPointers = new Set<number>();

  // HUD / Power-Up visual state
  private characterId: CharacterId = 'matteo';
  private unlockedAbilities: AbilityId[] = ['explorer_pulse', 'strategic_connection'];
  private cameraFlashActive = false;
  private cameraFlashShots = 0;

  private unsubscribers: Array<() => void> = [];

  constructor(options: {
    shellEl: HTMLElement;
    isTouchDevice?: boolean;
    onVisibilityChange?: (visible: boolean) => void;
  }) {
    this.shellEl = options.shellEl;
    this.onVisibilityChange = options.onVisibilityChange;
    this.visibilityState = {
      activeScene: SCENES.BOOT,
      isTouchDevice: options.isTouchDevice ?? detectTouchDevice(),
      manualOverride: null,
      isPaused: false,
    };

    const dom = this.buildDom();
    this.rootEl = dom.rootEl;
    this.dpadEl = dom.dpadEl;
    this.jumpBtn = dom.jumpBtn;
    this.abilityBtn = dom.abilityBtn;
    this.abilityMainEl = dom.abilityMainEl;
    this.abilitySubEl = dom.abilitySubEl;
    this.swapBtn = dom.swapBtn;
    this.swapSubEl = dom.swapSubEl;

    this.shellEl.appendChild(this.rootEl);
    this.bindDpadEvents();
    this.bindActionButtonEvents();
    this.bindSystemEvents();
    this.refreshButtonVisuals();
    this.syncVisibility(true);
  }

  getVisible(): boolean {
    return this.isVisible;
  }

  private buildDom() {
    const rootEl = document.createElement('div');
    rootEl.id = 'mobile-gamepad';
    rootEl.className = 'mobile-gamepad';
    rootEl.setAttribute('aria-label', 'Controlli touch di gioco');

    const rotateHint = document.createElement('div');
    rotateHint.className = 'gamepad-rotate-hint';
    rotateHint.textContent = '↻ Ruota in orizzontale per schermo intero';

    const deckInner = document.createElement('div');
    deckInner.className = 'gamepad-deck-inner';

    // Left: Continuous slide-to-steer D-Pad
    const dpadZone = document.createElement('div');
    dpadZone.className = 'gamepad-dpad-zone';

    const dpadEl = document.createElement('div');
    dpadEl.className = 'gamepad-dpad';
    dpadEl.dataset.dir = 'none';
    dpadEl.setAttribute('role', 'group');
    dpadEl.setAttribute('aria-label', 'Direzioni sinistra, destra e accovacciato');

    const crossH = document.createElement('span');
    crossH.className = 'gamepad-dpad__cross-h';
    const crossV = document.createElement('span');
    crossV.className = 'gamepad-dpad__cross-v';

    const arrowLeft = document.createElement('span');
    arrowLeft.className = 'gamepad-dpad__arrow gamepad-dpad__arrow--left';
    arrowLeft.textContent = '◀';

    const arrowRight = document.createElement('span');
    arrowRight.className = 'gamepad-dpad__arrow gamepad-dpad__arrow--right';
    arrowRight.textContent = '▶';

    const arrowDown = document.createElement('span');
    arrowDown.className = 'gamepad-dpad__arrow gamepad-dpad__arrow--down';
    arrowDown.textContent = '▼';

    const thumb = document.createElement('span');
    thumb.className = 'gamepad-dpad__thumb';

    dpadEl.append(crossH, crossV, arrowLeft, arrowRight, arrowDown, thumb);
    dpadZone.appendChild(dpadEl);

    // Right: Ergonomic action buttons (SALTA, ABILITÀ, CAMBIA)
    const actionsZone = document.createElement('div');
    actionsZone.className = 'gamepad-actions-zone';

    const actionsGrid = document.createElement('div');
    actionsGrid.className = 'gamepad-actions-grid';

    const swapBtn = document.createElement('button');
    swapBtn.type = 'button';
    swapBtn.className = 'gamepad-btn gamepad-btn--swap';
    swapBtn.setAttribute('aria-label', 'Cambia personaggio');
    const swapMainEl = document.createElement('span');
    swapMainEl.className = 'gamepad-btn__main';
    swapMainEl.textContent = 'CAMBIA';
    const swapSubEl = document.createElement('span');
    swapSubEl.className = 'gamepad-btn__sub';
    swapSubEl.textContent = 'GLORIA';
    swapBtn.append(swapMainEl, swapSubEl);

    const abilityBtn = document.createElement('button');
    abilityBtn.type = 'button';
    abilityBtn.className = 'gamepad-btn gamepad-btn--ability';
    abilityBtn.setAttribute('aria-label', 'Abilità speciale');
    const abilityMainEl = document.createElement('span');
    abilityMainEl.className = 'gamepad-btn__main';
    abilityMainEl.textContent = 'ABILITÀ';
    const abilitySubEl = document.createElement('span');
    abilitySubEl.className = 'gamepad-btn__sub';
    abilitySubEl.textContent = 'ESPLORA';
    abilityBtn.append(abilityMainEl, abilitySubEl);

    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'gamepad-btn gamepad-btn--jump';
    jumpBtn.setAttribute('aria-label', 'Salta');
    const jumpMainEl = document.createElement('span');
    jumpMainEl.className = 'gamepad-btn__main';
    jumpMainEl.textContent = 'SALTA';
    jumpBtn.append(jumpMainEl);

    actionsGrid.append(swapBtn, abilityBtn, jumpBtn);
    actionsZone.appendChild(actionsGrid);

    deckInner.append(dpadZone, actionsZone);
    rootEl.append(rotateHint, deckInner);

    return {
      rootEl,
      dpadEl,
      jumpBtn,
      abilityBtn,
      abilityMainEl,
      abilitySubEl,
      swapBtn,
      swapSubEl,
    };
  }

  private capturePointerSafe(el: Element, pointerId: number): void {
    try {
      if (typeof el.setPointerCapture === 'function') {
        el.setPointerCapture(pointerId);
      }
    } catch {
      // Ignore synthetic/unsupported pointer capture errors
    }
  }

  private applyDpadPointer(clientX: number, clientY: number): void {
    const rect = this.dpadEl.getBoundingClientRect();
    const res = computeDpadDirection(clientX, clientY, rect);
    const maxThumbTravel = Math.max(18, Math.min(rect.width, rect.height) * 0.24);

    this.dpadEl.classList.add('is-active');
    this.dpadEl.dataset.dir = res.direction;
    this.dpadEl.style.setProperty('--dpad-x', `${(res.thumbNormX * maxThumbTravel).toFixed(1)}px`);
    this.dpadEl.style.setProperty('--dpad-y', `${(res.thumbNormY * maxThumbTravel).toFixed(1)}px`);

    if (
      res.left !== this.dpadState.left ||
      res.right !== this.dpadState.right ||
      res.down !== this.dpadState.down
    ) {
      this.dpadState = { left: res.left, right: res.right, down: res.down };
      EventBus.emit('touch:input', {
        left: res.left,
        right: res.right,
        down: res.down,
      });
    }
  }

  private resetDpad(): void {
    this.dpadPointerId = null;
    this.dpadEl.classList.remove('is-active');
    this.dpadEl.dataset.dir = 'none';
    this.dpadEl.style.setProperty('--dpad-x', '0px');
    this.dpadEl.style.setProperty('--dpad-y', '0px');

    if (this.dpadState.left || this.dpadState.right || this.dpadState.down) {
      this.dpadState = { left: false, right: false, down: false };
      EventBus.emit('touch:input', { left: false, right: false, down: false });
    }
  }

  private bindDpadEvents(): void {
    this.dpadEl.addEventListener('pointerdown', (ev: PointerEvent) => {
      ev.preventDefault();
      if (this.dpadPointerId !== null && this.dpadPointerId !== ev.pointerId) return;
      this.dpadPointerId = ev.pointerId;
      this.capturePointerSafe(this.dpadEl, ev.pointerId);
      this.applyDpadPointer(ev.clientX, ev.clientY);
    });

    this.dpadEl.addEventListener('pointermove', (ev: PointerEvent) => {
      if (this.dpadPointerId !== ev.pointerId) return;
      ev.preventDefault();
      this.applyDpadPointer(ev.clientX, ev.clientY);
    });

    const endDpad = (ev: PointerEvent): void => {
      if (this.dpadPointerId !== ev.pointerId) return;
      ev.preventDefault();
      this.resetDpad();
    };

    this.dpadEl.addEventListener('pointerup', endDpad);
    this.dpadEl.addEventListener('pointercancel', endDpad);
    this.dpadEl.addEventListener('lostpointercapture', endDpad);
  }

  private bindActionButtonEvents(): void {
    // SALTA: hold-capable (high jump on hold, jump-cut on early release, double tap for Double Jump)
    this.jumpBtn.addEventListener('pointerdown', (ev: PointerEvent) => {
      ev.preventDefault();
      this.capturePointerSafe(this.jumpBtn, ev.pointerId);
      const wasEmpty = this.jumpPointers.size === 0;
      this.jumpPointers.add(ev.pointerId);
      this.jumpBtn.classList.add('is-pressed');
      if (wasEmpty) {
        EventBus.emit('touch:input', { jumpPressed: true });
      }
    });

    const releaseJump = (ev: PointerEvent): void => {
      if (!this.jumpPointers.has(ev.pointerId)) return;
      ev.preventDefault();
      this.jumpPointers.delete(ev.pointerId);
      if (this.jumpPointers.size === 0) {
        this.jumpBtn.classList.remove('is-pressed');
        EventBus.emit('touch:input', { jumpPressed: false });
      }
    };

    this.jumpBtn.addEventListener('pointerup', releaseJump);
    this.jumpBtn.addEventListener('pointercancel', releaseJump);
    this.jumpBtn.addEventListener('lostpointercapture', releaseJump);

    // ABILITÀ / FLASH!
    this.abilityBtn.addEventListener('pointerdown', (ev: PointerEvent) => {
      ev.preventDefault();
      this.capturePointerSafe(this.abilityBtn, ev.pointerId);
      this.abilityPointers.add(ev.pointerId);
      this.abilityBtn.classList.add('is-pressed');
      EventBus.emit('touch:input', { abilityPressed: true });
    });

    const releaseAbility = (ev: PointerEvent): void => {
      if (!this.abilityPointers.has(ev.pointerId)) return;
      ev.preventDefault();
      this.abilityPointers.delete(ev.pointerId);
      if (this.abilityPointers.size === 0) {
        this.abilityBtn.classList.remove('is-pressed');
      }
    };

    this.abilityBtn.addEventListener('pointerup', releaseAbility);
    this.abilityBtn.addEventListener('pointercancel', releaseAbility);
    this.abilityBtn.addEventListener('lostpointercapture', releaseAbility);

    // CAMBIA (Matteo <-> Gloria)
    this.swapBtn.addEventListener('pointerdown', (ev: PointerEvent) => {
      ev.preventDefault();
      this.capturePointerSafe(this.swapBtn, ev.pointerId);
      this.swapPointers.add(ev.pointerId);
      this.swapBtn.classList.add('is-pressed');
      EventBus.emit('touch:input', { swapPressed: true });
    });

    const releaseSwap = (ev: PointerEvent): void => {
      if (!this.swapPointers.has(ev.pointerId)) return;
      ev.preventDefault();
      this.swapPointers.delete(ev.pointerId);
      if (this.swapPointers.size === 0) {
        this.swapBtn.classList.remove('is-pressed');
      }
    };

    this.swapBtn.addEventListener('pointerup', releaseSwap);
    this.swapBtn.addEventListener('pointercancel', releaseSwap);
    this.swapBtn.addEventListener('lostpointercapture', releaseSwap);
  }

  private releaseAllInputs(): void {
    this.resetDpad();
    if (this.jumpPointers.size > 0) {
      this.jumpPointers.clear();
      this.jumpBtn.classList.remove('is-pressed');
      EventBus.emit('touch:input', { jumpPressed: false });
    }
    this.abilityPointers.clear();
    this.abilityBtn.classList.remove('is-pressed');
    this.swapPointers.clear();
    this.swapBtn.classList.remove('is-pressed');
  }

  private handleWindowBlur = (): void => {
    this.releaseAllInputs();
  };

  private handleDocumentVisibility = (): void => {
    if (document.hidden) {
      this.releaseAllInputs();
    }
  };

  private bindSystemEvents(): void {
    this.unsubscribers.push(
      EventBus.on('scene:active', ({ scene }) => {
        this.visibilityState = {
          ...this.visibilityState,
          activeScene: scene,
          isPaused: scene === SCENES.LEVEL ? false : this.visibilityState.isPaused,
        };
        this.syncVisibility();
      }),
      EventBus.on('level:pause-state', ({ paused }) => {
        this.visibilityState = {
          ...this.visibilityState,
          isPaused: paused,
        };
        this.syncVisibility();
      }),
      EventBus.on('gamepad:toggle', () => {
        this.visibilityState = toggleGamepadOverride(this.visibilityState);
        this.syncVisibility();
      }),
      EventBus.on('ui:ready', () => {
        EventBus.emit('gamepad:visibility', { visible: this.isVisible });
      }),
      EventBus.on('hud:update', (payload: HudStatePayload) => {
        this.characterId = payload.characterId;
        if (payload.unlockedAbilities) {
          this.unlockedAbilities = [...payload.unlockedAbilities];
        }
        this.refreshButtonVisuals();
      }),
      EventBus.on('powerup:status', (payload: PowerUpStatusPayload) => {
        const f = payload.cameraFlash;
        this.cameraFlashActive = Boolean(f.active && f.remainingMs > 0 && f.shotsRemaining > 0);
        this.cameraFlashShots = f.shotsRemaining;
        this.refreshButtonVisuals();
      }),
    );

    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleDocumentVisibility);
  }

  private refreshButtonVisuals(): void {
    const ability = resolveAbilityButtonPresentation({
      characterId: this.characterId,
      unlockedAbilities: this.unlockedAbilities,
      cameraFlashActive: this.cameraFlashActive,
      cameraFlashShots: this.cameraFlashShots,
    });
    this.abilityMainEl.textContent = ability.label;
    this.abilitySubEl.textContent = ability.subLabel;
    this.abilityBtn.classList.toggle('is-flash', ability.isFlash);
    this.rootEl.style.setProperty('--ability-accent', ability.accentColor);

    const swap = resolveSwapButtonPresentation(this.characterId);
    this.swapSubEl.textContent = swap.subLabel;
    this.rootEl.style.setProperty('--swap-accent', swap.accentColor);
  }

  private syncVisibility(force = false): void {
    const nextVisible = computeGamepadVisibility(this.visibilityState);
    if (!force && nextVisible === this.isVisible) return;

    this.isVisible = nextVisible;
    this.rootEl.classList.toggle('is-visible', nextVisible);
    this.rootEl.setAttribute('aria-hidden', String(!nextVisible));

    if (!nextVisible) {
      this.releaseAllInputs();
    }

    this.onVisibilityChange?.(nextVisible);
    EventBus.emit('gamepad:visibility', { visible: nextVisible });
  }

  destroy(): void {
    this.releaseAllInputs();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleDocumentVisibility);
    this.rootEl.remove();
  }
}
