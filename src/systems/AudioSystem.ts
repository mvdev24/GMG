import { EventBus } from '@/core/EventBus';

type OscType = OscillatorType;

export type MusicTrackId = 'world1' | 'world2' | 'world3' | 'boss' | 'star_sprint';

export interface MusicTrackDefinition {
  id: MusicTrackId;
  label: string;
  stepMs: number;
  melodyWave: OscType;
  bassWave: OscType;
  melodyGain: number;
  bassGain: number;
  melody: readonly (number | null)[];
  bass: readonly (number | null)[];
}

/**
 * Distinct 16-bit chiptune tracks for World 1 (warm nocturnal), World 2 (sunny Tuscan),
 * and Boss arenas (adrenaline-pumping driving riff).
 */
export const MUSIC_TRACKS: Record<MusicTrackId, MusicTrackDefinition> = {
  world1: {
    id: 'world1',
    label: 'World 1 · Nocturnal Warm',
    stepMs: 270,
    melodyWave: 'triangle',
    bassWave: 'sine',
    melodyGain: 0.026,
    bassGain: 0.022,
    // Warm nocturnal Cmaj7 -> Am7 -> Fmaj7 -> G6 arpeggio
    melody: [
      261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 329.63,
      220.0, 261.63, 329.63, 392.0, 349.23, 329.63, 293.66, null,
    ],
    bass: [
      130.81, null, null, null, 110.0, null, null, null,
      87.31, null, null, null, 98.0, null, 110.0, null,
    ],
  },
  world2: {
    id: 'world2',
    label: 'World 2 · Sunny Tuscan',
    stepMs: 215,
    melodyWave: 'triangle',
    bassWave: 'square',
    melodyGain: 0.027,
    bassGain: 0.013,
    // Bright sunny D major pastoral bounce (D5-F#5-A5-B5-G5-E5-A4)
    melody: [
      587.33, 739.99, 880.0, 739.99, 987.77, 880.0, 739.99, 659.25,
      587.33, 659.25, 783.99, 987.77, 880.0, 739.99, 659.25, 587.33,
    ],
    bass: [
      146.83, null, 220.0, null, 196.0, null, 246.94, null,
      146.83, null, 196.0, null, 220.0, null, 164.81, null,
    ],
  },
  world3: {
    id: 'world3',
    label: 'World 3 · Building Our World',
    stepMs: 185,
    melodyWave: 'square',
    bassWave: 'triangle',
    melodyGain: 0.022,
    bassGain: 0.026,
    // Ritmo allegro e operoso in Sol maggiore (cantiere & casa nuova)
    melody: [
      392.0, 493.88, 587.33, null, 659.25, 587.33, 493.88, 587.33,
      783.99, null, 659.25, 587.33, 493.88, 440.0, 392.0, null,
      523.25, 587.33, 659.25, 783.99, 659.25, null, 587.33, 493.88,
      440.0, 493.88, 587.33, 659.25, 587.33, null, 392.0, null,
    ],
    bass: [
      196.0, null, 293.66, 196.0, 130.81, null, 196.0, 130.81,
      146.83, null, 220.0, 146.83, 196.0, null, 146.83, null,
      130.81, null, 196.0, 130.81, 164.81, null, 246.94, 164.81,
      146.83, null, 220.0, 146.83, 196.0, 146.83, 196.0, null,
    ],
  },
  boss: {
    id: 'boss',
    label: 'Boss · High Adrenaline',
    stepMs: 145,
    melodyWave: 'square',
    bassWave: 'sawtooth',
    melodyGain: 0.025,
    bassGain: 0.02,
    // Urgent D minor / Phrygian driving boss motif
    melody: [
      293.66, 311.13, 349.23, 440.0, 466.16, 440.0, 349.23, 311.13,
      587.33, null, 523.25, 466.16, 440.0, 349.23, 440.0, 523.25,
    ],
    bass: [
      146.83, 146.83, 155.56, 146.83, 174.61, 146.83, 155.56, 130.81,
      146.83, 146.83, 174.61, 164.81, 146.83, 130.81, 116.54, 130.81,
    ],
  },
  star_sprint: {
    id: 'star_sprint',
    label: 'Stella Sprint · Energetic Rush',
    stepMs: 96,
    melodyWave: 'square',
    bassWave: 'triangle',
    melodyGain: 0.024,
    bassGain: 0.026,
    // Ritmo energico in Do maggiore: arpeggio veloce con salti d'ottava (stile Super Star)
    melody: [
      523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 783.99, 1046.5,
      587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 880.0, 1174.66,
      659.25, 783.99, 987.77, 1318.51, 987.77, 783.99, 659.25, 783.99,
      698.46, 880.0, 1046.5, 1396.91, 1046.5, 880.0, 783.99, 1046.5,
    ],
    bass: [
      130.81, 261.63, 130.81, 261.63, 130.81, 261.63, 130.81, 261.63,
      146.83, 293.66, 146.83, 293.66, 146.83, 293.66, 146.83, 293.66,
      164.81, 329.63, 164.81, 329.63, 164.81, 329.63, 164.81, 329.63,
      174.61, 349.23, 174.61, 349.23, 196.0, 392.0, 196.0, 392.0,
    ],
  },
};

