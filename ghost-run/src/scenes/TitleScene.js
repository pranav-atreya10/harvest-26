// Title: editorial layout. Serif title on the left, level picker, a loop of ghosts on the right.
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.leaving = false;
    const L = 64;   // left margin
    UI.backdrop(this);

    const over = UI.overline(this, L, 58, 'A puzzle platformer  ·  Bounce Back jam');
    const title = UI.text(this, L - 4, 76, 'Ghost Run', { font: 'serif', size: 92, weight: '600', spacing: -3 });
    const sub = UI.text(this, L, 196, 'Every failure becomes a helper.', { font: 'serif', size: 22, style: 'italic', color: C.muted });

    // level picker: numbered squares
    const pickLabel = UI.overline(this, L, 258, 'Level');
    this.level = Progress.unlocked - 1;
    this.squares = LEVELS.map((_, i) => {
      const x = L + i * 50, y = 280;
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      const t = UI.text(this, 20, 20, String(i + 1).padStart(2, '0'), { font: 'mono', size: 13, origin: [0.5, 0.5] });
      c.add([g, t]); c.g = g; c.t = t;
      c.setSize(40, 40).setInteractive({ useHandCursor: i < Progress.unlocked });
      c.input.hitArea.setTo(0, 0, 40, 40);
      c.on('pointerdown', () => { if (i < Progress.unlocked) { this.level = i; Sfx.tick(); this.refresh(); } });
      return c;
    });
    this.name = UI.text(this, L, 340, '', { size: 18, weight: '600' });
    this.desc = UI.text(this, L, 368, '', { size: 13, color: C.muted, lineSpacing: 4 });
    this.desc.setWordWrapWidth(400);

    this.startBtn = UI.button(this, L + 110, 440, '', { key: 'Space', w: 220 });
    this.startBtn.on('pointerup', () => this.start());

    const keys = UI.hints(this, L, 492, [[['←', '→'], 'move'], ['Space', 'jump'], ['R', 'restart, makes a ghost'], ['C', 'clear ghosts']]);

    this.buildParade();
    this.refresh();
    UI.reveal(this, [over, title, sub, pickLabel, ...this.squares, this.name, this.desc, this.startBtn, keys], { stagger: 45 });

    const kb = this.input.keyboard;
    const move = (d) => { this.level = clamp(this.level + d, 0, Progress.unlocked - 1); Sfx.tick(); this.refresh(); };
    kb.on('keydown-LEFT', () => move(-1)); kb.on('keydown-A', () => move(-1));
    kb.on('keydown-RIGHT', () => move(1)); kb.on('keydown-D', () => move(1));
    kb.on('keydown-SPACE', () => this.start()); kb.on('keydown-ENTER', () => this.start());
    this.cameras.main.fadeIn(400, 20, 20, 19);
  }

  refresh() {
    this.squares.forEach((c, i) => {
      const open = i < Progress.unlocked, sel = i === this.level;
      c.g.clear();
      if (sel) c.g.fillStyle(C.textHex, 1).fillRoundedRect(0, 0, 40, 40, 6);
      else c.g.lineStyle(1, open ? C.line : C.lineSoft, 1).strokeRoundedRect(0.5, 0.5, 39, 39, 6);
      c.t.setColor(sel ? '#141413' : open ? C.text : C.faint);
    });
    const L = LEVELS[this.level];
    this.name.setText(L.name);
    this.desc.setText(L.hint);
    this.startBtn.list[1].setText(`Start level ${String(this.level + 1).padStart(2, '0')}`);
  }

  // Right side: a tiny stage where your "past runs" loop, hopping along.
  buildParade() {
    const x0 = 560, x1 = 900, floorY = 404;
    UI.rule(this, x0, floorY, x1, C.line);
    UI.overline(this, x0, floorY + 16, 'Run 1, run 2, run 3... all at once');
    const cast = [PAL.player, ...GHOST_COLORS.slice(0, 4)];
    cast.forEach((color, i) => {
      const ghost = i > 0;
      const glow = this.add.image(0, 0, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(ghost ? 0.7 : 0.15);
      const body = this.add.image(0, 0, 'body').setOrigin(0.5, 1).setTint(color).setAlpha(ghost ? 0.6 : 1);
      if (ghost) body.setBlendMode(Phaser.BlendModes.ADD);
      const eyes = this.add.image(0, 0, 'eyes').setOrigin(0.5, 1).setAlpha(ghost ? 0.6 : 1);
      const st = { p: 0, hop: 0 };
      this.tweens.add({ targets: st, p: 1, duration: 4200, repeat: -1, delay: i * 520 });
      this.tweens.add({ targets: st, hop: 1, duration: 300, yoyo: true, repeat: -1, ease: 'Quad.Out', delay: i * 140 });
      this.events.on('update', () => {
        const x = x0 + 10 + st.p * (x1 - x0 - 20), y = floorY - st.hop * 40;
        const fade = Math.min(1, st.p * 8, (1 - st.p) * 8);
        const sq = st.hop < 0.12 ? 0.18 * (1 - st.hop / 0.12) : 0;
        body.setPosition(x, y).setScale(1 + sq, 1 - sq).setAlpha((ghost ? 0.6 : 1) * fade);
        eyes.setPosition(x + 2, y).setScale(1 + sq, 1 - sq).setAlpha(fade);
        glow.setPosition(x, y - 15).setAlpha((ghost ? 0.7 : 0.15) * fade);
      });
    });
  }

  start() {
    if (this.leaving) return;
    this.leaving = true;
    Sfx.init(); Sfx.whoosh();
    this.registry.set('stats', []);
    this.cameras.main.fadeOut(300, 20, 20, 19);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { level: this.level }));
  }
}
