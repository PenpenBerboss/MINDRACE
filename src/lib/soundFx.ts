let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx) {
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedAudioCtx = new Ctor();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak: number = 0.08,
  delaySec: number = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore audio sandbox errors
  }
}

export function playMissSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(210, 0.14, 'triangle', 0.06);
}

export function playRadarSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(620, 0.09, 'sine', 0.06, 0);
  playTone(880, 0.12, 'sine', 0.06, 0.07);
}

export function playWhistleSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(1380, 0.1, 'sine', 0.055, 0);
  playTone(1560, 0.18, 'sine', 0.055, 0.08);
}

export function playSpyglassSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(520, 0.1, 'triangle', 0.06, 0);
  playTone(780, 0.14, 'triangle', 0.06, 0.08);
}

export function playWinSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 'triangle', 0.075, 0);
  playTone(659.25, 0.12, 'triangle', 0.075, 0.09);
  playTone(783.99, 0.14, 'triangle', 0.075, 0.18);
  playTone(1046.5, 0.28, 'triangle', 0.08, 0.27);
}

export function playSystemWinSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(392, 0.16, 'sine', 0.065, 0);
  playTone(311.13, 0.24, 'sine', 0.065, 0.13);
}

export function playGateOpenSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(170, 0.18, 'triangle', 0.055, 0);
  playTone(230, 0.22, 'triangle', 0.05, 0.1);
  playTone(760, 0.07, 'sine', 0.04, 0.24);
}

export function playCrowdBellSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(880, 0.18, 'sine', 0.06, 0);
  playTone(1174.66, 0.26, 'sine', 0.055, 0.12);
}

export function playVanishPuffSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(360, 0.11, 'triangle', 0.05, 0);
  playTone(240, 0.16, 'sine', 0.045, 0.06);
}

export function playScanPulseSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(540, 0.14, 'sine', 0.045, 0);
  playTone(720, 0.16, 'sine', 0.045, 0.14);
}

export function playDisguiseChimeSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.1, 'triangle', 0.055, 0);
  playTone(783.99, 0.14, 'triangle', 0.06, 0.09);
  playTone(1046.5, 0.22, 'sine', 0.055, 0.18);
}

export function playCoinSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(987.77, 0.07, 'sine', 0.05, 0);
  playTone(1318.51, 0.14, 'sine', 0.055, 0.055);
}

export function playUpgradeSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.09, 'triangle', 0.06, 0);
  playTone(554.37, 0.09, 'triangle', 0.06, 0.07);
  playTone(659.25, 0.1, 'triangle', 0.065, 0.14);
  playTone(880, 0.22, 'sine', 0.07, 0.21);
}

export function playChestOpenSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(392, 0.12, 'triangle', 0.065, 0);
  playTone(523.25, 0.12, 'triangle', 0.07, 0.1);
  playTone(659.25, 0.12, 'triangle', 0.07, 0.2);
  playTone(783.99, 0.14, 'triangle', 0.075, 0.3);
  playTone(1046.5, 0.34, 'sine', 0.085, 0.4);
}

export function playTensionPulseSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(110, 0.09, 'sine', 0.04, 0);
  playTone(92, 0.11, 'sine', 0.032, 0.13);
}

export function playHintSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(698.46, 0.1, 'sine', 0.05, 0);
  playTone(880, 0.14, 'sine', 0.05, 0.08);
}

export function playTurnBellSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.12, 'triangle', 0.06, 0);
  playTone(880, 0.18, 'triangle', 0.06, 0.11);
}

export function playRealityShiftSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(320, 0.14, 'sawtooth', 0.032, 0);
  playTone(510, 0.16, 'triangle', 0.045, 0.06);
  playTone(790, 0.22, 'sine', 0.04, 0.13);
}

export function playContagionPopSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(460, 0.07, 'square', 0.025, 0);
  playTone(620, 0.09, 'triangle', 0.035, 0.045);
}

export function playTimeWarpSound(enabled: boolean, dir: 'past' | 'present' | 'future'): void {
  if (!enabled) return;
  if (dir === 'past') {
    playTone(640, 0.09, 'sine', 0.045, 0);
    playTone(420, 0.12, 'sine', 0.045, 0.06);
    playTone(280, 0.16, 'triangle', 0.04, 0.11);
  } else if (dir === 'future') {
    playTone(310, 0.09, 'sine', 0.045, 0);
    playTone(520, 0.12, 'sine', 0.045, 0.06);
    playTone(880, 0.18, 'triangle', 0.04, 0.11);
  } else {
    playTone(523.25, 0.11, 'triangle', 0.045, 0);
  }
}

export function playZoomDiveSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(240, 0.11, 'triangle', 0.05, 0);
  playTone(480, 0.11, 'triangle', 0.05, 0.07);
  playTone(960, 0.14, 'sine', 0.05, 0.14);
  playTone(1320, 0.2, 'sine', 0.045, 0.2);
}

export function playGavelSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(185, 0.08, 'square', 0.05, 0);
  playTone(130, 0.12, 'triangle', 0.06, 0.02);
}

export function playFlashlightAlertSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(920, 0.08, 'sawtooth', 0.028, 0);
  playTone(680, 0.09, 'sawtooth', 0.026, 0.08);
}

