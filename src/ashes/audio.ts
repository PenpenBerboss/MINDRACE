import type { WorldId } from './types';

class AshesAudioManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private activeTrack: 'none' | WorldId | 'boss' = 'none';

  public configure(enabled: boolean, musicVolume: number, sfxVolume: number): void {
    this.enabled = enabled;
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (!enabled) {
      this.stopMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    freqEnd?: number,
    isMusic = false,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = isMusic ? this.musicVolume : this.sfxVolume;
    if (scale <= 0.001) return;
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
      gain.gain.linearRampToValueAtTime(vol * scale, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    } catch {
      // Ignore sandbox audio errors
    }
  }

  public startMusic(world: WorldId, isBoss: boolean): void {
    const track = isBoss ? 'boss' : world;
    if (this.activeTrack === track && this.musicTimer !== null) return;
    this.stopMusic();
    if (!this.enabled) return;
    this.activeTrack = track;
    this.musicStep = 0;

    const tempoMs =
      track === 'boss'
        ? 185
        : track === 'heart_of_eternity'
          ? 245
          : track === 'sky_kingdom'
            ? 275
            : track === 'depths_of_ash' || track === 'shadow_realm'
              ? 295
              : 335;

    const melodies: Record<string, number[]> = {
      forgotten_lands: [293.66, 349.23, 440, 523.25, 440, 392, 349.23, 329.63],
      depths_of_ash: [146.83, 155.56, 174.61, 146.83, 130.81, 146.83, 196, 155.56],
      sky_kingdom: [392, 493.88, 587.33, 659.25, 587.33, 493.88, 440, 523.25],
      whispering_forest: [261.63, 311.13, 392, 349.23, 293.66, 311.13, 246.94, 261.63],
      kings_ruins: [220, 261.63, 329.63, 293.66, 246.94, 220, 196, 207.65],
      shadow_realm: [164.81, 174.61, 207.65, 164.81, 146.83, 164.81, 130.81, 155.56],
      heart_of_eternity: [329.63, 392, 493.88, 659.25, 587.33, 493.88, 440, 523.25],
      boss: [146.83, 146.83, 220, 174.61, 146.83, 233.08, 220, 164.81],
    };
    const notes = melodies[track] ?? melodies.forgotten_lands;

    const stepFn = () => {
      if (!this.enabled) return;
      const i = this.musicStep % 8;
      const isDark = track === 'depths_of_ash' || track === 'shadow_realm' || track === 'boss';
      this.tone(
        notes[i],
        track === 'boss' ? 0.16 : 0.26,
        isDark ? 'sawtooth' : 'triangle',
        isDark ? 0.032 : 0.052,
        0,
        undefined,
        true,
      );
      if (i % (track === 'boss' ? 2 : 4) === 0) {
        this.tone(
          track === 'boss' ? 92 : notes[i] * 0.5,
          track === 'boss' ? 0.14 : 0.5,
          track === 'boss' ? 'triangle' : 'sine',
          track === 'boss' ? 0.068 : 0.048,
          0,
          track === 'boss' ? 44 : undefined,
          true,
        );
      }
      this.musicStep += 1;
    };

    this.musicTimer = window.setInterval(stepFn, tempoMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.activeTrack = 'none';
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
    this.tone(660, 0.05, 'triangle', 0.04, 0, 520);
  }
}

export const audio = new AshesAudioManager();
