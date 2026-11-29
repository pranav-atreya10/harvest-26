// All art is drawn from shapes at runtime: no image files.
const FONT = 'Fredoka, "Arial Rounded MT Bold", Arial, sans-serif';
const PAL = {
  bg: 0x0b0a1a, bg2: 0x16123a,
  wall: 0x1c1747, wallTop: 0x2a2266, edge: 0x6c5cff,
  spike: 0xff3d6e, spikeDark: 0x9e1840,
  player: 0xfff4d6, ink: 0x0b0a1a,
  goal: 0x7dffb2,
  // plate + door colors by letter
  link: { A: 0xffd23f, B: 0xff8c42, C: 0xc77dff, D: 0x4fa3ff, E: 0xff5c8a },
};

const Art = {
  makeBase(scene) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    const make = (key, w, h, draw) => { g.clear(); draw(g); g.generateTexture(key, w, h); };
    make('dot', 8, 8, g => g.fillStyle(0xffffff, 1).fillCircle(4, 4, 4));
    make('glow', 64, 64, g => { for (let r = 32; r > 0; r -= 2) g.fillStyle(0xffffff, 0.035).fillCircle(32, 32, r); });
    // the runner body (white so ghosts can be tinted)
    make('body', 26, 32, g => {
      g.fillStyle(0xffffff, 1).fillRoundedRect(2, 2, 22, 28, 8);
      g.fillStyle(0xffffff, 0.6).fillRoundedRect(5, 5, 8, 4, 2);
    });
    make('eyes', 26, 32, g => {
      g.fillStyle(PAL.ink, 1).fillRoundedRect(8, 11, 3.5, 7, 1.7).fillRoundedRect(15, 11, 3.5, 7, 1.7);
    });
    make('ring', 64, 64, g => g.lineStyle(3, 0xffffff, 1).strokeCircle(32, 32, 28));
    g.destroy();
  },

  // Draws all the static parts of a level into one graphics object.
  drawLevel(scene, world) {
    const T = TILE;
    // background: vertical gradient + faint grid + floating dust
    const bg = scene.add.graphics().setDepth(-100);
    bg.fillGradientStyle(PAL.bg2, PAL.bg2, PAL.bg, PAL.bg, 1).fillRect(0, 0, world.width, world.height);
    bg.lineStyle(1, 0xffffff, 0.035);
    for (let x = 0; x <= world.width; x += T) bg.lineBetween(x, 0, x, world.height);
    for (let y = 0; y <= world.height; y += T) bg.lineBetween(0, y, world.width, y);

    const walls = scene.add.graphics().setDepth(0);
    const glow = scene.add.graphics().setDepth(-1).setBlendMode(Phaser.BlendModes.ADD);
    const solid = (tx, ty) => world.char(tx, ty) === '#';
    for (let ty = 0; ty < world.rows; ty++) {
      for (let tx = 0; tx < world.cols; tx++) {
        const c = world.char(tx, ty), x = tx * T, y = ty * T;
        if (c === '#') {
          walls.fillStyle(PAL.wall, 1).fillRect(x, y, T, T);
          if (!solid(tx, ty - 1)) walls.fillStyle(PAL.wallTop, 1).fillRect(x, y, T, 6);
          // neon edges where the wall meets open space
          const edges = [
            [!solid(tx, ty - 1), x, y, x + T, y], [!solid(tx, ty + 1), x, y + T, x + T, y + T],
            [!solid(tx - 1, ty), x, y, x, y + T], [!solid(tx + 1, ty), x + T, y, x + T, y + T],
          ];
          for (const [open, x1, y1, x2, y2] of edges) {
            if (!open) continue;
            glow.lineStyle(8, PAL.edge, 0.18).lineBetween(x1, y1, x2, y2);
            walls.lineStyle(2, PAL.edge, 1).lineBetween(x1, y1, x2, y2);
          }
        } else if (c === '-') {
          walls.fillStyle(PAL.wallTop, 1).fillRect(x, y, T, 8);
          walls.lineStyle(2, PAL.edge, 1).lineBetween(x, y, x + T, y);
          glow.lineStyle(8, PAL.edge, 0.15).lineBetween(x, y, x + T, y);
        }
      }
    }

    // spikes
    const sp = scene.add.graphics().setDepth(2);
    for (const s of world.spikes) {
      const up = s.dir === 'up';
      const base = up ? s.y + s.h : s.y, tip = up ? s.y - 2 : s.y + s.h + 2;
      for (let i = 0; i < 2; i++) {
        const x0 = s.x - 4 + i * 16, x1 = x0 + 16, xm = x0 + 8;
        sp.fillStyle(PAL.spikeDark, 1).fillTriangle(x0, base, x1, base, xm, tip);
        sp.fillStyle(PAL.spike, 1).fillTriangle(x0 + 2, base, xm, base, xm, tip + (up ? 3 : -3));
      }
      glow.fillStyle(PAL.spike, 0.12).fillRect(s.x - 4, up ? s.y - 6 : s.y, s.w + 8, s.h + 6);
    }

    // goal flag
    if (world.goal) {
      const gx = world.goal.x + world.goal.w / 2, gy = world.goal.y + world.goal.h;
      scene.add.image(gx, gy - 30, 'glow').setScale(2.4).setTint(PAL.goal).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
      const pole = scene.add.graphics().setDepth(3);
      pole.fillStyle(0xffffff, 1).fillRect(gx - 2, gy - 58, 4, 58);
      const flag = scene.add.graphics().setDepth(3).setPosition(gx + 2, gy - 58);
      flag.fillStyle(PAL.goal, 1).fillTriangle(0, 0, 30, 10, 0, 20);
      scene.tweens.add({ targets: flag, scaleX: 0.75, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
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
      wires.fillStyle(PAL.link[p.id], 0.35);
      for (let s = 0; s < len; s += 10) wires.fillCircle(x1 + (x2 - x1) * s / len, y1 + (y2 - y1) * s / len, 1.6);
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
      g.fillStyle(0x3a3470, 1).fillRect(p.x - 2, p.y + 4, p.w + 4, 2);
      g.fillStyle(col, p.pressed ? 1 : 0.75).fillRoundedRect(p.x, p.y + 6 - h, p.w, h, 2);
      if (p.pressed) gl.fillStyle(col, 0.25).fillRect(p.x - 6, p.y - 10, p.w + 12, 16);
    });
    for (const id in this.world.doors) {
      const d = this.world.doors[id];
      this.doorOpen[id] += ((d.open ? 1 : 0) - this.doorOpen[id]) * Math.min(1, dt * 14);
      const o = this.doorOpen[id], col = PAL.link[id];
      const top = Math.min(...d.tiles.map(t => t.y)), bottom = Math.max(...d.tiles.map(t => t.y)) + TILE;
      const x = d.tiles[0].x;
      const h = (bottom - top) * (1 - o);   // door slides up into the ceiling
      if (h > 1) {
        g.fillStyle(col, 0.22).fillRect(x + 4, top, TILE - 8, h);
        g.lineStyle(2, col, 1).strokeRect(x + 4, top, TILE - 8, h);
        for (let y = top + 10; y < top + h - 4; y += 14) g.lineBetween(x + 9, y, x + TILE - 9, y);
        gl.fillStyle(col, 0.12).fillRect(x, top, TILE, h);
      }
      g.lineStyle(2, col, 0.5).lineBetween(x + 2, top, x + TILE - 2, top);
    }
  }
}

