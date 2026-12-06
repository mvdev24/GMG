import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@/core/Constants';

export type OrientationMode = 'landscape' | 'portrait';
export type ViewportLayoutMode = 'desktop-centered' | 'landscape-touch' | 'portrait-console';
export type ControlsPlacement = 'none' | 'overlay-edges' | 'bottom-deck';

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ViewportMetricsInput {
  width: number;
  height: number;
  offsetTop?: number;
  offsetLeft?: number;
  isTouchDevice: boolean;
  gamepadVisible: boolean;
  safeArea?: Partial<SafeAreaInsets>;
  aspectRatio?: number;
}

export interface ComputedViewportLayout {
  orientation: OrientationMode;
  mode: ViewportLayoutMode;
  controlsPlacement: ControlsPlacement;
  viewportWidth: number;
  viewportHeight: number;
  offsetTop: number;
  offsetLeft: number;
  /** Target pixel rectangle for #game-container inside #app-shell */
  stage: {
    top: number;
    left: number;
    width: number;
    height: number;
  };
  /** Fitted 16:9 canvas dimensions inside the stage */
  canvas: {
    width: number;
    height: number;
  };
  /** Dedicated height below stage for portrait handheld deck (0 in landscape/desktop) */
  deckHeight: number;
}

export interface IosInstallBannerInput {
  userAgent: string;
  maxTouchPoints?: number;
  isStandalone: boolean;
  dismissed: boolean;
}

export const IOS_INSTALL_BANNER_STORAGE_KEY = 'our_journey_ios_install_banner_dismissed_v1';
export const DEFAULT_ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

const PORTRAIT_MAX_STAGE_RATIO = 0.56;
const PORTRAIT_MIN_STAGE_HEIGHT = 120;

function fitAspect(boxW: number, boxH: number, aspect: number): { width: number; height: number } {
  const safeW = Math.max(1, boxW);
  const safeH = Math.max(1, boxH);
  if (safeW / safeH > aspect) {
    const height = safeH;
    const width = Math.max(1, Math.round(height * aspect));
    return { width: Math.min(safeW, width), height };
  }
  const width = safeW;
  const height = Math.max(1, Math.round(width / aspect));
  return { width, height: Math.min(safeH, height) };
}

/**
 * Pure layout calculation for Desktop, Landscape mobile overlay, and Portrait Game Boy / DS mode.
 * Avoids any flex/margin conflict with Phaser.Scale.FIT by computing explicit stage dimensions.
 */
export function computeViewportLayout(input: ViewportMetricsInput): ComputedViewportLayout {
  const viewportWidth = Math.max(1, Math.round(input.width));
  const viewportHeight = Math.max(1, Math.round(input.height));
  const offsetTop = Math.max(0, Math.round(input.offsetTop ?? 0));
  const offsetLeft = Math.max(0, Math.round(input.offsetLeft ?? 0));
  const aspect = input.aspectRatio ?? DEFAULT_ASPECT_RATIO;
  const safeTop = Math.max(0, Math.round(input.safeArea?.top ?? 0));

  const orientation: OrientationMode = viewportHeight > viewportWidth ? 'portrait' : 'landscape';

  if (!input.gamepadVisible) {
    const canvas = fitAspect(viewportWidth, viewportHeight, aspect);
    return {
      orientation,
      mode: 'desktop-centered',
      controlsPlacement: 'none',
      viewportWidth,
      viewportHeight,
      offsetTop,
      offsetLeft,
      stage: {
        top: 0,
        left: 0,
        width: viewportWidth,
        height: viewportHeight,
      },
      canvas,
      deckHeight: 0,
    };
  }

  if (orientation === 'portrait') {
    const availableH = Math.max(PORTRAIT_MIN_STAGE_HEIGHT, viewportHeight - safeTop);
    const idealStageH = Math.round(viewportWidth / aspect);
    const maxStageH = Math.max(
      PORTRAIT_MIN_STAGE_HEIGHT,
      Math.floor(availableH * PORTRAIT_MAX_STAGE_RATIO),
    );
    const stageHeight = Math.min(availableH, Math.min(idealStageH, maxStageH));
    const canvas = fitAspect(viewportWidth, stageHeight, aspect);
    const deckHeight = Math.max(0, viewportHeight - safeTop - stageHeight);

    return {
      orientation,
      mode: 'portrait-console',
      controlsPlacement: 'bottom-deck',
      viewportWidth,
      viewportHeight,
      offsetTop,
      offsetLeft,
      stage: {
        top: safeTop,
        left: 0,
        width: viewportWidth,
        height: stageHeight,
      },
      canvas,
      deckHeight,
    };
  }

  // Landscape with touch overlay: canvas uses 100% of real visualViewport height, centered
  const canvas = fitAspect(viewportWidth, viewportHeight, aspect);
  return {
    orientation,
    mode: 'landscape-touch',
    controlsPlacement: 'overlay-edges',
    viewportWidth,
    viewportHeight,
    offsetTop,
    offsetLeft,
    stage: {
      top: 0,
      left: 0,
      width: viewportWidth,
      height: viewportHeight,
    },
    canvas,
    deckHeight: 0,
  };
}