export function resolveWorldMusicTrack(worldId: number): MusicTrackId {
  if (worldId === 3) return 'world3';
  if (worldId === 2) return 'world2';
  return 'world1';
}

const COMBO_SCALE_HZ = [
  523.25, // step 1: C5
  587.33, // step 2: D5
  659.25, // step 3: E5
  783.99, // step 4: G5
  880.0, // step 5: A5
  1046.5, // step 6: C6
  1174.66, // step 7: D6
  1318.51, // step 8+: E6
] as const;

export function computeComboPitchHz(step: number): number {
  const clampedIdx = Math.max(0, Math.min(COMBO_SCALE_HZ.length - 1, Math.floor(step) - 1));
  return COMBO_SCALE_HZ[clampedIdx];
}

export class RetroAudioSystem {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private playingTrack: MusicTrackId | null = null;
  private desiredTrack: MusicTrackId | null = null;
  private starOverride = false;
  private resumeTrackAfterStar: MusicTrackId | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscType = 'square',
    gainLevel = 0.08,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  isMuted(): boolean {
    return this.muted;
  }

  getCurrentTrack(): MusicTrackId | null {
    return this.playingTrack;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.clearMusicInterval();
    } else {
      this.ensureContext();
      if (this.desiredTrack) {
        this.playTrack(this.desiredTrack);
      }
    }
    EventBus.emit('audio:mute-changed', { muted: this.muted });
    return this.muted;
  }

  playJump(): void {
    this.playTone(250, 560, 0.14, 'square', 0.07);
  }

  playDoubleJump(): void {
    this.playTone(390, 740, 0.11, 'triangle', 0.08, 0);
    this.playTone(580, 960, 0.12, 'sine', 0.065, 0.04);
  }

  playTacticalMap(): void {
    this.playTone(523.25, 659.25, 0.11, 'sine', 0.085, 0);
    this.playTone(783.99, 1046.5, 0.18, 'triangle', 0.075, 0.06);
  }

  playSpring(): void {
    this.playTone(190, 780, 0.18, 'triangle', 0.095, 0);
    this.playTone(340, 1140, 0.16, 'sine', 0.07, 0.045);
  }

  playCrumble(): void {
    this.playTone(190, 82, 0.09, 'sawtooth', 0.085, 0);
    this.playTone(150, 62, 0.1, 'square', 0.07, 0.06);
    this.playTone(110, 44, 0.12, 'sawtooth', 0.065, 0.12);
  }

  playCombo(step: number): void {
    const baseHz = computeComboPitchHz(step);
    this.playTone(baseHz, baseHz * 1.12, 0.1, 'triangle', 0.095, 0);
    if (step >= 2) {
      this.playTone(baseHz * 1.25, baseHz * 1.5, 0.13, 'sine', 0.08, 0.055);
    }
    if (step >= 4) {
      this.playTone(baseHz * 1.5, baseHz * 2.0, 0.18, 'triangle', 0.09, 0.11);
    }
  }

  playTimerTick(urgent = false): void {
    if (urgent) {
      this.playTone(1318.51, 1174.66, 0.055, 'square', 0.07, 0);
      this.playTone(1567.98, 1567.98, 0.05, 'triangle', 0.055, 0.06);
      return;
    }
    this.playTone(987.77, 880.0, 0.055, 'square', 0.06, 0);
  }

  playCoin(): void {
    this.playTone(987.77, 987.77, 0.06, 'square', 0.07, 0);
    this.playTone(1318.51, 1318.51, 0.14, 'square', 0.07, 0.06);
  }

  playSouvenir(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.12, 'triangle', 0.1, idx * 0.07);
    });
  }

  playStomp(): void {
    this.playTone(320, 110, 0.11, 'sawtooth', 0.09);
  }

  playShellKick(): void {
    this.playTone(190, 520, 0.12, 'square', 0.085);
  }

  playShoot(): void {
    this.playTone(540, 210, 0.11, 'sawtooth', 0.06);
  }

  playBlockBump(): void {
    this.playTone(170, 260, 0.08, 'triangle', 0.09);
  }

  playShieldUp(): void {
    this.playTone(523.25, 659.25, 0.09, 'triangle', 0.09, 0);
    this.playTone(783.99, 1046.5, 0.16, 'sine', 0.09, 0.07);
  }

  playShieldBreak(): void {
    this.playTone(620, 180, 0.18, 'triangle', 0.09);
  }

  playSwap(): void {
    this.playTone(440, 660, 0.08, 'triangle', 0.08, 0);
    this.playTone(660, 880, 0.09, 'triangle', 0.07, 0.06);
  }

  playAbility(): void {
    this.playTone(392, 784, 0.16, 'sine', 0.09, 0);
    this.playTone(587.33, 1174.66, 0.18, 'triangle', 0.07, 0.05);
  }

  /** Martello da Cantiere (`breaker_smash`): colpo deciso + frantumazione mattoni. */
  playBreakerSmash(): void {
    this.playTone(210, 68, 0.14, 'sawtooth', 0.11, 0);
    this.playTone(340, 120, 0.1, 'square', 0.085, 0.03);
    this.playTone(140, 52, 0.14, 'triangle', 0.1, 0.07);
  }

  /** Blocco Progetto (`blueprint_block`): snap architettonico + arpeggio cristallino. */
  playBlueprintBlock(): void {
    this.playTone(440, 659.25, 0.08, 'triangle', 0.085, 0);
    this.playTone(659.25, 987.77, 0.11, 'sine', 0.08, 0.05);
    this.playTone(987.77, 1318.51, 0.14, 'triangle', 0.075, 0.1);
  }

  playHurt(): void {
    this.playTone(220, 90, 0.22, 'sawtooth', 0.1);
  }

  playBossVictoryFanfare(): void {
    const fanfare = [
      { f: 523.25, d: 0.11, t: 0 },
      { f: 659.25, d: 0.11, t: 0.1 },
      { f: 783.99, d: 0.12, t: 0.2 },
      { f: 1046.5, d: 0.22, t: 0.32 },
      { f: 987.77, d: 0.12, t: 0.55 },
      { f: 1046.5, d: 0.34, t: 0.68 },
    ];
    for (const note of fanfare) {
      this.playTone(note.f, note.f, note.d, 'triangle', 0.105, note.t);
    }
  }

  /** Flash Fotocamera: otturatore + lampo acuto. */
  playCameraFlash(): void {
    this.playTone(1800, 900, 0.035, 'square', 0.07, 0);
    this.playTone(240, 140, 0.05, 'sawtooth', 0.06, 0.03);
    this.playTone(1318.51, 2093, 0.16, 'triangle', 0.085, 0.06);
  }

  /** Raccolta di un power-up attivo (Flash Fotocamera). */
  playPowerUpGrab(): void {
    this.playTone(659.25, 987.77, 0.08, 'triangle', 0.09, 0);
    this.playTone(987.77, 1318.51, 0.1, 'square', 0.06, 0.06);
    this.playTone(1318.51, 1760, 0.14, 'sine', 0.08, 0.12);
  }

  /** Jingle energico all'attivazione della Stella Sprint. */
  playStarSprintJingle(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.09, 'square', 0.075, idx * 0.055);
    });
    this.playTone(1046.5, 2093, 0.22, 'triangle', 0.08, 0.46);
  }

  /** Fine della Stella Sprint (scia discendente). */
  playStarSprintEnd(): void {
    this.playTone(1318.51, 440, 0.34, 'triangle', 0.08, 0);
  }

  playStarFanfare(): void {
    const melody = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 659.25, d: 0.12, t: 0.12 },
      { f: 783.99, d: 0.12, t: 0.24 },
      { f: 1046.5, d: 0.28, t: 0.36 },
      { f: 880.0, d: 0.12, t: 0.66 },
      { f: 1046.5, d: 0.42, t: 0.78 },
    ];
    for (const m of melody) {
      this.playTone(m.f, m.f, m.d, 'triangle', 0.11, m.t);
    }
  }

  isStarMusicActive(): boolean {
    return this.starOverride;
  }

  /** Ritmo energico della Stella Sprint: sovrascrive la musica corrente e ne ricorda il ritorno. */
  startStarMusic(): void {
    if (this.starOverride) return;
    this.starOverride = true;
    this.resumeTrackAfterStar = this.desiredTrack;
    this.playTrack('star_sprint');
  }

  endStarMusic(): void {
    if (!this.starOverride) return;
    this.starOverride = false;
    const resume = this.resumeTrackAfterStar;
    this.resumeTrackAfterStar = null;
    if (resume) {
      this.playTrack(resume);
    } else {
      this.desiredTrack = null;
      this.clearMusicInterval();
    }
  }

  startMusic(track: MusicTrackId = 'world1'): void {
    // Durante la Stella Sprint la traccia richiesta viene solo memorizzata (si riprende a fine effetto)
    if (this.starOverride) {
      this.resumeTrackAfterStar = track;
      return;
    }
    this.playTrack(track);
  }

  private playTrack(track: MusicTrackId): void {
    this.desiredTrack = track;
    if (this.muted) return;
    if (this.musicTimer && this.playingTrack === track) return;

    this.clearMusicInterval();
    const def = MUSIC_TRACKS[track];
    this.playingTrack = track;
    this.musicStep = 0;

    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      const stepIdx = this.musicStep % def.melody.length;
      const melodyNote = def.melody[stepIdx];
      const bassNote = def.bass[stepIdx % def.bass.length];
      if (melodyNote != null) {
        this.playTone(
          melodyNote,
          melodyNote,
          Math.min(0.2, (def.stepMs / 1000) * 0.72),
          def.melodyWave,
          def.melodyGain,
        );
      }
      if (bassNote != null) {
        this.playTone(
          bassNote,
          bassNote,
          Math.min(0.24, (def.stepMs / 1000) * 0.85),
          def.bassWave,
          def.bassGain,
        );
      }
      this.musicStep++;
    }, def.stepMs);
  }

  stopMusic(): void {
    this.starOverride = false;
    this.resumeTrackAfterStar = null;
    this.desiredTrack = null;
    this.clearMusicInterval();
  }

  private clearMusicInterval(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.playingTrack = null;
  }
}

export const audioSystem = new RetroAudioSystem();