// The visible character: body + eyes + glow, with squash and stretch.
class RunnerView {
  constructor(scene, color, isGhost) {
    this.scene = scene;
    this.isGhost = isGhost;
    this.glow = scene.add.image(0, 0, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(isGhost ? 0.9 : 0.5).setScale(isGhost ? 1.3 : 1.1).setDepth(isGhost ? 4 : 6);
    this.body = scene.add.image(0, 0, 'body').setOrigin(0.5, 1).setTint(color).setDepth(isGhost ? 5 : 7)
      .setAlpha(isGhost ? 0.55 : 1);
    this.eyes = scene.add.image(0, 0, 'eyes').setOrigin(0.5, 1).setDepth(isGhost ? 5 : 7).setAlpha(isGhost ? 0.6 : 1);
    if (isGhost) this.body.setBlendMode(Phaser.BlendModes.ADD);
    this.squash = 0;
    this.facing = 1;
    if (isGhost) {
      this.label = scene.add.text(0, 0, '', {
        fontFamily: FONT, fontSize: '11px', color: '#' + color.toString(16).padStart(6, '0'), fontStyle: '700',
      }).setOrigin(0.5, 1).setDepth(5).setAlpha(0.9);
    }
  }

  // Ghost number above its head; dims a little once its recording has run out.
  setLabel(n, finished) {
    if (!this.label) return;
    this.label.setText(finished ? `${n} ·` : `${n}`);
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
