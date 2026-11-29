// Recording and replaying runs.
// We record the buttons held on every fixed step. A ghost is just a Runner fed those
// same buttons again, step by step, so it does exactly what you did.
// Warm, distinct tints (Anthropic accents, brightened so they read on the dark canvas).
const GHOST_COLORS = [0x7fb0e0, 0xe8916f, 0xa9c98a, 0xc3b0ec, 0xe9c46a];
const MAX_GHOSTS = 5;

class InputRecorder {
  constructor() { this.inputs = []; }
  record(bits) { this.inputs.push(bits); }
  clear() { this.inputs = []; }
  take() { const out = this.inputs; this.inputs = []; return out; }
}

class Ghost {
  constructor(inputs, color, id) {
    this.inputs = inputs;   // one bitmask per step
    this.color = color;
    this.id = id;
    this.runner = new Runner(0, 0);
  }

  // After the recording runs out, the ghost just stands still (it can keep holding a plate).
  inputAt(t) { return t < this.inputs.length ? this.inputs[t] : 0; }
  get finished() { return false; }
}
