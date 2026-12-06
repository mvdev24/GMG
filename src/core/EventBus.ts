import type { AbilityId, CharacterId, DialogueLine } from '@/data/types';

export interface HudStatePayload {
  characterId: CharacterId;
  hp: number;
  maxHp: number;
  hasShield?: boolean;
  coins: number;
  souvenirsCollected: number;
  souvenirsTotal: number;
  levelTitle: string;
  abilityHint: string;
  unlockedAbilities?: AbilityId[];
  /** Modalità Relax attiva (5 cuori, burroni indolori). */
  relaxMode?: boolean;
}

export interface AbilityStatusPayload {
  active: boolean;
  label: string;
  remainingMs: number;
  totalMs: number;
  accentHex: number;
}

export interface AbilityToastPayload {
  title: string;
  description: string;
  accentHex: number;
}

export interface TimerStatusPayload {
  active: boolean;
  label: string;
  remainingMs: number;
  totalMs: number;
  warning: boolean;
}

export interface PowerUpStatusPayload {
  cameraFlash: {
    active: boolean;
    remainingMs: number;
    totalMs: number;
    shotsRemaining: number;
    maxShots: number;
  };
  starSprint: {
    active: boolean;
    remainingMs: number;
    totalMs: number;
  };
}

export interface TouchInputPayload {
  left?: boolean;
  right?: boolean;
  down?: boolean;
  jumpPressed?: boolean;
  abilityPressed?: boolean;
  swapPressed?: boolean;
}

export interface BossHudPayload {
  active: boolean;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  shieldActive: boolean;
  shieldHint?: string;
}

export type GameEvents = {
  'hud:update': HudStatePayload;
  'boss:update': BossHudPayload;
  'ability:status': AbilityStatusPayload;
  'ability:toast': AbilityToastPayload;
  'timer:status': TimerStatusPayload;
  'powerup:status': PowerUpStatusPayload;
  'relax:changed': { relaxMode: boolean };
  'ui:ready': undefined;
  'dialogue:show': { lines: DialogueLine[]; autoCloseMs?: number };
  'dialogue:hide': undefined;
  'souvenir:collected': { id: string; title: string; description: string };
  'touch:input': TouchInputPayload;
  'level:pause-toggle': undefined;
  'level:pause-state': { paused: boolean };
  'level:exit-to-map': undefined;
  'audio:mute-changed': { muted: boolean };
  'scene:active': { scene: string };
  'gamepad:toggle': undefined;
  'gamepad:visibility': { visible: boolean };
};

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEvents, Set<Listener<unknown>>>();

  on<K extends keyof GameEvents>(event: K, fn: Listener<GameEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<unknown>);
    return () => this.off(event, fn);
  }

  off<K extends keyof GameEvents>(event: K, fn: Listener<GameEvents[K]>): void {
    this.listeners.get(event)?.delete(fn as Listener<unknown>);
  }

  emit<K extends keyof GameEvents>(
    event: K,
    ...args: GameEvents[K] extends undefined ? [] : [GameEvents[K]]
  ): void {
    const payload = args[0] as GameEvents[K];
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      (fn as Listener<GameEvents[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const EventBus = new TypedEventBus();
