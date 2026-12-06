// Tiny sounds, straight from the Web Audio oscillator: a blip for a
// good step, a low buzz for a wrong one, and a little arpeggio for a
// cleared round. No audio files, no network. The judge never hears
// them; the player does.

export function createSound() {
  let context = null;
  let muted = false;

  function audio() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(frequency, start, length, type, volume) {
    if (muted) return;
    const ctx = audio();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + length);
    } catch {
      // Sound is garnish: a failure here never breaks the game.
    }
  }

  return {
    step() {
      tone(660, 0, 0.12, 'sine', 0.12);
      tone(880, 0.06, 0.14, 'sine', 0.1);
    },
    wrong() {
      tone(160, 0, 0.2, 'square', 0.07);
    },
    clear() {
      tone(523, 0, 0.14, 'triangle', 0.12);
      tone(659, 0.1, 0.14, 'triangle', 0.12);
      tone(784, 0.2, 0.22, 'triangle', 0.12);
    },
    over() {
      tone(392, 0, 0.18, 'triangle', 0.1);
      tone(330, 0.14, 0.18, 'triangle', 0.1);
      tone(262, 0.28, 0.3, 'triangle', 0.1);
    },
    /** Stepping back down: one soft low blip, not the climb's chime. */
    back() {
      tone(330, 0, 0.1, 'sine', 0.08);
    },
    click() {
      tone(440, 0, 0.06, 'sine', 0.06);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
