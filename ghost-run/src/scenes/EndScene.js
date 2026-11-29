// The ending: "Every failure helped you win." and a clean table of the run.
class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    const W = 960, H = 544;
    const stats = this.registry.get('stats') || [];
    const totalGhosts = stats.reduce((n, s) => n + (s ? s.ghosts : 0), 0);
    const totalAttempts = stats.reduce((n, s) => n + (s ? s.attempts : 0), 0);
    UI.backdrop(this);

    // your ghosts drift upward in the background
    const count = Math.max(10, Math.min(36, totalGhosts * 2 + 6));
    for (let i = 0; i < count; i++) {
      const color = GHOST_COLORS[i % GHOST_COLORS.length];
      const x = 40 + (i * 157) % (W - 80), y = H + 30 + (i * 37) % 260;
      const parts = [
        this.add.image(x, y, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35),
        this.add.image(x, y + 15, 'body').setOrigin(0.5, 1).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25),
      ];
      this.tweens.add({ targets: parts, y: '-=' + (H + 140), duration: 9000 + (i % 7) * 1100, repeat: -1, delay: (i % 11) * 600 });
    }

    const over = UI.overline(this, W / 2, 62, 'The end', { origin: [0.5, 0] });
    const title = UI.text(this, W / 2, 84, 'Every failure helped you win.', { font: 'serif', size: 46, weight: '600', spacing: -1.2, origin: [0.5, 0] });
    const sub = UI.text(this, W / 2, 148, `${totalGhosts} ghosts across ${LEVELS.length} levels, from ${totalAttempts} attempts.`, { size: 15, color: C.muted, origin: [0.5, 0] });

    // table with hairline rows
    const x0 = W / 2 - 280, x1 = W / 2 + 280, cols = [x0, x0 + 44, x0 + 330, x0 + 430, x1];
    const rows = [];
    const head = this.add.container(0, 196);
    head.add([
      UI.overline(this, cols[0], 0, '#'), UI.overline(this, cols[1], 0, 'Level'),
      UI.overline(this, cols[2], 0, 'Ghosts'), UI.overline(this, cols[3], 0, 'Attempts'), UI.overline(this, cols[4], 0, 'Time', { origin: [1, 0] }),
    ]);
    rows.push(head);
    LEVELS.forEach((L, i) => {
      const s = stats[i], y = 220 + i * 28;
      const row = this.add.container(0, y);
      row.add(UI.rule(this, x0, 0, x1, C.lineSoft));
      row.add([
        UI.text(this, cols[0], 8, String(i + 1).padStart(2, '0'), { font: 'mono', size: 12, color: C.faint }),
        UI.text(this, cols[1], 6, L.name, { size: 13 }),
        UI.text(this, cols[2], 8, s ? String(s.ghosts) : '-', { font: 'mono', size: 12 }),
        UI.text(this, cols[3], 8, s ? String(s.attempts) : '-', { font: 'mono', size: 12, color: C.muted }),
        UI.text(this, cols[4], 8, s ? s.time.toFixed(2) + 's' : '-', { font: 'mono', size: 12, color: C.muted, origin: [1, 0] }),
      ]);
      rows.push(row);
    });

    const b1 = UI.button(this, W / 2 - 90, 488, 'Play again', { key: 'Space', w: 170 });
    const b2 = UI.button(this, W / 2 + 90, 488, 'Menu', { primary: false, key: 'Esc', w: 150 });
    const again = () => { Sfx.click(); this.scene.start('Title'); };
    b1.on('pointerup', again); b2.on('pointerup', again);
    UI.reveal(this, [over, title, sub], { stagger: 120 });
    UI.reveal(this, rows, { delay: 500, stagger: 50 });
    UI.reveal(this, [b1, b2], { delay: 1000 });
    Sfx.win();
    this.time.delayedCall(1000, () => {
      this.input.keyboard.on('keydown-SPACE', again);
      this.input.keyboard.on('keydown-ESC', again);
    });
    this.cameras.main.fadeIn(600, 20, 20, 19);
  }
}