/**
 * Detects whether the current browser is iOS/iPadOS Safari (excluding third-party iOS browsers).
 */
export function isIosSafariUserAgent(userAgent: string, maxTouchPoints = 0): boolean {
  const isIosDevice =
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
  if (!isIosDevice) return false;
  const isWebKit = /AppleWebKit/i.test(userAgent);
  const isSafari = /Safari/i.test(userAgent);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS|DuckDuckGo/i.test(userAgent);
  return isWebKit && isSafari && !isOtherIosBrowser;
}

/**
 * Pure check for displaying the discrete "Add to Home Screen" banner on non-standalone iOS Safari.
 */
export function shouldShowIosInstallBanner(input: IosInstallBannerInput): boolean {
  if (input.isStandalone || input.dismissed) return false;
  return isIosSafariUserAgent(input.userAgent, input.maxTouchPoints ?? 0);
}

/**
 * Runtime touch capability detection (iPhone/iPad/Android touch or coarse pointer).
 */
export function detectTouchDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const hasTouchPoints = (navigator.maxTouchPoints ?? 0) > 0;
  const hasOntouchstart = 'ontouchstart' in window;
  const hasCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return hasTouchPoints || hasOntouchstart || hasCoarsePointer;
}

function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(display-mode: standalone)').matches;
  }
  return false;
}

function readSafeAreaInsets(): SafeAreaInsets {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }
  const styles = getComputedStyle(document.documentElement);
  const parsePx = (prop: string): number => {
    const raw = styles.getPropertyValue(prop).trim();
    const num = Number.parseFloat(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  };
  return {
    top: parsePx('--sat'),
    right: parsePx('--sar'),
    bottom: parsePx('--sab'),
    left: parsePx('--sal'),
  };
}

