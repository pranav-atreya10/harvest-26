// All art is drawn from simple shapes at runtime -- no image files.
const FONT = 'Fredoka, "Arial Rounded MT Bold", Arial, sans-serif';

const COLORS = {
  ink: 0x2b2250,
  ball: 0xff5e5b,
  plat: 0xffb347, platTop: 0xffe08a, platBottom: 0xe8892a, platBolt: 0xb8621b,
  crumble: 0xc9a27a, crumbleTop: 0xeed6b4, crumbleBottom: 0x9c7552,
  mover: 0x2ec4b6, moverTop: 0x9bf6ff, moverDark: 0x1b998b,
  pad: 0xffd60a, padTop: 0xfff3a3, padDark: 0xd99a00,
  spike: 0xff4d6d, spikeDark: 0xc9184a, spikeLight: 0xffb3c1,
  star: 0xffd60a, starDark: 0xf4a20b,
  flag: 0xff006e,
};

// One color theme per level so every world feels different.
const THEMES = {
  meadow: { sky: [0x74d7ff, 0xfff1c1], ground: 0x6c5ce7, groundDark: 0x4834d4, grass: 0x7bed9f, grassDark: 0x2ed573, far: 0xcfeefe, mid: 0xa8e6cf, near: 0x7bd389 },
  candy:  { sky: [0xff9ecf, 0xffeaf3], ground: 0xb33dc6, groundDark: 0x7d2a8c, grass: 0xffd1ec, grassDark: 0xff7eb9, far: 0xffdcec, mid: 0xffb8d8, near: 0xf590c2 },
  lagoon: { sky: [0x5fdcff, 0xdcfff2], ground: 0x1e88a8, groundDark: 0x135e75, grass: 0x8ff7d6, grassDark: 0x3ccfa4, far: 0xc6f7ff, mid: 0x8de0d8, near: 0x5cc8b8 },
  desert: { sky: [0xffb46b, 0xfff6cf], ground: 0xd9734e, groundDark: 0xa64f30, grass: 0xffd77a, grassDark: 0xf2a93b, far: 0xffe0b0, mid: 0xf7c784, near: 0xe8a463 },
  dream:  { sky: [0xa98bff, 0xffd0e8], ground: 0x5f4bb6, groundDark: 0x3d2f80, grass: 0xfba3ff, grassDark: 0xd36fe0, far: 0xe3d4ff, mid: 0xcbb2ff, near: 0xa98bf0 },
  ice:    { sky: [0x7fa8ff, 0xe6eeff], ground: 0x3c5fd6, groundDark: 0x2a42a0, grass: 0xf2f9ff, grassDark: 0xa7d3ff, far: 0xdfe8ff, mid: 0xb9cbff, near: 0x95adf5 },
  sunset: { sky: [0xff6f9f, 0xffe29a], ground: 0x8e3b8e, groundDark: 0x5e2463, grass: 0xffb86b, grassDark: 0xff8a3d, far: 0xffc7c2, mid: 0xff9fb0, near: 0xe87497 },
  finale: { sky: [0x2b1b5e, 0xff8a7a], ground: 0x3a2f80, groundDark: 0x221c52, grass: 0xffd166, grassDark: 0xf4a259, far: 0x6a4a9f, mid: 0x8a4f9e, near: 0xa8568f, night: true },
};

