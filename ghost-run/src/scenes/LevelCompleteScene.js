// After each level: a quiet results card with the number that matters, "Ghosts used".
class LevelCompleteScene extends Phaser.Scene {
  constructor() { super('LevelComplete'); }
  init(data) { this.r = data; }

  create() {
    this.leaving = false;
    const W = 960, r = this.r, last = r.level + 1 >= LEVELS.length;
    const num = String(r.level + 1).padStart(2, '0');
    UI.backdrop(this);

    const over = UI.overline(this, W / 2, 104, `Level ${num} complete`, { origin: [0.5, 0], color: '#9fbf7f' });
    const title = UI.text(this, W / 2, 126, LEVELS[r.level].name, { font: 'serif', size: 52, weight: '600', spacing: -1.5, origin: [0.5, 0] });

    // three stat cells with hairline borders
    const cells = [['Ghosts used', String(r.ghosts)], ['Attempts', String(r.attempts)], ['Final run', r.time.toFixed(2) + 's']];
    const cw = 200, ch = 92, gap = 16, x0 = W / 2 - (cells.length * cw + (cells.length - 1) * gap) / 2;
    const cellObjs = cells.map(([label, value], i) => {
      const c = this.add.container(x0 + i * (cw + gap), 228);
      const g = this.add.graphics();
      g.fillStyle(C.surface, 1).fillRoundedRect(0, 0, cw, ch, 8);
      g.lineStyle(1, C.line, 1).strokeRoundedRect(0.5, 0.5, cw - 1, ch - 1, 8);
      c.add([g, UI.overline(this, 20, 18, label), UI.text(this, 20, 40, value, { font: 'mono', size: 30, color: i === 0 ? C.text : C.muted })]);
      return c;
    });

    // the ghosts you used, standing in a row
    const ghosts = [];
    for (let i = 0; i < r.ghosts; i++) {
      const x = W / 2 - (r.ghosts - 1) * 22 + i * 44, color = GHOST_COLORS[i % GHOST_COLORS.length];
      const glow = this.add.image(x, 360, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      const body = this.add.image(x, 375, 'body').setOrigin(0.5, 1).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
      const eyes = this.add.image(x, 375, 'eyes').setOrigin(0.5, 1).setAlpha(0.6);
      this.tweens.add({ targets: [glow, body, eyes], y: '-=5', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: i * 150 });
      ghosts.push(glow, body, eyes);
    }
    const thanks = UI.text(this, W / 2, 396, r.ghosts ? 'Thanks, past selves.' : 'No ghosts needed.', { font: 'serif', size: 15, style: 'italic', color: C.muted, origin: [0.5, 0] });

    const next = () => last ? this.go('End') : this.go('Game', { level: r.level + 1 });
    const b1 = UI.button(this, W / 2 - 150, 466, last ? 'See the ending' : 'Next level', { key: 'Space', w: 200 });
    const b2 = UI.button(this, W / 2 + 40, 466, 'Replay', { primary: false, key: 'R', w: 130 });
    const b3 = UI.button(this, W / 2 + 180, 466, 'Menu', { primary: false, key: 'Esc', w: 120 });
    b1.on('pointerup', next);
    b2.on('pointerup', () => this.go('Game', { level: r.level }));
    b3.on('pointerup', () => this.go('Title'));

    UI.reveal(this, [over, title, ...cellObjs, thanks, b1, b2, b3], { stagger: 70 });
    ghosts.forEach((o, i) => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: o.texture.key === 'glow' ? 0.7 : 0.6, delay: 500 + Math.floor(i / 3) * 160, duration: 400, onStart: () => i % 3 === 0 && Sfx.tick() }); });

    this.time.delayedCall(500, () => {
      const kb = this.input.keyboard;
      kb.on('keydown-SPACE', next); kb.on('keydown-ENTER', next);
      kb.on('keydown-R', () => this.go('Game', { level: r.level }));
      kb.on('keydown-ESC', () => this.go('Title'));
    });
    this.cameras.main.fadeIn(300, 20, 20, 19);
  }

  go(scene, data) {
    if (this.leaving) return;
    this.leaving = true;
    Sfx.click();
    this.cameras.main.fadeOut(250, 20, 20, 19);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
