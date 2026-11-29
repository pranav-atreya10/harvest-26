// Title: a haunted, moonlit night. Fog drifts, ghosts float, a ghost holds a door open,
// and the title flickers. Pick a level with left/right, start with Space.
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.leaving = false;
    const W = 960, H = 544, groundY = 452;
    this.makeTextures();

    // --- sky + moon ---
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x0b0b10, 0x0b0b10, 0x1a1820, 0x1a1820, 1).fillRect(0, 0, W, H);
    const mx = 858, my = 78;
    this.add.image(mx, my, 'soft').setScale(4.5).setTint(0xcfd8e8).setAlpha(0.09).setBlendMode(Phaser.BlendModes.ADD);
    this.add.image(mx, my, 'soft').setScale(1.8).setTint(0xe8e4d8).setAlpha(0.16).setBlendMode(Phaser.BlendModes.ADD);
    const moon = this.add.graphics();
    moon.fillStyle(0xe9e5d9, 0.95).fillCircle(mx, my, 28);
    moon.fillStyle(0xcfcabb, 0.6).fillCircle(mx - 9, my - 7, 5).fillCircle(mx + 9, my + 9, 4).fillCircle(mx + 7, my - 10, 2.5);
    for (let i = 0; i < 40; i++) {
      const s = this.add.image((i * 211) % W, (i * 89) % 260, 'dot').setScale(0.12 + (i % 3) * 0.06).setAlpha(0.5);
      this.tweens.add({ targets: s, alpha: 0.1, duration: 1200 + (i % 5) * 500, yoyo: true, repeat: -1, delay: i * 90 });
    }

    // --- far ruins, fog, mid ruins, fog, ground ---
    this.ruins(0x17161c, 300, 1.0, 11);
    this.fogLayer(330, 0.05, 50000, 4);
    this.ruins(0x121116, 360, 0.75, 29);
    this.floaters(0.35, 0.55, 3);          // ghosts far away, behind the fog
    this.fogLayer(390, 0.07, 36000, 5);
    this.stage(groundY);
    this.floaters(0.8, 1, 3);              // closer ghosts
    this.fogLayer(470, 0.09, 26000, 4);

    // --- dark edges + film grain ---
    this.add.image(W / 2, H / 2, 'vignette').setDisplaySize(W, H);
    this.grain = this.add.tileSprite(0, 0, W, H, 'grain').setOrigin(0).setAlpha(0.06).setBlendMode(Phaser.BlendModes.ADD);

    // --- title ---
    const title = UI.text(this, W / 2, 132, 'Ghost Run', { font: 'serif', size: 108, weight: '600', color: '#ece8dc', spacing: -2, origin: [0.5, 0.5] });
    if (title.preFX) title.preFX.addGlow(0x9fc3ec, 0.9, 0, false, 0.1, 10);
    const halo = this.add.image(W / 2, 132, 'soft').setScale(5, 1.6).setTint(0x9fc3ec).setAlpha(0.07).setBlendMode(Phaser.BlendModes.ADD);
    this.children.moveBelow(halo, title);
    const tag = UI.text(this, W / 2, 210, 'Every failure comes back to help you.', { font: 'serif', size: 21, style: 'italic', color: '#a9a69c', origin: [0.5, 0.5] });
    this.flicker(title);
    title.setAlpha(0); tag.setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, duration: 2200, ease: 'Sine.In' });
    this.tweens.add({ targets: tag, alpha: 1, delay: 1400, duration: 1600 });

    // --- menu: level switcher + prompt ---
    this.level = Progress.unlocked - 1;
    this.pick = UI.text(this, W / 2, 286, '', { font: 'mono', size: 13, color: '#8d8a80', spacing: 2, origin: [0.5, 0.5] });
    this.pickName = UI.text(this, W / 2, 312, '', { font: 'serif', size: 22, weight: '500', color: '#ece8dc', origin: [0.5, 0.5] });
    this.arrowL = UI.text(this, W / 2 - 170, 312, '‹', { font: 'serif', size: 30, color: '#8d8a80', origin: [0.5, 0.55] }).setInteractive({ useHandCursor: true });
    this.arrowR = UI.text(this, W / 2 + 170, 312, '›', { font: 'serif', size: 30, color: '#8d8a80', origin: [0.5, 0.55] }).setInteractive({ useHandCursor: true });
    this.arrowL.on('pointerdown', () => this.move(-1));
    this.arrowR.on('pointerdown', () => this.move(1));
    const prompt = UI.text(this, W / 2, 360, 'Press Space to begin', { size: 15, weight: '500', color: '#ece8dc', spacing: 1, origin: [0.5, 0.5] });
    this.tweens.add({ targets: prompt, alpha: 0.35, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const keys = UI.hints(this, W / 2, 508, [[['←', '→'], 'move'], ['Space', 'jump'], ['R', 'restart, makes a ghost'], ['C', 'clear ghosts']], { align: 'center' });
    keys.setAlpha(0.7);
    this.refresh();
    UI.reveal(this, [this.pick, this.pickName, prompt], { delay: 1800, stagger: 150 });
    [this.arrowL, this.arrowR].forEach(a => { a.setAlpha(0); this.tweens.add({ targets: a, alpha: 1, delay: 2100, duration: 600 }); });
    keys.setAlpha(0); this.tweens.add({ targets: keys, alpha: 0.7, delay: 2400, duration: 800 });

    const kb = this.input.keyboard;
    kb.on('keydown-LEFT', () => this.move(-1)); kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1)); kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-SPACE', () => this.start()); kb.on('keydown-ENTER', () => this.start());
    prompt.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.start());
    this.cameras.main.fadeIn(1200, 0, 0, 0);
  }

  update() {
    // film grain jitters every frame
    this.grain.tilePositionX = Math.random() * 256;
    this.grain.tilePositionY = Math.random() * 256;
  }

  // ---------- pieces of the scene ----------
  makeTextures() {
    if (this.textures.exists('soft')) return;
    const canvasTex = (key, w, h, draw) => { const t = this.textures.createCanvas(key, w, h); draw(t.getContext(), w, h); t.refresh(); };
    canvasTex('soft', 128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    canvasTex('fog', 512, 128, (c) => {
      for (let i = 0; i < 14; i++) {
        const x = 40 + (i * 37) % 432, y = 50 + (i * 23) % 40, r = 40 + (i * 13) % 50;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, 512, 128);
      }
    });
    canvasTex('vignette', 480, 272, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h * 0.45, h * 0.35, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    canvasTex('grain', 256, 256, (c) => {
      const img = c.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    });
  }

  // Broken towers and walls as a silhouette: a few tall towers, low crumbling walls, gaps between.
  ruins(color, baseY, scale, seed) {
    const g = this.add.graphics();
    g.fillStyle(color, 1);
    let rnd = seed;
    const rand = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
    let x = -30 + rand() * 60;
    while (x < 1000) {
      const tower = rand() < 0.35;
      const w = (tower ? 34 + rand() * 26 : 70 + rand() * 120) * scale;
      const h = (tower ? 120 + rand() * 110 : 22 + rand() * 40) * scale;
      // jagged, broken top edge
      const pts = [{ x, y: baseY + 300 }];
      const steps = Math.max(2, Math.round(w / (10 * scale)));
      for (let k = 0; k <= steps; k++) {
        const px = x + (w * k) / steps;
        const notch = tower ? (k % 2 ? 0 : 7 * scale) : rand() * 14 * scale;
        pts.push({ x: px, y: baseY - h + notch });
      }
      pts.push({ x: x + w, y: baseY + 300 });
      g.fillPoints(pts, true);
      if (tower) {
        // arched window, sometimes faintly lit
        const lit = rand() > 0.55;
        g.fillStyle(lit ? 0xd9a45a : 0x08080a, lit ? 0.22 : 0.6);
        g.fillRoundedRect(x + w / 2 - 4 * scale, baseY - h * 0.7, 8 * scale, 14 * scale, { tl: 4 * scale, tr: 4 * scale, bl: 0, br: 0 });
        g.fillStyle(color, 1);
      }
      x += w + (20 + rand() * 90) * scale;
    }
  }

  fogLayer(y, alpha, duration, count) {
    for (let k = 0; k < count; k++) {
      const f = this.add.image(-300 + k * 380, y + ((k * 17) % 30) - 15, 'fog').setAlpha(alpha).setScale(1.6, 1.2);
      this.tweens.add({ targets: f, x: f.x + 520, duration, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: -k * 3000 });
    }
  }

  ghost(x, y, color, alpha, scale) {
    const glow = this.add.image(x, y - 15 * scale, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha * 1.1).setScale(1.4 * scale);
    const body = this.add.image(x, y, 'body').setOrigin(0.5, 1).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha).setScale(scale);
    const eyes = this.add.image(x, y, 'eyes').setOrigin(0.5, 1).setAlpha(alpha).setScale(scale);
    return [glow, body, eyes];
  }

  // Ghosts drifting through the air on slow, wavy paths.
  floaters(minScale, maxScale, n) {
    for (let k = 0; k < n; k++) {
      const scale = minScale + (maxScale - minScale) * (k / Math.max(1, n - 1));
      const color = GHOST_COLORS[(k * 2 + (minScale > 0.5 ? 1 : 0)) % GHOST_COLORS.length];
      const parts = this.ghost(0, 0, color, 0.45 * scale + 0.1, scale);
      const st = { t: (k * 0.37 + minScale) % 1 };
      const y0 = 200 + k * 55 + (1 - scale) * 60, dur = 26000 / scale;
      this.tweens.add({ targets: st, t: st.t + 1, duration: dur, repeat: -1 });
      this.events.on('update', () => {
        const p = st.t % 1;
        const x = -60 + p * 1080, y = y0 + Math.sin(p * Math.PI * 6 + k) * 18 * scale;
        parts[0].setPosition(x, y - 15 * scale); parts[1].setPosition(x, y); parts[2].setPosition(x + 2 * scale, y);
      });
    }
  }

  // The foreground: a ledge with a door held open by a ghost on a plate, and a run that loops.
  stage(groundY) {
    const g = this.add.graphics();
    g.fillStyle(0x0d0d10, 1).fillRect(0, groundY, 960, 120);
    g.lineStyle(1, 0x3a3833, 1).lineBetween(0, groundY + 0.5, 960, groundY + 0.5);
    // gravestones and a dead tree
    const stone = (x, w, h) => {
      g.fillStyle(0x16151a, 1).fillRoundedRect(x, groundY - h, w, h + 2, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });
      g.lineStyle(1, 0x34322d, 1).lineBetween(x + w / 2 - 4, groundY - h * 0.6, x + w / 2 + 4, groundY - h * 0.6);
    };
    stone(90, 22, 30); stone(130, 16, 22); stone(800, 24, 34); stone(846, 16, 20);
    g.lineStyle(5, 0x0d0d10, 1);
    g.beginPath(); g.moveTo(240, groundY); g.lineTo(246, groundY - 70); g.lineTo(232, groundY - 112); g.strokePath();
    g.lineStyle(3, 0x0d0d10, 1);
    g.beginPath(); g.moveTo(245, groundY - 60); g.lineTo(272, groundY - 88); g.lineTo(290, groundY - 86); g.strokePath();
    g.beginPath(); g.moveTo(238, groundY - 95); g.lineTo(214, groundY - 120); g.strokePath();
    g.beginPath(); g.moveTo(272, groundY - 88); g.lineTo(276, groundY - 108); g.strokePath();
    // a stone doorway whose door is slid open (the ghost on the plate is holding it)
    const dx = 640, dh = 84;
    g.fillStyle(0x16151a, 1).fillRect(dx - 10, groundY - dh, 8, dh).fillRect(dx + 34, groundY - dh, 8, dh).fillRect(dx - 14, groundY - dh - 8, 60, 9);
    g.lineStyle(1, 0x3a3833, 1).strokeRect(dx - 13.5, groundY - dh - 7.5, 59, 8);
    g.fillStyle(PAL.link.A, 0.12).fillRect(dx, groundY - dh, 32, 10);
    g.lineStyle(1, PAL.link.A, 0.7).strokeRect(dx + 0.5, groundY - dh + 0.5, 31, 9);
    // plate with a ghost standing on it, holding the door
    g.fillStyle(PAL.link.A, 0.9).fillRect(470, groundY - 3, 26, 3);
    g.fillStyle(PAL.link.A, 0.3);
    for (let x = 496; x < dx; x += 8) g.fillRect(x, groundY - 2, 2, 2);
    const holder = this.ghost(483, groundY - 3, GHOST_COLORS[0], 0.6, 1);
    this.tweens.add({ targets: holder, alpha: '-=0.15', duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // your run and its ghost, looping through the open door
    const runners = [this.ghost(0, groundY, GHOST_COLORS[1], 0.55, 1), this.ghost(0, groundY, PAL.player, 1, 1)];
    runners[1][0].setAlpha(0.15); runners[1][1].setBlendMode(Phaser.BlendModes.NORMAL);
    const trail = this.add.particles(0, 0, 'dot', { emitting: false, lifespan: 600, scale: { start: 2, end: 0.3 }, alpha: { start: 0.2, end: 0 }, blendMode: 'ADD' });
    runners.forEach((parts, k) => {
      const st = { p: 0, hop: 0 };
      this.tweens.add({ targets: st, p: 1, duration: 7000, repeat: -1, delay: k * 900 });
      this.tweens.add({ targets: st, hop: 1, duration: 340, yoyo: true, repeat: -1, ease: 'Quad.Out', delay: k * 150 });
      let f = 0;
      this.events.on('update', () => {
        const x = -40 + st.p * 1040, y = groundY - st.hop * 34;
        const sq = st.hop < 0.12 ? 0.18 * (1 - st.hop / 0.12) : 0;
        parts[0].setPosition(x, y - 15); parts[1].setPosition(x, y).setScale(1 + sq, 1 - sq); parts[2].setPosition(x + 2, y).setScale(1 + sq, 1 - sq);
        if (k === 0 && ++f % 4 === 0) trail.setParticleTint(GHOST_COLORS[1]).explode(1, x, y - 14);
      });
    });
  }

  // Old-film flicker: the title dims for a split second now and then.
  flicker(t) {
    const tick = () => {
      if (!t.scene) return;
      this.tweens.add({ targets: t, alpha: 0.55 + Math.random() * 0.25, duration: 40, yoyo: true, repeat: Phaser.Math.Between(0, 2) });
      this.time.delayedCall(Phaser.Math.Between(1800, 5200), tick);
    };
    this.time.delayedCall(3200, tick);
  }

  // ---------- menu ----------
  move(d) {
    const next = clamp(this.level + d, 0, Progress.unlocked - 1);
    if (next === this.level) return;
    this.level = next; Sfx.tick(); this.refresh();
    this.tweens.add({ targets: this.pickName, alpha: { from: 0.2, to: 1 }, x: { from: 480 + d * 10, to: 480 }, duration: 300, ease: 'Expo.Out' });
  }

  refresh() {
    const n = Progress.unlocked;
    this.pick.setText(`LEVEL ${String(this.level + 1).padStart(2, '0')} / ${String(LEVELS.length).padStart(2, '0')}`);
    this.pickName.setText(LEVELS[this.level].name);
    this.arrowL.setVisible(this.level > 0);
    this.arrowR.setVisible(this.level < n - 1);
  }

  start() {
    if (this.leaving) return;
    this.leaving = true;
    Sfx.init(); Sfx.whoosh();
    this.registry.set('stats', []);
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { level: this.level }));
  }
}
