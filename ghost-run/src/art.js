// All art is drawn from shapes at runtime: no image files.
// Quiet, warm world (Anthropic palette); the only things that glow are the ghosts.
const FONT = TYPE.sans;
const PAL = {
  bg: C.canvas, bg2: C.canvas,
  wall: 0x23221e, wallTop: 0x2e2c28, edge: 0x5a574f,
  spike: 0xd97757, spikeDark: 0x9c4f37,
  player: 0xfaf9f5, ink: 0x141413,
  goal: 0x9fbf7f,
  // plate + door colors by letter
  link: { A: 0xe3b65c, B: 0x6a9bcc, C: 0xb9a6e0, D: 0x8fa872, E: 0xd98b9e },
};

const Art = {
  makeBase(scene) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    const make = (key, w, h, draw) => { g.clear(); draw(g); g.generateTexture(key, w, h); };
    make('dot', 8, 8, g => g.fillStyle(0xffffff, 1).fillCircle(4, 4, 4));
    make('glow', 64, 64, g => { for (let r = 32; r > 0; r -= 2) g.fillStyle(0xffffff, 0.03).fillCircle(32, 32, r); });
    // the runner body (white so ghosts can be tinted)
    make('body', 26, 32, g => {
      g.fillStyle(0xffffff, 1).fillRoundedRect(2, 2, 22, 28, 7);
      g.fillStyle(0x000000, 0.08).fillRoundedRect(2, 20, 22, 10, { tl: 0, tr: 0, bl: 7, br: 7 });
    });
    make('eyes', 26, 32, g => {
      g.fillStyle(PAL.ink, 1).fillRoundedRect(8, 11, 3, 7, 1.5).fillRoundedRect(15, 11, 3, 7, 1.5);
    });
    make('ring', 64, 64, g => g.lineStyle(2, 0xffffff, 1).strokeCircle(32, 32, 29));
    g.destroy();
  },

  // Draws all the static parts of a level.
  drawLevel(scene, world) {
    const T = TILE;
    UI.backdrop(scene, world.width, world.height);

    const walls = scene.add.graphics().setDepth(0);
    const solid = (tx, ty) => world.char(tx, ty) === '#';
    for (let ty = 0; ty < world.rows; ty++) {
      for (let tx = 0; tx < world.cols; tx++) {
        const c = world.char(tx, ty), x = tx * T, y = ty * T;
        if (c === '#') {
          walls.fillStyle(PAL.wall, 1).fillRect(x, y, T, T);
          if (!solid(tx, ty - 1)) walls.fillStyle(PAL.wallTop, 1).fillRect(x, y, T, 4);
          // hairline edge where the wall meets open space
          walls.lineStyle(1, PAL.edge, 1);
          if (!solid(tx, ty - 1)) walls.lineBetween(x, y + 0.5, x + T, y + 0.5);
          if (!solid(tx, ty + 1)) walls.lineBetween(x, y + T - 0.5, x + T, y + T - 0.5);
          if (!solid(tx - 1, ty)) walls.lineBetween(x + 0.5, y, x + 0.5, y + T);
          if (!solid(tx + 1, ty)) walls.lineBetween(x + T - 0.5, y, x + T - 0.5, y + T);
        } else if (c === '-') {
          walls.fillStyle(PAL.wallTop, 1).fillRect(x, y, T, 6);
          walls.lineStyle(1, PAL.edge, 1).lineBetween(x, y + 0.5, x + T, y + 0.5);
        }
      }
    }

    // spikes: flat warm orange
    const sp = scene.add.graphics().setDepth(2);
    for (const s of world.spikes) {
      const up = s.dir === 'up';
      const base = up ? s.y + s.h : s.y, tip = up ? s.y - 1 : s.y + s.h + 1;
      for (let i = 0; i < 2; i++) {
        const x0 = s.x - 4 + i * 16, x1 = x0 + 16, xm = x0 + 8;
        sp.fillStyle(PAL.spikeDark, 1).fillTriangle(x0, base, x1, base, xm, tip);
        sp.fillStyle(PAL.spike, 1).fillTriangle(x0 + 1.5, base, xm, base, xm, tip + (up ? 2 : -2));
      }
    }

    // goal flag
    if (world.goal) {
      const gx = world.goal.x + world.goal.w / 2, gy = world.goal.y + world.goal.h;
      scene.add.image(gx, gy - 30, 'glow').setScale(2).setTint(PAL.goal).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
      const pole = scene.add.graphics().setDepth(3);
      pole.fillStyle(C.textHex, 1).fillRect(gx - 1, gy - 58, 2, 58);
      pole.fillStyle(C.textHex, 1).fillCircle(gx, gy - 59, 2.5);
      const flag = scene.add.graphics().setDepth(3).setPosition(gx + 1, gy - 56);
      flag.fillStyle(PAL.goal, 1).fillTriangle(0, 0, 28, 9, 0, 18);
      scene.tweens.add({ targets: flag, scaleX: 0.8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  },
};

// Plates and doors change during play, so they get their own views.
class MechanismView {
  constructor(scene, world) {
    this.world = world;
    // dotted "wire" from each plate to its door so you can see what opens what
    const wires = scene.add.graphics().setDepth(-2);
    for (const p of world.plates) {
      const d = world.doors[p.id];
      if (!d) continue;
      const t = d.tiles[d.tiles.length - 1];
      const x1 = p.x + p.w / 2, y1 = p.y + 3, x2 = t.x + TILE / 2, y2 = t.y + TILE - 4;
      const len = Math.hypot(x2 - x1, y2 - y1);
      wires.fillStyle(PAL.link[p.id], 0.3);
      for (let s = 0; s < len; s += 8) wires.fillRect(x1 + (x2 - x1) * s / len - 0.5, y1 + (y2 - y1) * s / len - 0.5, 2, 2);
    }
    this.gfx = scene.add.graphics().setDepth(3);
    this.glow = scene.add.graphics().setDepth(2).setBlendMode(Phaser.BlendModes.ADD);
    this.doorOpen = {};
    for (const id in world.doors) this.doorOpen[id] = 0;
    this.plateDown = world.plates.map(() => 0);
  }

  // Doors slide open/closed smoothly; plates sink when pressed.
  update(dt) {
    const g = this.gfx.clear(), gl = this.glow.clear();
    this.world.plates.forEach((p, i) => {
      this.plateDown[i] += ((p.pressed ? 1 : 0) - this.plateDown[i]) * Math.min(1, dt * 18);
      const col = PAL.link[p.id], h = 7 - this.plateDown[i] * 4;
      g.fillStyle(PAL.edge, 1).fillRect(p.x - 2, p.y + 5, p.w + 4, 1);
      g.fillStyle(col, p.pressed ? 1 : 0.7).fillRoundedRect(p.x, p.y + 6 - h, p.w, h, 2);
      if (p.pressed) gl.fillStyle(col, 0.12).fillRect(p.x - 4, p.y - 6, p.w + 8, 12);
    });
    for (const id in this.world.doors) {
      const d = this.world.doors[id];
      this.doorOpen[id] += ((d.open ? 1 : 0) - this.doorOpen[id]) * Math.min(1, dt * 14);
      const o = this.doorOpen[id], col = PAL.link[id];
      const top = Math.min(...d.tiles.map(t => t.y)), bottom = Math.max(...d.tiles.map(t => t.y)) + TILE;
      const x = d.tiles[0].x;
      const h = (bottom - top) * (1 - o);   // door slides up into the ceiling
      if (h > 1) {
        g.fillStyle(col, 0.14).fillRect(x + 6, top, TILE - 12, h);
        g.lineStyle(1, col, 1).strokeRect(x + 6.5, top + 0.5, TILE - 13, h - 1);
        g.lineStyle(1, col, 0.5);
        for (let y = top + 12; y < top + h - 6; y += 12) g.lineBetween(x + 11, y, x + TILE - 11, y);
      }
      g.lineStyle(1, col, 0.6).lineBetween(x + 2, top + 0.5, x + TILE - 2, top + 0.5);
    }
  }
}

// The visible character: body + eyes + glow, with squash and stretch.
class RunnerView {
  constructor(scene, color, isGhost) {
    this.scene = scene;
    this.isGhost = isGhost;
    this.glow = scene.add.image(0, 0, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(isGhost ? 0.75 : 0.18).setScale(isGhost ? 1.25 : 1).setDepth(isGhost ? 4 : 6);
    this.body = scene.add.image(0, 0, 'body').setOrigin(0.5, 1).setTint(color).setDepth(isGhost ? 5 : 7)
      .setAlpha(isGhost ? 0.55 : 1);
    this.eyes = scene.add.image(0, 0, 'eyes').setOrigin(0.5, 1).setDepth(isGhost ? 5 : 7).setAlpha(isGhost ? 0.6 : 1);
    if (isGhost) this.body.setBlendMode(Phaser.BlendModes.ADD);
    this.squash = 0;
    this.facing = 1;
    if (isGhost) {
      this.label = UI.text(scene, 0, 0, '', { font: 'mono', size: 10, color: '#' + color.toString(16).padStart(6, '0'), origin: [0.5, 1] })
        .setDepth(5).setAlpha(0.85);
    }
  }

  // Ghost number above its head; dims a little once its recording has run out.
  setLabel(n, finished) {
    if (!this.label) return;
    this.label.setText(`${n}`);
    this.body.setAlpha(finished ? 0.42 : 0.6);
  }

  squashBy(amount, duration = 380) {
    if (this.sqTween) this.sqTween.stop();
    this.squash = amount;
    this.sqTween = this.scene.tweens.add({ targets: this, squash: 0, duration, ease: 'Elastic.Out', easeParams: [1.1, 0.4] });
  }

  // alpha: how far between the previous and current step (smooth motion on any monitor)
  sync(r, alpha) {
    const x = r.prevX + (r.x - r.prevX) * alpha + PHYS.W / 2;
    const y = r.prevY + (r.y - r.prevY) * alpha + PHYS.H + 2;
    if (r.vx > 5) this.facing = 1; else if (r.vx < -5) this.facing = -1;
    const st = clamp(Math.abs(r.vy) / 1800, 0, 0.2);
    const sy = (1 + st) * (1 - this.squash), sx = (1 - st * 0.6) * (1 + this.squash);
    this.body.setPosition(x, y).setScale(sx, sy);
    this.eyes.setPosition(x + this.facing * 2.5, y - (1 - sy) * 0).setScale(sx, sy);
    this.glow.setPosition(x, y - 15);
    if (this.label) this.label.setPosition(x, y - 34 * sy - 2);
    this.setVisible(!r.gone);
  }

  parts() { return [this.body, this.eyes, this.glow, this.label].filter(Boolean); }
  setVisible(v) { this.parts().forEach(o => o.setVisible(v)); }
  destroy() { this.parts().forEach(o => o.destroy()); }
}