function readBannerDismissed(): boolean {
  try {
    return window.localStorage.getItem(IOS_INSTALL_BANNER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeBannerDismissed(): void {
  try {
    window.localStorage.setItem(IOS_INSTALL_BANNER_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors (e.g. Safari Private Browsing quota)
  }
}

export class ViewportLayoutManager {
  private readonly shellEl: HTMLElement;
  private readonly containerEl: HTMLElement;
  private readonly game: Phaser.Game;
  private readonly isTouchDevice: boolean;
  private gamepadVisible = false;
  private rafId: number | null = null;
  private orientationTimers: number[] = [];
  private currentLayout: ComputedViewportLayout;
  private onLayoutChange?: (layout: ComputedViewportLayout) => void;
  private bannerEl: HTMLElement | null = null;

  constructor(options: {
    shellEl: HTMLElement;
    containerEl: HTMLElement;
    game: Phaser.Game;
    isTouchDevice?: boolean;
    onLayoutChange?: (layout: ComputedViewportLayout) => void;
  }) {
    this.shellEl = options.shellEl;
    this.containerEl = options.containerEl;
    this.game = options.game;
    this.isTouchDevice = options.isTouchDevice ?? detectTouchDevice();
    this.onLayoutChange = options.onLayoutChange;

    this.currentLayout = this.measureAndApply();
    this.bindEvents();
    this.installTouchGuards();
    this.mountIosInstallBannerIfNeeded();
  }

  getLayout(): ComputedViewportLayout {
    return this.currentLayout;
  }

  setGamepadVisible(visible: boolean): void {
    if (this.gamepadVisible === visible) return;
    this.gamepadVisible = visible;
    this.measureAndApply();
  }

  refresh(): void {
    this.measureAndApply();
  }

  private scheduleRefresh = (): void => {
    if (this.rafId !== null) return;
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null;
      this.measureAndApply();
    });
  };

  private handleOrientationChange = (): void => {
    for (const id of this.orientationTimers) {
      window.clearTimeout(id);
    }
    this.orientationTimers = [];

    if (typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    this.measureAndApply();
    // Safari iOS animates visualViewport asynchronously after orientationchange
    this.orientationTimers.push(
      window.setTimeout(() => this.measureAndApply(), 120),
      window.setTimeout(() => this.measureAndApply(), 320),
    );
  };

  private measureAndApply(): ComputedViewportLayout {
    const vv = window.visualViewport;
    const width = vv ? vv.width : window.innerWidth;
    const height = vv ? vv.height : window.innerHeight;
    const offsetTop = vv ? vv.offsetTop : 0;
    const offsetLeft = vv ? vv.offsetLeft : 0;
    const safeArea = readSafeAreaInsets();

    const layout = computeViewportLayout({
      width,
      height,
      offsetTop,
      offsetLeft,
      isTouchDevice: this.isTouchDevice,
      gamepadVisible: this.gamepadVisible,
      safeArea,
    });

    this.currentLayout = layout;

    const shell = this.shellEl;
    shell.dataset.layout = layout.mode;
    shell.dataset.orientation = layout.orientation;
    shell.style.width = `${layout.viewportWidth}px`;
    shell.style.height = `${layout.viewportHeight}px`;
    shell.style.top = `${layout.offsetTop}px`;
    shell.style.left = `${layout.offsetLeft}px`;
    shell.style.setProperty('--vv-width', `${layout.viewportWidth}px`);
    shell.style.setProperty('--vv-height', `${layout.viewportHeight}px`);
    shell.style.setProperty('--stage-top', `${layout.stage.top}px`);
    shell.style.setProperty('--stage-height', `${layout.stage.height}px`);
    shell.style.setProperty('--deck-height', `${layout.deckHeight}px`);

    const container = this.containerEl;
    container.style.top = `${layout.stage.top}px`;
    container.style.left = `${layout.stage.left}px`;
    container.style.width = `${layout.stage.width}px`;
    container.style.height = `${layout.stage.height}px`;

    // Refresh Phaser ScaleManager so canvas fits the updated stage cleanly
    if (this.game?.scale) {
      this.game.scale.refresh();
    }

    this.onLayoutChange?.(layout);
    return layout;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.scheduleRefresh, { passive: true });
    window.addEventListener('orientationchange', this.handleOrientationChange, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this.scheduleRefresh, { passive: true });
      window.visualViewport.addEventListener('scroll', this.scheduleRefresh, { passive: true });
    }
  }

  private preventGesture = (ev: Event): void => {
    ev.preventDefault();
  };

  private preventContextMenu = (ev: Event): void => {
    ev.preventDefault();
  };

  private installTouchGuards(): void {
    // Block Safari iOS pinch-zoom gestures and accidental long-press menus on the game shell
    document.addEventListener('gesturestart', this.preventGesture, { passive: false });
    document.addEventListener('gesturechange', this.preventGesture, { passive: false });
    document.addEventListener('gestureend', this.preventGesture, { passive: false });
    this.shellEl.addEventListener('contextmenu', this.preventContextMenu);
  }

  private mountIosInstallBannerIfNeeded(): void {
    const show = shouldShowIosInstallBanner({
      userAgent: navigator.userAgent ?? '',
      maxTouchPoints: navigator.maxTouchPoints ?? 0,
      isStandalone: isStandaloneDisplayMode(),
      dismissed: readBannerDismissed(),
    });
    if (!show) return;

    const banner = document.createElement('div');
    banner.id = 'ios-pwa-banner';
    banner.className = 'ios-pwa-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');

    const text = document.createElement('span');
    text.className = 'ios-pwa-banner__text';
    text.textContent =
      'Per giocare a tutto schermo: Condividi → Aggiungi alla schermata Home';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ios-pwa-banner__close';
    closeBtn.setAttribute('aria-label', 'Chiudi suggerimento schermo intero');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      writeBannerDismissed();
      banner.remove();
      this.bannerEl = null;
    });

    banner.append(text, closeBtn);
    this.shellEl.appendChild(banner);
    this.bannerEl = banner;
  }

  destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const id of this.orientationTimers) {
      window.clearTimeout(id);
    }
    this.orientationTimers = [];
    window.removeEventListener('resize', this.scheduleRefresh);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this.scheduleRefresh);
      window.visualViewport.removeEventListener('scroll', this.scheduleRefresh);
    }
    document.removeEventListener('gesturestart', this.preventGesture);
    document.removeEventListener('gesturechange', this.preventGesture);
    document.removeEventListener('gestureend', this.preventGesture);
    this.shellEl.removeEventListener('contextmenu', this.preventContextMenu);
    this.bannerEl?.remove();
    this.bannerEl = null;
  }
}
