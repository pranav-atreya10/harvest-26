// Records every life you live in a level, and plays them back as ghosts.
// A "life" is a list of [time, x, y] samples plus how it ended.
class LifeRecorder {
  constructor() { this.lives = []; this.current = null; }

  start(color) {
    this.current = { color, pts: [], t: 0, lastSample: -1, end: null };
  }

  sample(dt, x, y) {
    const c = this.current;
    if (!c) return;
    c.t += dt;
    if (c.t - c.lastSample >= 1 / 30) {   // 30 samples a second is plenty
      c.pts.push([c.t, x, y]);
      c.lastSample = c.t;
    }
  }

  // how: 'pop' (died) or 'goal' (made it)
  finish(how, x, y) {
    const c = this.current;
    if (!c) return null;
    c.pts.push([c.t, x, y]);
    c.end = how;
    this.lives.push(c);
    this.current = null;
    return c;
  }

  get last() { return this.lives[this.lives.length - 1]; }
}

// A translucent ball that follows a recorded life.
class Ghost {
  constructor(scene, life, { alpha = 0.35, depth = 8 } = {}) {
    this.scene = scene;
    this.life = life;
    this.i = 0;
    this.done = false;
    this.baseScale = 1;
    this.img = scene.add.image(life.pts[0][1], life.pts[0][2], 'ghost')
      .setTint(life.color).setAlpha(alpha).setDepth(depth);
  }

  get duration() { return this.life.pts[this.life.pts.length - 1][0]; }

  // Move to where this life was at time t. Returns false once the life is over.
  update(t) {
    if (this.done) return false;
    const pts = this.life.pts;
    while (this.i < pts.length - 2 && pts[this.i + 1][0] <= t) this.i++;
    const a = pts[this.i], b = pts[Math.min(this.i + 1, pts.length - 1)];
    const k = b[0] > a[0] ? Phaser.Math.Clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 1;
    const x = a[1] + (b[1] - a[1]) * k, y = a[2] + (b[2] - a[2]) * k;
    // squash and stretch from the ghost's own speed
    const vy = (b[2] - a[2]) / Math.max(0.001, b[0] - a[0]);
    const st = Phaser.Math.Clamp(Math.abs(vy) / 1600, 0, 0.22);
    this.img.setPosition(x, y).setScale(this.baseScale * (1 - st * 0.6), this.baseScale * (1 + st));
    if (t >= this.duration) { this.done = true; return false; }
    return true;
  }

  destroy() { this.img.destroy(); }
}
