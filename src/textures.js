// All art is drawn from simple shapes at runtime -- no image files.
const COLORS = {
  ink: 0x22223b,
  ball: 0xff5e5b,
  groundBody: 0x5b4bdb,
  groundTop: 0x8ef5a1,
  groundEdge: 0x52d273,
  plat: 0xff9f1c,
  platTop: 0xffd166,
  platBottom: 0xe07a00,
  mover: 0x2ec4b6,
  moverTop: 0x9bf6ff,
  moverDark: 0x1b998b,
  pad: 0xffd60a,
  padTop: 0xfff3a3,
  padDark: 0xd99a00,
  spike: 0x2b2d42,
  spikeLight: 0x8d99ae,
  flag: 0xff006e,
};

const Textures = {
  // Small textures every scene uses.
  makeBase(scene) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });

    // invisible-ish hitbox for the player physics body
    g.fillStyle(0xffffff, 1).fillRect(0, 0, 28, 28);
    g.generateTexture('hitbox', 28, 28);
    g.clear();

    // round particle
    g.fillStyle(0xffffff, 1).fillCircle(6, 6, 6);
    g.generateTexture('dot', 12, 12);
    g.clear();

    // the ball with a face (used on title/end screens)
    Textures.drawBall(g, 20, 20, 18, COLORS.ball, true);
    g.generateTexture('ball', 40, 40);
    g.destroy();
  },

  drawBall(g, cx, cy, r, color, face) {
    g.fillStyle(COLORS.ink, 1).fillCircle(cx, cy, r + 2);
    g.fillStyle(color, 1).fillCircle(cx, cy, r);
    g.fillStyle(0xffffff, 0.65).fillCircle(cx - r * 0.38, cy - r * 0.4, r * 0.28);
    if (face) {
      g.fillStyle(0xffffff, 1).fillCircle(cx - r * 0.32, cy, r * 0.28).fillCircle(cx + r * 0.32, cy, r * 0.28);
      g.fillStyle(COLORS.ink, 1).fillCircle(cx - r * 0.27, cy + 1, r * 0.14).fillCircle(cx + r * 0.37, cy + 1, r * 0.14);
    }
  },

  // Returns a texture key for a block of the given type and size (made once, then cached).
  block(scene, type, w, h) {
    const key = `blk_${type}_${w}_${h}`;
    if (scene.textures.exists(key)) return key;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    if (type === 'ground') {
      g.fillStyle(COLORS.groundBody, 1).fillRect(0, 0, w, h);
      // little dotted pattern
      g.fillStyle(0xffffff, 0.08);
      for (let y = 22; y < h; y += 18) {
        for (let x = ((y / 18) % 2) * 12 + 6; x < w; x += 24) g.fillRect(x, y, 6, 6);
      }
      g.fillStyle(COLORS.groundEdge, 1).fillRect(0, 0, w, Math.min(14, h));
      g.fillStyle(COLORS.groundTop, 1).fillRect(0, 0, w, Math.min(10, h));
      g.lineStyle(3, COLORS.ink, 1).strokeRect(1.5, 1.5, w - 3, h - 3);
    } else if (type === 'plat') {
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(0, 0, w, h, 7);
      g.fillStyle(COLORS.platBottom, 1).fillRoundedRect(2, 2, w - 4, h - 4, 6);
      g.fillStyle(COLORS.plat, 1).fillRoundedRect(2, 2, w - 4, h - 8, 6);
      g.fillStyle(COLORS.platTop, 1).fillRoundedRect(5, 4, w - 10, 4, 2);
    } else if (type === 'mover') {
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(0, 0, w, h, 7);
      g.fillStyle(COLORS.moverDark, 1).fillRoundedRect(2, 2, w - 4, h - 4, 6);
      g.fillStyle(COLORS.mover, 1).fillRoundedRect(2, 2, w - 4, h - 8, 6);
      g.fillStyle(COLORS.moverTop, 1).fillRoundedRect(5, 4, w - 10, 4, 2);
      g.fillStyle(COLORS.moverDark, 1);
      for (let x = 14; x < w - 8; x += 20) g.fillCircle(x, 12, 2.5);
    } else if (type === 'pad') {
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(0, 0, w, h, 5);
      g.fillStyle(COLORS.pad, 1).fillRoundedRect(2, 2, w - 4, h - 4, 4);
      g.fillStyle(COLORS.padTop, 1).fillRect(4, 3, w - 8, 3);
      g.lineStyle(2, COLORS.padDark, 1);
      for (let x = 8; x < w - 6; x += 10) g.lineBetween(x, h - 3, x + 5, 7);
    }
    g.generateTexture(key, w, h);
    g.destroy();
    return key;
  },

  // Row of triangle spikes. dir 'up' sits on top of y, 'down' hangs below y.
  drawSpikes(g, x, y, w, dir) {
    const tooth = 20, hgt = 18;
    const n = Math.max(1, Math.round(w / tooth));
    const tw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = x + i * tw, x1 = x0 + tw, xm = x0 + tw / 2;
      const tip = dir === 'up' ? y - hgt : y + hgt;
      g.fillStyle(COLORS.ink, 1).fillTriangle(x0 - 1, y, x1 + 1, y, xm, tip + (dir === 'up' ? -2 : 2));
      g.fillStyle(COLORS.spike, 1).fillTriangle(x0 + 1, y, x1 - 1, y, xm, tip);
      g.fillStyle(COLORS.spikeLight, 1).fillTriangle(x0 + 3, y, xm, y, xm, tip + (dir === 'up' ? 5 : -5));
    }
  },

  // Sky gradient + parallax clouds and hills.
  drawBackground(scene, worldWidth, sky) {
    const top = sky ? sky[0] : 0x6ee7ff, bottom = sky ? sky[1] : 0xfff3b0;
    const bg = scene.add.graphics().setScrollFactor(0).setDepth(-100);
    bg.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, 960, 540);
    bg.fillStyle(0xffffff, 0.35).fillCircle(820, 90, 56);
    bg.fillStyle(0xfff7d6, 1).fillCircle(820, 90, 40);

    const clouds = scene.add.graphics().setScrollFactor(0.15).setDepth(-90);
    clouds.fillStyle(0xffffff, 0.85);
    const span = worldWidth * 0.15 + 960;
    for (let x = 60, i = 0; x < span; x += 260, i++) {
      const y = 70 + ((i * 53) % 110);
      clouds.fillCircle(x, y, 26).fillCircle(x + 28, y - 12, 30).fillCircle(x + 58, y, 24).fillRect(x, y, 58, 24);
    }

    const far = scene.add.graphics().setScrollFactor(0.25).setDepth(-80);
    far.fillStyle(0xffffff, 0.35);
    for (let x = 0, i = 0; x < worldWidth * 0.25 + 1100; x += 210, i++) far.fillCircle(x, 520, 120 + ((i * 37) % 60));

    const near = scene.add.graphics().setScrollFactor(0.45).setDepth(-70);
    near.fillStyle(0x7bd389, 0.55);
    for (let x = 0, i = 0; x < worldWidth * 0.45 + 1100; x += 170, i++) near.fillCircle(x, 580, 110 + ((i * 29) % 50));
  },
};
