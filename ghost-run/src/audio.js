// Every sound is made live with the Web Audio API -- no sound files.
const Sfx = (() => {
  let ctx = null, master = null, muted = false;

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  const ok = () => ctx && !muted;

  function tone({ type = 'sine', f0, f1, dur, vol = 0.3, delay = 0, wobble = 0, wobbleRate = 0, attack = 0.008 }) {
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (wobble) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = wobbleRate;
      depth.gain.setValueAtTime(wobble, t);
      depth.gain.exponentialRampToValueAtTime(0.01, t + dur);
      lfo.connect(depth).connect(o.frequency);
      lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // filtered noise; the filter can sweep (that's the "whoosh")
  function noise({ dur, vol = 0.3, f0 = 800, f1 = 0, q = 1, delay = 0, attack = 0.01, type = 'bandpass' }) {
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
  }

  // ---- ambient pad: slow, soft chords so the dark levels don't feel silent ----
  const pad = { on: false, gain: null, next: 0, i: 0 };
  const CHORDS = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 329.6]];
  function padLoop() {
    while (pad.next < ctx.currentTime + 0.5) {
      const chord = CHORDS[pad.i++ % CHORDS.length];
      for (const f of chord) {
        for (const det of [-3, 3]) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle'; o.frequency.value = f / 2; o.detune.value = det;
          g.gain.setValueAtTime(0.0001, pad.next);
          g.gain.linearRampToValueAtTime(0.05, pad.next + 1.5);
          g.gain.linearRampToValueAtTime(0.0001, pad.next + 4.4);
          o.connect(g).connect(pad.gain);
          o.start(pad.next); o.stop(pad.next + 4.5);
        }
      }
      pad.next += 4;
    }
  }

  return {
    init,
    startAmbient() {
      if (!ctx || pad.on) return;
      pad.on = true;
      pad.gain = ctx.createGain();
      pad.gain.gain.value = muted ? 0 : 0.5;
      pad.gain.connect(master);
      pad.next = ctx.currentTime + 0.1;
      setInterval(padLoop, 200);
    },
    toggleMute() {
      muted = !muted;
      if (pad.gain) pad.gain.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: () => muted,

    jump() { if (!ok()) return; tone({ type: 'square', f0: 280, f1: 560, dur: 0.1, vol: 0.04 }); tone({ f0: 320, f1: 640, dur: 0.12, vol: 0.1 }); },
    land(power) { if (!ok()) return; tone({ f0: 140 + power * 60, f1: 60, dur: 0.08, vol: 0.05 + power * 0.12 }); },
    // bouncing on a ghost's head
    boing() {
      if (!ok()) return;
      tone({ f0: 110, f1: 620, dur: 0.4, vol: 0.35, wobble: 60, wobbleRate: 22 });
      tone({ type: 'triangle', f0: 220, f1: 1240, dur: 0.22, vol: 0.07 });
    },
    // a new ghost appears
    whoosh() {
      if (!ok()) return;
      noise({ dur: 0.55, vol: 0.28, f0: 300, f1: 2600, q: 1.2, attack: 0.18 });
      tone({ f0: 520, f1: 1040, dur: 0.5, vol: 0.05, attack: 0.2 });
      tone({ f0: 780, f1: 1560, dur: 0.5, vol: 0.03, attack: 0.2, delay: 0.05 });
    },
    rewind() { if (!ok()) return; noise({ dur: 0.3, vol: 0.15, f0: 2400, f1: 300, q: 2 }); },
    death() {
      if (!ok()) return;
      tone({ f0: 900, f1: 120, dur: 0.12, vol: 0.3 });
      noise({ dur: 0.3, vol: 0.35, f0: 1200, q: 0.8 });
      tone({ type: 'sawtooth', f0: 300, f1: 50, dur: 0.45, vol: 0.07, delay: 0.04 });
    },
    plate(down) { if (!ok()) return; tone({ type: 'square', f0: down ? 520 : 380, f1: down ? 380 : 260, dur: 0.06, vol: 0.06 }); },
    door(open) {
      if (!ok()) return;
      noise({ dur: 0.35, vol: 0.12, f0: open ? 200 : 600, f1: open ? 600 : 200, q: 3, type: 'lowpass' });
      tone({ type: 'triangle', f0: open ? 110 : 165, f1: open ? 165 : 110, dur: 0.3, vol: 0.12 });
    },
    win() {
      if (!ok()) return;
      [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.3, vol: 0.16, delay: i * 0.09 }));
      [784, 988, 1175].forEach(f => tone({ f0: f, dur: 0.9, vol: 0.06, delay: 0.4 }));
    },
    tick() { if (!ok()) return; tone({ type: 'triangle', f0: 900, f1: 1200, dur: 0.05, vol: 0.06 }); },
    click() { if (!ok()) return; tone({ type: 'square', f0: 600, f1: 900, dur: 0.06, vol: 0.06 }); },
  };
})();
