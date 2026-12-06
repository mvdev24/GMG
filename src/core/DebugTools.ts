import type { WorldDefinition } from '@/data/types';

let debugUnlockOverride = false;

export function isDevMode(): boolean {
  return Boolean(import.meta.env?.DEV);
}

/**
 * Attivo esclusivamente in Vite dev mode (`npm run dev`):
 * permette di sbloccare tutti i livelli implementati via `?unlockAll=1`
 * o tramite il pulsante `[DEV]` nella Mappa dei Mondi, senza toccare `localStorage`.
 */
export function isDebugUnlockAll(search?: string): boolean {
  if (!isDevMode()) return false;
  if (debugUnlockOverride) return true;
  const query = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!query) return false;
  const params = new URLSearchParams(query);
  return params.get('unlockAll') === '1' || params.get('debug') === '1';
}

export function setDebugUnlockAll(enabled: boolean): void {
  if (!isDevMode()) return;
  debugUnlockOverride = enabled;
}

/**
 * Risolve `?level=2-1` o `?level=world2_level1` esclusivamente in dev mode
 * verso un `level.id` implementato.
 */
export function resolveDebugLevelId(
  worlds: readonly WorldDefinition[],
  search?: string,
  devMode: boolean = isDevMode(),
): string | null {
  if (!devMode) return null;
  const query = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!query) return null;
  const raw = new URLSearchParams(query).get('level')?.trim();
  if (!raw) return null;

  for (const world of worlds) {
    for (const lvl of world.levels) {
      if (!lvl.implemented) continue;
      if (lvl.id === raw || lvl.code === raw) {
        return lvl.id;
      }
    }
  }
  return null;
}
