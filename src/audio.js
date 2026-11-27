// All sound effects are generated live with the Web Audio API -- no sound files.
const Sfx = (() => {
  let ctx = null;
  let master = null;
  let muted = false;

  // Browsers only allow audio after a key press / click, so call this from an input handler.
  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  const ok = () => ctx && !muted;

  // One oscillator "note" with a pitch sweep, optional wobble (that's the boing!) and a fade-out.
  function tone({ type = 'sine', f0, f1, dur, vol = 0.3, delay = 0, wobble = 0, wobbleRate = 0 }) {
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (wobble) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = wobbleRate;
      depth.gain.setValueAtTime(wobble, t);
      depth.gain.exponentialRampToValueAtTime(0.01, t + dur);
      lfo.connect(depth).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // A burst of filtered noise (for pops and whooshes).
  function noise({ dur, vol = 0.3, freq = 1000, q = 1, delay = 0 }) {
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
  }

  const notes = (freqs, { type = 'triangle', step = 0.07, dur = 0.16, vol = 0.18 } = {}) =>
    freqs.forEach((f, i) => tone({ type, f0: f, dur, vol, delay: i * step }));

  return {
    init,
    toggleMute() { muted = !muted; return muted; },
    isMuted: () => muted,

    // power 0..1: how hard you landed
    boing(power = 0.5) {
      if (!ok()) return;
      const p = 0.75 + power * 0.5 + Math.random() * 0.1;
      tone({ f0: 95 * p, f1: 330 * p, dur: 0.22 + power * 0.12, vol: 0.12 + power * 0.25, wobble: 35 * p, wobbleRate: 26 });
      tone({ type: 'triangle', f0: 190 * p, f1: 660 * p, dur: 0.12, vol: 0.05 + power * 0.06 });
    },
    jump() {
      if (!ok()) return;
      tone({ type: 'square', f0: 260, f1: 620, dur: 0.11, vol: 0.05 });
      tone({ f0: 300, f1: 720, dur: 0.14, vol: 0.12 });
    },
    pad() {
      if (!ok()) return;
      tone({ f0: 80, f1: 760, dur: 0.45, vol: 0.4, wobble: 70, wobbleRate: 18 });
      tone({ type: 'triangle', f0: 160, f1: 1200, dur: 0.3, vol: 0.08 });
    },
    death() {
      if (!ok()) return;
      tone({ f0: 1100, f1: 180, dur: 0.09, vol: 0.35 });              // pop!
      noise({ dur: 0.25, vol: 0.4, freq: 1400, q: 0.7 });
      tone({ type: 'sawtooth', f0: 420, f1: 55, dur: 0.45, vol: 0.09, delay: 0.05 });
    },
    respawn() {
      if (!ok()) return;
      notes([392, 523, 659, 784], { step: 0.05, dur: 0.14, vol: 0.14 });
      tone({ f0: 120, f1: 420, dur: 0.3, vol: 0.18, wobble: 40, wobbleRate: 24, delay: 0.2 });
    },
    upgrade() {
      if (!ok()) return;
      notes([784, 988, 1175, 1568], { type: 'sine', step: 0.06, dur: 0.22, vol: 0.12 });
    },
    win() {
      if (!ok()) return;
      notes([523, 659, 784, 1047], { step: 0.1, dur: 0.25, vol: 0.18 });
      [523, 659, 784].forEach(f => tone({ type: 'triangle', f0: f * 2, dur: 0.8, vol: 0.08, delay: 0.45 }));
    },
    click() {
      if (!ok()) return;
      tone({ type: 'square', f0: 600, f1: 900, dur: 0.06, vol: 0.06 });
    },
  };
})();
