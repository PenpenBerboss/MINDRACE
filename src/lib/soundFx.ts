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
