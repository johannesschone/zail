// Web Audio API Horn Synthesizer for Sailing Race Committee Start Sequence

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Plays a realistic marine foghorn / airhorn blast
 * @param duration Duration in seconds
 * @param frequency Base frequency in Hz (standard brass horn ~280Hz)
 */
export function playHornSound(duration = 1.0, frequency = 290) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Natural harmonics for rich air horn sound
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(frequency, ctx.currentTime);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(frequency * 1.5, ctx.currentTime); // 5th harmonic

    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(frequency * 0.5, ctx.currentTime); // sub-bass

    // Envelope
    gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + 0.08);
    gainNode.gain.setValueAtTime(0.35, ctx.currentTime + duration - 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    // Connect
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    osc3.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc3.start();

    osc1.stop(ctx.currentTime + duration);
    osc2.stop(ctx.currentTime + duration);
    osc3.stop(ctx.currentTime + duration);
  } catch (err) {
    console.warn('Web Audio error:', err);
  }
}

/**
 * Plays 2 short blasts (e.g. for Individual Recall / Attention)
 */
export function playDoubleBeep() {
  playHornSound(0.3, 330);
  setTimeout(() => {
    playHornSound(0.3, 330);
  }, 450);
}

/**
 * Plays 3 short blasts (e.g. for General Recall / Abandonment)
 */
export function playTripleBeep() {
  playHornSound(0.3, 330);
  setTimeout(() => {
    playHornSound(0.3, 330);
  }, 450);
  setTimeout(() => {
    playHornSound(0.3, 330);
  }, 900);
}