const Textures = {
  // Shared textures every scene uses.
  makeBase(scene) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    const make = (key, w, h, draw) => { g.clear(); draw(g); g.generateTexture(key, w, h); };

    make('hitbox', 28, 28, g => g.fillStyle(0xffffff, 1).fillRect(0, 0, 28, 28));
    make('dot', 12, 12, g => g.fillStyle(0xffffff, 1).fillCircle(6, 6, 6));
    make('glow', 64, 64, g => { for (let r = 32; r > 0; r -= 4) g.fillStyle(0xffffff, 0.06).fillCircle(32, 32, r); });
    make('ball', 84, 84, g => Textures.drawBall(g, 42, 42, 36, COLORS.ball, 'happy'));
    make('ball2', 84, 84, g => Textures.drawBall(g, 42, 42, 36, 0x2ec4b6, 'happy'));
    make('ballPopped', 40, 40, g => Textures.drawBall(g, 20, 20, 17, COLORS.ball, 'popped'));
    make('ghost', 40, 40, g => Textures.drawBall(g, 20, 20, 16, 0xffffff, 'eyes'));
    make('corpse', 46, 16, g => {
      g.fillStyle(COLORS.ink, 1).fillEllipse(23, 9, 46, 15);
      g.fillStyle(0xffffff, 1).fillEllipse(23, 8.5, 41, 11);
      g.fillStyle(0x000000, 0.12).fillEllipse(25, 11, 34, 5);
      g.fillStyle(0xffffff, 0.8).fillEllipse(14, 5.5, 8, 3);
      g.lineStyle(2, COLORS.ink, 1);
      for (const x of [17, 29]) { g.lineBetween(x - 3, 6, x + 3, 11); g.lineBetween(x + 3, 6, x - 3, 11); }
    });
    make('ballPoppedWhite', 40, 40, g => Textures.drawBall(g, 20, 20, 17, 0xffffff, 'popped'));
    make('star', 36, 36, g => Textures.drawStar(g, 18, 19, 16, COLORS.star, COLORS.starDark));
    make('starBig', 76, 76, g => Textures.drawStar(g, 38, 40, 34, COLORS.star, COLORS.starDark));
    make('starEmptyBig', 76, 76, g => Textures.drawStar(g, 38, 40, 34, 0x8f86b5, 0x6f6699));
    make('starSmall', 22, 22, g => Textures.drawStar(g, 11, 12, 9.5, COLORS.star, COLORS.starDark));
    make('starEmptySmall', 22, 22, g => Textures.drawStar(g, 11, 12, 9.5, 0x8f86b5, 0x6f6699));
    make('saw', 56, 56, g => Textures.drawSaw(g, 28, 28, 26));
    make('cloud', 150, 70, g => {
      g.fillStyle(0xffffff, 1);
      g.fillCircle(40, 44, 24).fillCircle(72, 30, 30).fillCircle(106, 42, 24).fillRoundedRect(20, 40, 112, 28, 14);
      g.fillStyle(0xdbe8ff, 0.6).fillRoundedRect(24, 56, 104, 10, 5);
    });
    make('lock', 40, 44, g => {
      g.lineStyle(6, COLORS.ink, 1).strokeCircle(20, 18, 11);
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(4, 18, 32, 24, 6);
      g.fillStyle(0xffd166, 1).fillRoundedRect(8, 22, 24, 16, 4);
      g.fillStyle(COLORS.ink, 1).fillCircle(20, 29, 3.5);
    });
    g.destroy();
  },

  drawBall(g, cx, cy, r, color, face) {
    g.fillStyle(COLORS.ink, 1).fillCircle(cx, cy, r + Math.max(2, r * 0.1));
    g.fillStyle(color, 1).fillCircle(cx, cy, r);
    g.fillStyle(0x000000, 0.12).fillCircle(cx + r * 0.15, cy + r * 0.2, r * 0.82);
    g.fillStyle(color, 1).fillCircle(cx - r * 0.08, cy - r * 0.08, r * 0.8);
    g.fillStyle(0xffffff, 0.7).fillCircle(cx - r * 0.38, cy - r * 0.42, r * 0.22);
    g.fillStyle(0xffffff, 0.45).fillCircle(cx - r * 0.12, cy - r * 0.55, r * 0.09);
    if (!face || face === 'none') return;
    const ex = r * 0.32, er = r * 0.27;
    if (face === 'popped') {
      g.lineStyle(Math.max(2, r * 0.12), COLORS.ink, 1);
      for (const s of [-1, 1]) {
        const x = cx + s * ex;
        g.lineBetween(x - er * 0.7, cy - er * 0.7, x + er * 0.7, cy + er * 0.7);
        g.lineBetween(x + er * 0.7, cy - er * 0.7, x - er * 0.7, cy + er * 0.7);
      }
      return;
    }
    g.fillStyle(0xffffff, 1).fillCircle(cx - ex, cy, er).fillCircle(cx + ex, cy, er);
    g.fillStyle(COLORS.ink, 1).fillCircle(cx - ex + r * 0.06, cy + r * 0.03, er * 0.55).fillCircle(cx + ex + r * 0.06, cy + r * 0.03, er * 0.55);
    g.fillStyle(0xffffff, 1).fillCircle(cx - ex + r * 0.12, cy - r * 0.05, er * 0.2).fillCircle(cx + ex + r * 0.12, cy - r * 0.05, er * 0.2);
    if (face === 'happy') {
      g.fillStyle(0xff8fa3, 0.8).fillEllipse(cx - r * 0.58, cy + r * 0.32, r * 0.3, r * 0.16).fillEllipse(cx + r * 0.58, cy + r * 0.32, r * 0.3, r * 0.16);
      g.lineStyle(Math.max(2, r * 0.08), COLORS.ink, 1);
      g.beginPath();
      g.arc(cx, cy + r * 0.28, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
      g.strokePath();
    }
  },

  starPoints(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.48;
      pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
    }
    return pts;
  },

  drawStar(g, cx, cy, r, color, dark) {
    g.fillStyle(COLORS.ink, 1).fillPoints(Textures.starPoints(cx, cy, r + 2.5), true);
    g.fillStyle(dark, 1).fillPoints(Textures.starPoints(cx, cy, r), true);
    g.fillStyle(color, 1).fillPoints(Textures.starPoints(cx, cy - r * 0.06, r * 0.84), true);
    g.fillStyle(0xffffff, 0.55).fillCircle(cx - r * 0.2, cy - r * 0.25, r * 0.16);
  },

  drawSaw(g, cx, cy, r) {
    const pts = [];
    const teeth = 12;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const rr = i % 2 === 0 ? r : r * 0.78;
      pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
    }
    g.fillStyle(COLORS.ink, 1).fillPoints(pts.map(p => ({ x: cx + (p.x - cx) * 1.07, y: cy + (p.y - cy) * 1.07 })), true);
    g.fillStyle(0xd8deee, 1).fillPoints(pts, true);
    g.fillStyle(0x9aa5c4, 1).fillCircle(cx, cy, r * 0.62);
    g.fillStyle(0xd8deee, 1).fillCircle(cx, cy, r * 0.5);
    g.fillStyle(COLORS.ink, 1).fillCircle(cx, cy, r * 0.24);
    g.fillStyle(COLORS.spike, 1).fillCircle(cx, cy, r * 0.16);
    g.fillStyle(0xffffff, 0.7).fillCircle(cx - r * 0.25, cy - r * 0.25, r * 0.1);
  },

  // Returns a texture key for a block of the given type and size (made once, then cached).
  block(scene, type, w, h, theme) {
    const t = theme || THEMES.meadow;
    const key = `blk_${type}_${w}_${h}_${t.ground}`;
    if (scene.textures.exists(key)) return key;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    const ink = COLORS.ink;

    if (type === 'ground') {
      const rad = { tl: 10, tr: 10, bl: 4, br: 4 };
      g.fillStyle(ink, 1).fillRoundedRect(0, 0, w, h, rad);
      g.fillStyle(t.groundDark, 1).fillRoundedRect(3, 3, w - 6, h - 6, rad);
      g.fillStyle(t.ground, 1).fillRoundedRect(3, 3, w - 6, h - 12, rad);
      // pebbles
      for (let y = 26; y < h - 12; y += 22) {
        for (let x = 14 + ((y * 7) % 23); x < w - 12; x += 46 + ((x * 13) % 17)) {
          g.fillStyle(t.groundDark, 0.55).fillEllipse(x, y, 12, 8);
          g.fillStyle(0xffffff, 0.12).fillEllipse(x - 2, y - 2, 5, 3);
        }
      }
      // grass with drippy scallops
      const gh = Math.min(13, h - 6);
      g.fillStyle(t.grassDark, 1).fillRoundedRect(3, 3, w - 6, gh + 4, { tl: 8, tr: 8, bl: 0, br: 0 });
      for (let x = 12; x < w - 8; x += 18) g.fillCircle(x, gh + 6, 6);
      g.fillStyle(t.grass, 1).fillRoundedRect(3, 3, w - 6, gh, { tl: 8, tr: 8, bl: 0, br: 0 });
      for (let x = 12; x < w - 8; x += 18) g.fillCircle(x, gh + 2, 5);
      g.fillStyle(0xffffff, 0.45).fillRoundedRect(8, 5, w - 16, 3, 2);
    } else if (type === 'plat' || type === 'crumble') {
      const c = type === 'plat'
        ? [COLORS.plat, COLORS.platTop, COLORS.platBottom, COLORS.platBolt]
        : [COLORS.crumble, COLORS.crumbleTop, COLORS.crumbleBottom, COLORS.crumbleBottom];
      g.fillStyle(ink, 1).fillRoundedRect(0, 0, w, h, 8);
      g.fillStyle(c[2], 1).fillRoundedRect(3, 3, w - 6, h - 6, 6);
      g.fillStyle(c[0], 1).fillRoundedRect(3, 3, w - 6, h - 10, 6);
      g.fillStyle(c[1], 1).fillRoundedRect(7, 5, w - 14, 4, 2);
      if (type === 'plat') {
        g.fillStyle(c[3], 1).fillCircle(11, 12, 2.5).fillCircle(w - 11, 12, 2.5);
      } else {
        g.lineStyle(2, ink, 0.55);
        for (let x = 18; x < w - 10; x += 26) {
          g.lineBetween(x, 4, x + 5, 10); g.lineBetween(x + 5, 10, x + 1, 16); g.lineBetween(x + 5, 10, x + 11, 13);
        }
      }
    } else if (type === 'mover-x' || type === 'mover-y') {
      g.fillStyle(ink, 1).fillRoundedRect(0, 0, w, h, 8);
      g.fillStyle(COLORS.moverDark, 1).fillRoundedRect(3, 3, w - 6, h - 6, 6);
      g.fillStyle(COLORS.mover, 1).fillRoundedRect(3, 3, w - 6, h - 10, 6);
      g.fillStyle(COLORS.moverTop, 1).fillRoundedRect(7, 5, w - 14, 4, 2);
      g.lineStyle(2.5, 0xffffff, 0.8);
      const mx = w / 2;
      if (type === 'mover-x') {
        g.lineBetween(mx - 14, 9, mx - 19, 13); g.lineBetween(mx - 19, 13, mx - 14, 17);
        g.lineBetween(mx + 14, 9, mx + 19, 13); g.lineBetween(mx + 19, 13, mx + 14, 17);
      } else {
        g.lineBetween(mx - 5, 11, mx, 8); g.lineBetween(mx, 8, mx + 5, 11);
        g.lineBetween(mx - 5, 14, mx, 17); g.lineBetween(mx, 17, mx + 5, 14);
      }
    } else if (type === 'pad') {
      g.fillStyle(ink, 1).fillRoundedRect(0, 0, w, h, 6);
      g.fillStyle(COLORS.padDark, 1).fillRoundedRect(3, 3, w - 6, h - 6, 4);
      g.fillStyle(COLORS.pad, 1).fillRoundedRect(3, 3, w - 6, h - 9, 4);
      g.fillStyle(COLORS.padTop, 1).fillRoundedRect(7, 4, w - 14, 3, 2);
      g.fillStyle(ink, 0.5);
      for (let x = 10; x < w - 8; x += 12) g.fillTriangle(x, h - 4, x + 6, h - 4, x + 3, h - 9);
    }
    g.generateTexture(key, w, h);
    g.destroy();
    return key;
  },

  // Row of triangle spikes. dir 'up' sits on top of y, 'down' hangs below y.
  drawSpikes(g, x, y, w, dir) {
    const tooth = 20, hgt = 18, s = dir === 'up' ? -1 : 1;
    const n = Math.max(1, Math.round(w / tooth));
    const tw = w / n;
    g.fillStyle(COLORS.ink, 1).fillRect(x - 1, dir === 'up' ? y - 3 : y, w + 2, 3);
    for (let i = 0; i < n; i++) {
      const x0 = x + i * tw, x1 = x0 + tw, xm = x0 + tw / 2, tip = y + s * hgt;
      g.fillStyle(COLORS.ink, 1).fillTriangle(x0 - 1.5, y, x1 + 1.5, y, xm, tip + s * 3);
      g.fillStyle(COLORS.spikeDark, 1).fillTriangle(x0 + 1, y, x1 - 1, y, xm, tip);
      g.fillStyle(COLORS.spike, 1).fillTriangle(x0 + 1, y, xm + 1, y, xm, tip);
      g.fillStyle(COLORS.spikeLight, 1).fillTriangle(x0 + 4, y + s * 2, xm - 1, y + s * 2, xm - 1, tip - s * 6);
    }
  },

  // Rolling hills / mountains as a smooth polygon.
  hills(g, width, baseY, amp, freq, seed, color) {
    const pts = [{ x: -400, y: 800 }];
    for (let x = -400; x <= width + 60; x += 16) {
      const y = baseY - amp * (0.6 * Math.sin(x * freq + seed) + 0.4 * Math.sin(x * freq * 2.3 + seed * 1.7));
      pts.push({ x, y });
    }
    pts.push({ x: width + 60, y: 800 });
    g.fillStyle(color, 1).fillPoints(pts, true);
  },

  // Sky gradient, sun with spinning rays, drifting clouds and three layers of hills.
  drawBackground(scene, worldWidth, theme) {
    const t = theme || THEMES.meadow;
    const [top, bottom] = t.sky;
    const bg = scene.add.graphics().setScrollFactor(0).setDepth(-100);
    bg.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(-200, -120, 1360, 780);

    if (t.night) {
      for (let i = 0; i < 70; i++) {
        const s = scene.add.image((i * 137) % 960, (i * 71) % 300, 'dot').setScrollFactor(0.05).setDepth(-99)
          .setScale(0.15 + (i % 4) * 0.08).setAlpha(0.8);
        scene.tweens.add({ targets: s, alpha: 0.2, duration: 800 + (i % 7) * 300, yoyo: true, repeat: -1 });
      }
    }

    // sun (or moon) with rotating rays
    const sunX = 790, sunY = 105;
    const rays = scene.add.graphics().setScrollFactor(0.03).setDepth(-98).setPosition(sunX, sunY);
    rays.fillStyle(0xffffff, t.night ? 0.08 : 0.22);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      rays.fillTriangle(0, 0, Math.cos(a - 0.12) * 190, Math.sin(a - 0.12) * 190, Math.cos(a + 0.12) * 190, Math.sin(a + 0.12) * 190);
    }
    scene.tweens.add({ targets: rays, angle: 360, duration: 60000, repeat: -1 });
    const sun = scene.add.graphics().setScrollFactor(0.03).setDepth(-97);
    sun.fillStyle(0xffffff, 0.3).fillCircle(sunX, sunY, 62);
    sun.fillStyle(t.night ? 0xfff1d6 : 0xfff6c9, 1).fillCircle(sunX, sunY, 44);
    sun.fillStyle(0xffffff, 0.5).fillCircle(sunX - 14, sunY - 14, 12);

    // clouds drifting
    for (let i = 0; i < Math.ceil(worldWidth / 380) + 2; i++) {
      const c = scene.add.image(i * 330 + ((i * 97) % 120), 60 + ((i * 53) % 130), 'cloud')
        .setScrollFactor(0.12 + (i % 3) * 0.04).setDepth(-95).setAlpha(t.night ? 0.25 : 0.9).setScale(0.7 + (i % 3) * 0.2);
      scene.tweens.add({ targets: c, x: c.x + 60, duration: 9000 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const layer = (factor, depth, baseY, amp, freq, seed, color) => {
      const g = scene.add.graphics().setScrollFactor(factor, 1).setDepth(depth);
      Textures.hills(g, worldWidth * factor + 1000, baseY, amp, freq, seed, color);
      return g;
    };
    layer(0.15, -90, 360, 60, 0.006, 1.3, t.far);
    layer(0.3, -85, 420, 45, 0.011, 4.1, t.mid);
    layer(0.5, -80, 480, 35, 0.017, 2.2, t.near);
  },
};

// Small UI helpers shared by all scenes.
const UI = {
  text(scene, x, y, str, size, color = '#ffffff', extra = {}) {
    return scene.add.text(x, y, str, Object.assign({
      fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: '700',
      stroke: '#2b2250', strokeThickness: Math.max(4, Math.round(size / 6)),
    }, extra)).setOrigin(0.5).setShadow(0, Math.max(2, size / 14), '#2b2250', 0, true, true);
  },

  // A chunky rounded button. Returns a container with .setSelected(bool) and .onPress(fn).
  button(scene, x, y, label, w = 240, h = 60, color = 0xff5e5b) {
    const c = scene.add.container(x, y);
    const g = scene.add.graphics();
    const draw = (sel) => {
      g.clear();
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 18);
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
      g.fillStyle(sel ? 0xffd60a : color, 1).fillRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 14);
      g.fillStyle(0xffffff, 0.35).fillRoundedRect(-w / 2 + 12, -h / 2 + 8, w - 24, 8, 4);
    };
    draw(false);
    const t = scene.add.text(0, 2, label, {
      fontFamily: FONT, fontSize: `${Math.round(h * 0.45)}px`, color: '#ffffff', fontStyle: '700',
      stroke: '#2b2250', strokeThickness: 6,
    }).setOrigin(0.5);
    c.add([g, t]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.setSelected = (sel) => {
      if (c.selected === sel) return;
      c.selected = sel;
      draw(sel);
      t.setColor(sel ? '#2b2250' : '#ffffff');
      t.setStroke(sel ? '#ffffff' : '#2b2250', 6);
      gsap.to(c, { scale: sel ? 1.08 : 1, duration: 0.35, ease: 'back.out(3)' });
    };
    c.label = t;
    return c;
  },

  // Keyboard + mouse menu: arrows/WASD to move, space/enter to pick. Each button needs a .press().
  // Returns { select(i), destroy() }.
  menu(scene, buttons, { columns = 1, start = 0 } = {}) {
    let index = 0;
    const select = (i) => {
      index = Phaser.Math.Wrap(i, 0, buttons.length);
      buttons.forEach((b, j) => b.setSelected(j === index));
    };
    buttons.forEach((b, j) => {
      b.on('pointerover', () => { if (index !== j) { select(j); Sfx.tick(); } });
      b.on('pointerup', () => { select(j); b.press(); });
    });
    const step = (d) => { select(index + d); Sfx.tick(); };
    const keys = {
      'keydown-UP': () => step(-columns), 'keydown-W': () => step(-columns),
      'keydown-DOWN': () => step(columns), 'keydown-S': () => step(columns),
      'keydown-SPACE': () => buttons[index].press(), 'keydown-ENTER': () => buttons[index].press(),
    };
    if (columns > 1 || buttons.horizontal) {
      Object.assign(keys, {
        'keydown-LEFT': () => step(-1), 'keydown-A': () => step(-1),
        'keydown-RIGHT': () => step(1), 'keydown-D': () => step(1),
      });
    }
    const kb = scene.input.keyboard;
    for (const k in keys) kb.on(k, keys[k]);
    select(start);
    return {
      select,
      destroy() { for (const k in keys) kb.off(k, keys[k]); },
    };
  },

  // Kill this scene's GSAP tweens when it shuts down.
  cleanupOnShutdown(scene) {
    scene.events.once('shutdown', () => {
      gsap.killTweensOf(scene.children.list);
      scene.children.list.forEach(o => o.list && gsap.killTweensOf(o.list));
    });
  },
};
