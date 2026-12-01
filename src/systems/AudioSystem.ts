import { EventBus } from '@/core/EventBus';

type OscType = OscillatorType;

class RetroAudioSystem {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;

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

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else {
      this.ensureContext();
    }
    EventBus.emit('audio:mute-changed', { muted: this.muted });
    return this.muted;
  }

  playJump(): void {
    this.playTone(250, 560, 0.14, 'square', 0.07);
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

  playHurt(): void {
    this.playTone(220, 90, 0.22, 'sawtooth', 0.1);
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

  startMusic(): void {
    if (this.musicTimer || this.muted) return;
    // Gentle nocturnal 16-bit chiptune arpeggio (World 1: Lockdown & Messages)
    const arpeggio = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      const note = arpeggio[this.musicStep % arpeggio.length];
      this.playTone(note, note, 0.18, 'triangle', 0.024);
      this.musicStep++;
    }, 320);
  }

  stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audioSystem = new RetroAudioSystem();
