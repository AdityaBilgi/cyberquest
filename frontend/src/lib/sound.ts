import { loadArcadePreferences } from './preferences';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const prefs = loadArcadePreferences();
    if (!prefs.soundEnabled) return null;
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delaySec = 0,
  endFreq?: number,
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + durationSec);
    }
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore audio synthesis restrictions before user gesture
  }
}

export const arcadeSound = {
  click: () => {
    playTone(620, 0.06, 'triangle', 0.06, 0, 880);
  },
  portal: () => {
    playTone(340, 0.14, 'sine', 0.08, 0, 780);
    playTone(580, 0.14, 'triangle', 0.06, 0.06, 1020);
  },
  correct: () => {
    playTone(523.25, 0.09, 'triangle', 0.08, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.07);
  },
  alert: () => {
    playTone(260, 0.12, 'sawtooth', 0.05, 0, 210);
    playTone(210, 0.14, 'sawtooth', 0.045, 0.1, 175);
  },
  xp: () => {
    playTone(784, 0.08, 'sine', 0.07, 0);
    playTone(1046.5, 0.12, 'sine', 0.07, 0.06);
  },
  unlock: () => {
    playTone(523.25, 0.1, 'triangle', 0.08, 0);
    playTone(659.25, 0.1, 'triangle', 0.08, 0.08);
    playTone(783.99, 0.1, 'triangle', 0.08, 0.16);
    playTone(1046.5, 0.22, 'triangle', 0.09, 0.24);
  },
  victory: () => {
    playTone(523.25, 0.1, 'triangle', 0.08, 0);
    playTone(659.25, 0.1, 'triangle', 0.08, 0.09);
    playTone(783.99, 0.1, 'triangle', 0.08, 0.18);
    playTone(1046.5, 0.28, 'sine', 0.1, 0.27);
  },
};
