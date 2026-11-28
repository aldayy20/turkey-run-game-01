// Sound, all synthesised in the browser with WebAudio — no audio
// files, no network. The context is built on the first user gesture
// (browsers block sound before one), and everything is guarded so a
// silent browser never breaks the game.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.25;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, slideTo, when) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + (when || 0));
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + (when || 0) + dur);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + (when || 0));
      gain.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + (when || 0) + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (when || 0) + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(ctx.currentTime + (when || 0));
      osc.stop(ctx.currentTime + (when || 0) + dur + 0.05);
    } catch {
      // A sound that cannot play is a sound skipped, never a crash.
    }
  }

  function noise(dur, low) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const length = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = low || 900;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
    } catch {
      // See tone().
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    gobble() {
      tone(620, 0.09, 'square', 420);
      tone(520, 0.09, 'square', 340, 0.1);
      tone(700, 0.07, 'square', 500, 0.2);
    },
    jump() {
      tone(280, 0.16, 'sine', 620);
    },
    dash() {
      noise(0.18, 1600);
    },
    pickup(golden) {
      tone(golden ? 880 : 660, 0.1, 'sine');
      tone(golden ? 1320 : 990, 0.14, 'sine', null, 0.07);
    },
    hit() {
      noise(0.25, 500);
      tone(140, 0.3, 'sawtooth', 60);
    },
    alarm() {
      tone(880, 0.12, 'sawtooth', 880);
      tone(880, 0.12, 'sawtooth', 880, 0.14);
    },
    escape() {
      const notes = [523, 659, 784, 1047];
      for (let i = 0; i < notes.length; i += 1) tone(notes[i], 0.22, 'triangle', null, i * 0.13);
    },
    caught() {
      const notes = [392, 330, 262, 196];
      for (let i = 0; i < notes.length; i += 1) tone(notes[i], 0.25, 'triangle', null, i * 0.16);
    },
  };
}
