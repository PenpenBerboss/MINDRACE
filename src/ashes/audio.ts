import type { WorldId } from './types';

interface TrackDef {
  tempoMs: number;
  melody: number[];
  arp: number[];
  bass: number[];
  pad: [number, number];
  dark: boolean;
  filterHz: number;
}

const TRACKS: Record<'title' | WorldId | 'boss', TrackDef> = {
  title: {
    tempoMs: 360,
    melody: [293.66, 349.23, 440, 392, 349.23, 329.63, 293.66, 261.63],
    arp: [146.83, 220, 293.66, 349.23, 220, 293.66, 349.23, 440],
    bass: [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110, 110],
    pad: [146.83, 220],
    dark: false,
    filterHz: 1150,
  },
  forgotten_lands: {
    tempoMs: 310,
    melody: [293.66, 349.23, 440, 523.25, 440, 392, 349.23, 329.63, 293.66, 440, 523.25, 587.33, 523.25, 440, 392, 349.23],
    arp: [146.83, 220, 293.66, 349.23, 174.61, 220, 261.63, 349.23],
    bass: [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 110, 110],
    pad: [146.83, 220],
    dark: false,
    filterHz: 1400,
  },
  depths_of_ash: {
    tempoMs: 265,
    melody: [146.83, 155.56, 174.61, 146.83, 130.81, 146.83, 196, 155.56, 146.83, 174.61, 220, 196, 174.61, 155.56, 146.83, 130.81],
    arp: [73.42, 110, 146.83, 155.56, 73.42, 110, 174.61, 146.83],
    bass: [73.42, 73.42, 87.31, 73.42, 65.41, 73.42, 98, 77.78],
    pad: [73.42, 110],
    dark: true,
    filterHz: 850,
  },
  sky_kingdom: {
    tempoMs: 255,
    melody: [392, 493.88, 587.33, 659.25, 587.33, 493.88, 440, 523.25, 392, 587.33, 783.99, 659.25, 587.33, 493.88, 440, 392],
    arp: [196, 246.94, 293.66, 392, 220, 261.63, 329.63, 392],
    bass: [196, 196, 164.81, 164.81, 146.83, 146.83, 130.81, 130.81],
    pad: [196, 293.66],
    dark: false,
    filterHz: 1850,
  },
  whispering_forest: {
    tempoMs: 325,
    melody: [261.63, 311.13, 392, 349.23, 293.66, 311.13, 246.94, 261.63, 392, 466.16, 392, 349.23, 311.13, 293.66, 261.63, 246.94],
    arp: [130.81, 196, 261.63, 311.13, 146.83, 220, 293.66, 349.23],
    bass: [130.81, 130.81, 155.56, 155.56, 146.83, 146.83, 123.47, 123.47],
    pad: [130.81, 196],
    dark: false,
    filterHz: 1080,
  },
  kings_ruins: {
    tempoMs: 285,
    melody: [220, 261.63, 329.63, 293.66, 246.94, 220, 196, 207.65, 220, 329.63, 440, 392, 329.63, 293.66, 261.63, 246.94],
    arp: [110, 164.81, 220, 261.63, 98, 146.83, 196, 246.94],
    bass: [110, 110, 87.31, 87.31, 98, 98, 82.41, 82.41],
    pad: [110, 164.81],
    dark: true,
    filterHz: 980,
  },
  shadow_realm: {
    tempoMs: 290,
    melody: [164.81, 174.61, 207.65, 164.81, 146.83, 164.81, 130.81, 155.56, 207.65, 246.94, 220, 174.61, 164.81, 155.56, 146.83, 130.81],
    arp: [82.41, 123.47, 164.81, 207.65, 73.42, 110, 146.83, 174.61],
    bass: [82.41, 82.41, 98, 82.41, 73.42, 73.42, 65.41, 77.78],
    pad: [82.41, 123.47],
    dark: true,
    filterHz: 780,
  },
  heart_of_eternity: {
    tempoMs: 240,
    melody: [329.63, 392, 493.88, 659.25, 587.33, 493.88, 440, 523.25, 329.63, 493.88, 659.25, 783.99, 659.25, 587.33, 493.88, 440],
    arp: [164.81, 246.94, 329.63, 392, 196, 246.94, 293.66, 392],
    bass: [164.81, 164.81, 130.81, 130.81, 146.83, 146.83, 123.47, 123.47],
    pad: [164.81, 246.94],
    dark: false,
    filterHz: 1700,
  },
  boss: {
    tempoMs: 185,
    melody: [146.83, 146.83, 220, 174.61, 146.83, 233.08, 220, 164.81, 146.83, 220, 293.66, 233.08, 220, 174.61, 164.81, 155.56],
    arp: [73.42, 146.83, 110, 146.83, 73.42, 155.56, 110, 130.81],
    bass: [73.42, 73.42, 73.42, 87.31, 73.42, 73.42, 98, 82.41],
    pad: [73.42, 110],
    dark: true,
    filterHz: 1200,
  },
};

class AshesAudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private padOscA: OscillatorNode | null = null;
  private padOscB: OscillatorNode | null = null;
  private padGain: GainNode | null = null;
  private unlocked = false;

  private enabled = true;
  private musicVolume = 0.55;
  private sfxVolume = 0.72;
  private ducked = false;

  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private musicStep = 0;
  private activeTrack: 'none' | 'title' | WorldId | 'boss' = 'none';
  private desiredTrack: 'title' | WorldId | 'boss' = 'title';

  public configure(enabled: boolean, musicVolume: number, sfxVolume: number): void {
    this.enabled = enabled;
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.applyMusicGain();
    if (!enabled) {
      this.stopMusic(false);
    } else if (this.activeTrack === 'none' && this.unlocked) {
      this.startTrack(this.desiredTrack);
    }
  }

  public setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.applyMusicGain();
  }

  private applyMusicGain(): void {
    if (!this.ctx || !this.musicGain) return;
    const target = !this.enabled ? 0 : this.musicVolume * (this.ducked ? 0.36 : 1);
    const now = this.ctx.currentTime;
    try {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(target, now, 0.08);
    } catch {
      // Ignore sandbox audio errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
        this.musicFilter = this.ctx.createBiquadFilter();
        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = 1350;
        this.musicFilter.Q.value = 0.7;

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.enabled ? this.musicVolume * (this.ducked ? 0.36 : 1) : 0;
        this.musicFilter.connect(this.musicGain);
        this.musicGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        // Silent 1-sample buffer reliably unlocks iOS Safari & Chrome Mobile Web Audio
        const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      }
      if (this.enabled && this.activeTrack !== this.desiredTrack) {
        this.startTrack(this.desiredTrack);
      } else if (this.enabled && this.schedulerTimer === null) {
        this.startTrack(this.desiredTrack);
      }
    } catch {
      // Ignore autoplay errors
    }
  }

  public resumeIfNeeded(): void {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended' && this.enabled) {
      void this.ctx.resume().catch(() => {});
    }
    if (this.enabled && this.unlocked && this.schedulerTimer === null) {
      this.startTrack(this.desiredTrack);
    }
  }

  private startPad(trackDef: TrackDef): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicFilter) return;
    this.stopPad();
    try {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(trackDef.dark ? 0.052 : 0.044, ctx.currentTime + 0.65);
      gain.connect(this.musicFilter);

      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(trackDef.pad[0], ctx.currentTime);
      oscA.connect(gain);

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(trackDef.pad[1] * 1.003, ctx.currentTime);
      oscB.connect(gain);

      oscA.start();
      oscB.start();
      this.padOscA = oscA;
      this.padOscB = oscB;
      this.padGain = gain;
      this.musicFilter.frequency.setTargetAtTime(trackDef.filterHz, ctx.currentTime, 0.25);
    } catch {
      // Ignore
    }
  }

  private stopPad(): void {
    if (this.padGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.padGain.gain.cancelScheduledValues(now);
        this.padGain.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {
        // Ignore
      }
    }
    const a = this.padOscA;
    const b = this.padOscB;
    this.padOscA = null;
    this.padOscB = null;
    this.padGain = null;
    window.setTimeout(() => {
      try {
        a?.stop();
        a?.disconnect();
      } catch {
        // Ignore
      }
      try {
        b?.stop();
        b?.disconnect();
      } catch {
        // Ignore
      }
    }, 260);
  }

  private musicTone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, freqEnd?: number): void {
    if (!this.ctx || !this.musicFilter) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, freqEnd), start + dur);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(this.musicFilter);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    } catch {
      // Ignore
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    freqEnd?: number,
  ): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (this.sfxVolume <= 0.001) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), start + dur);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol * this.sfxVolume, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    } catch {
      // Ignore
    }
  }

  private scheduleMusic(): void {
    if (!this.enabled || !this.ctx || this.activeTrack === 'none') return;
    if (this.ctx.state !== 'running') return;

    const trackDef = TRACKS[this.activeTrack] ?? TRACKS.forgotten_lands;
    const stepSec = trackDef.tempoMs / 1000;
    const lookahead = 0.28;

    // Guard against long background tab sleep
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.02;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = this.musicStep;
      const mIdx = step % trackDef.melody.length;
      const aIdx = step % trackDef.arp.length;
      const bIdx = Math.floor(step / 2) % trackDef.bass.length;

      // Soft flowing arpeggio (keeps every beat alive!)
      this.musicTone(
        trackDef.arp[aIdx],
        this.nextNoteTime,
        stepSec * 1.45,
        trackDef.dark ? 'triangle' : 'sine',
        trackDef.dark ? 0.032 : 0.038,
      );

      // Lead melody with gentle variation every alternate bar
      if (step % 2 === 0 || this.activeTrack === 'boss' || step % 4 === 3) {
        this.musicTone(
          trackDef.melody[mIdx],
          this.nextNoteTime,
          stepSec * (this.activeTrack === 'boss' ? 0.92 : 1.55),
          trackDef.dark ? 'sawtooth' : 'triangle',
          trackDef.dark ? 0.036 : 0.062,
        );
      }

      // Grounding warm bass & gentle rhythmic kick on downbeats
      if (step % 2 === 0) {
        this.musicTone(
          trackDef.bass[bIdx],
          this.nextNoteTime,
          stepSec * 1.85,
          'sine',
          0.07,
        );
      }
      if (step % (this.activeTrack === 'boss' ? 2 : 4) === 0) {
        this.musicTone(
          this.activeTrack === 'boss' ? 118 : 92,
          this.nextNoteTime,
          0.11,
          'triangle',
          this.activeTrack === 'boss' ? 0.09 : 0.048,
          42,
        );
      }

      this.nextNoteTime += stepSec;
      this.musicStep += 1;
    }
  }

  public startTitleMusic(): void {
    this.startTrack('title');
  }

  public startMusic(world: WorldId, isBoss: boolean): void {
    this.startTrack(isBoss ? 'boss' : world);
  }

  private startTrack(track: 'title' | WorldId | 'boss'): void {
    this.desiredTrack = track;
    if (!this.enabled) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.activeTrack === track && this.schedulerTimer !== null) {
      this.applyMusicGain();
      return;
    }

    this.stopMusic(false);
    this.activeTrack = track;
    this.musicStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.applyMusicGain();
    this.startPad(TRACKS[track] ?? TRACKS.forgotten_lands);

    this.schedulerTimer = window.setInterval(() => this.scheduleMusic(), 65);
    this.scheduleMusic();
  }

  public stopMusic(resetDesired = true): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.stopPad();
    this.activeTrack = 'none';
    if (resetDesired) {
      this.desiredTrack = 'title';
    }
  }

  public playJump(isDouble = false): void {
    this.tone(isDouble ? 340 : 210, 0.12, 'triangle', 0.075, 0, isDouble ? 620 : 410);
  }

  public playLand(): void {
    this.tone(120, 0.07, 'sine', 0.06, 0, 58);
  }

  public playSlash(heavy = false): void {
    this.tone(heavy ? 320 : 540, heavy ? 0.18 : 0.1, 'sawtooth', heavy ? 0.07 : 0.045, 0, heavy ? 85 : 170);
  }

  public playSpecial(): void {
    this.tone(420, 0.24, 'sawtooth', 0.065, 0, 960);
    this.tone(240, 0.28, 'triangle', 0.08, 0.05, 580);
  }

  public playHit(crit = false): void {
    this.tone(crit ? 680 : 220, 0.11, crit ? 'square' : 'triangle', crit ? 0.075 : 0.08, 0, 62);
    if (crit) this.tone(1040, 0.13, 'sine', 0.06, 0.03, 720);
  }

  public playPlayerHurt(): void {
    this.tone(175, 0.18, 'sawtooth', 0.085, 0, 68);
  }

  public playDodge(): void {
    this.tone(360, 0.1, 'sine', 0.055, 0, 180);
  }

  public playCoin(): void {
    this.tone(920, 0.07, 'sine', 0.06, 0);
    this.tone(1320, 0.12, 'sine', 0.06, 0.05);
  }

  public playHeal(): void {
    this.tone(440, 0.1, 'sine', 0.06, 0);
    this.tone(587.33, 0.12, 'sine', 0.065, 0.07);
    this.tone(880, 0.18, 'triangle', 0.07, 0.14);
  }

  public playChest(): void {
    this.tone(523.25, 0.12, 'triangle', 0.075, 0);
    this.tone(659.25, 0.12, 'triangle', 0.075, 0.09);
    this.tone(783.99, 0.14, 'triangle', 0.075, 0.18);
    this.tone(1046.5, 0.28, 'sine', 0.085, 0.27);
  }

  public playBreak(): void {
    this.tone(180, 0.09, 'square', 0.055, 0, 72);
    this.tone(120, 0.12, 'triangle', 0.06, 0.03, 45);
  }

  public playBossRoar(): void {
    this.tone(110, 0.55, 'sawtooth', 0.09, 0, 48);
    this.tone(165, 0.45, 'square', 0.04, 0.05, 62);
  }

  public playExplosion(): void {
    this.tone(140, 0.28, 'sawtooth', 0.095, 0, 34);
    this.tone(90, 0.34, 'triangle', 0.085, 0.04, 28);
  }

  public playVictory(): void {
    this.tone(523.25, 0.14, 'triangle', 0.08, 0);
    this.tone(659.25, 0.14, 'triangle', 0.08, 0.11);
    this.tone(783.99, 0.16, 'triangle', 0.08, 0.22);
    this.tone(1046.5, 0.38, 'sine', 0.09, 0.34);
  }

  public playLevelUp(): void {
    this.tone(392, 0.11, 'triangle', 0.07, 0);
    this.tone(493.88, 0.11, 'triangle', 0.07, 0.08);
    this.tone(587.33, 0.12, 'triangle', 0.075, 0.16);
    this.tone(783.99, 0.28, 'sine', 0.085, 0.25);
  }

  public playUiClick(): void {
    this.unlock();
    this.tone(660, 0.05, 'triangle', 0.04, 0, 520);
  }
}

export const audio = new AshesAudioManager();
