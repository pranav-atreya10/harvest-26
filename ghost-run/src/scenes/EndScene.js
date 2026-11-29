// The ending: every ghost you ever made comes back for a bow.
class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    const W = 960, H = 544;
    const stats = this.registry.get('stats') || [];
    const totalGhosts = stats.reduce((n, s) => n + (s ? s.ghosts : 0), 0);
    const totalAttempts = stats.reduce((n, s) => n + (s ? s.attempts : 0), 0);
    this.add.graphics().fillGradientStyle(PAL.bg2, PAL.bg2, PAL.bg, PAL.bg, 1).fillRect(0, 0, W, H);

    // a sky full of your ghosts, drifting upward
    const count = Math.max(12, Math.min(60, totalAttempts * 3));
    for (let i = 0; i < count; i++) {
      const color = GHOST_COLORS[i % GHOST_COLORS.length];
      const x = (i * 157) % W, y = H + 40 + (i * 37) % 300;
      const glow = this.add.image(x, y, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
      const body = this.add.image(x, y + 15, 'body').setOrigin(0.5, 1).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45);
      const eyes = this.add.image(x, y + 15, 'eyes').setOrigin(0.5, 1).setAlpha(0.5);
      this.tweens.add({ targets: [glow, body, eyes], y: '-=' + (H + 160), duration: 7000 + (i % 7) * 900, repeat: -1, delay: (i % 11) * 500 });
      this.tweens.add({ targets: [glow, body, eyes], x: '+=24', duration: 1500 + (i % 5) * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const msg = this.add.text(W / 2, 150, 'Every failure helped you win.', {
      fontFamily: FONT, fontSize: '50px', color: '#ffffff', fontStyle: '700',
    }).setOrigin(0.5).setShadow(0, 0, '#ff4fd8', 22, true, true).setAlpha(0);
    this.tweens.add({ targets: msg, alpha: 1, duration: 1400 });
    const line2 = this.add.text(W / 2, 225, `${totalGhosts} ghosts helped you across ${LEVELS.length} levels  ·  ${totalAttempts} attempts`, {
      fontFamily: FONT, fontSize: '22px', color: '#7dffb2', fontStyle: '700',
    }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: line2, alpha: 1, delay: 1000, duration: 900 });

    const rows = LEVELS.map((L, i) => {
      const s = stats[i];
      return `${String(i + 1).padStart(2)}. ${L.name.padEnd(16)} ${s ? `${s.ghosts} ghost${s.ghosts === 1 ? ' ' : 's'}  ${s.attempts} tries` : '-'}`;
    });
    const table = this.add.text(W / 2, 360, rows.join('\n'), {
      fontFamily: 'Courier New, monospace', fontSize: '16px', color: '#cfc8ff', fontStyle: 'bold',
      backgroundColor: 'rgba(5,4,13,0.65)', padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: table, alpha: 1, delay: 1600, duration: 800 });

    const prompt = this.add.text(W / 2, 505, 'Press SPACE to play again', {
      fontFamily: FONT, fontSize: '22px', color: '#7dffb2', fontStyle: '700',
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.4, duration: 650, yoyo: true, repeat: -1 });
    Sfx.win();
    this.time.delayedCall(1200, () => {
      const again = () => { Sfx.click(); this.scene.start('Title'); };
      this.input.keyboard.on('keydown-SPACE', again);
      this.input.on('pointerdown', again);
    });
    this.cameras.main.fadeIn(600, 5, 4, 13);
  }
}
