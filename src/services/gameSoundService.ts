const SOUND_KEY = 'fp_game_sound_enabled_v1';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isGameSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setGameSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function playTone(freq: number, durationSec: number, type: OscillatorType = 'triangle', gainPeak = 0.14, delay = 0) {
  if (!isGameSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // ignore audio errors
  }
}

export function playMoveSound() {
  playTone(520, 0.075, 'triangle', 0.12);
}

export function playDiceRollSound() {
  playTone(280, 0.05, 'square', 0.07, 0);
  playTone(360, 0.05, 'square', 0.07, 0.05);
  playTone(460, 0.06, 'triangle', 0.1, 0.1);
}

export function playWinSound() {
  playTone(523.25, 0.11, 'triangle', 0.14, 0);
  playTone(659.25, 0.11, 'triangle', 0.14, 0.1);
  playTone(783.99, 0.22, 'triangle', 0.16, 0.2);
}
