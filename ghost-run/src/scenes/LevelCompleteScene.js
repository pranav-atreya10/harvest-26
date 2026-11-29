// After each level: how many ghosts you used.
class LevelCompleteScene extends Phaser.Scene {
  constructor() { super('LevelComplete'); }
  init(data) { this.r = data; }

  create() {
    this.leaving = false;
    const W = 960, r = this.r, last = r.level + 1 >= LEVELS.length;
    this.add.graphics().fillGradientStyle(PAL.bg2, PAL.bg2, PAL.bg, PAL.bg, 1).fillRect(0, 0, W, 544);
    const title = this.add.text(W / 2, 110, 'LEVEL COMPLETE', {
      fontFamily: FONT, fontSize: '64px', color: '#7dffb2', fontStyle: '700',
    }).setOrigin(0.5).setShadow(0, 0, '#7dffb2', 20, true, true).setScale(0.3);
    this.tweens.add({ targets: title, scale: 1, duration: 500, ease: 'Back.Out' });
    this.add.text(W / 2, 172, `${r.level + 1}. ${LEVELS[r.level].name}`, {
      fontFamily: FONT, fontSize: '24px', color: '#a59cf0', fontStyle: '500',
    }).setOrigin(0.5);

    // the ghosts you used, popping in one by one
    const big = this.add.text(W / 2, 250, `Ghosts used: ${r.ghosts}`, {
      fontFamily: FONT, fontSize: '40px', color: '#ffffff', fontStyle: '700',
    }).setOrigin(0.5).setShadow(0, 0, '#3cf2ff', 14, true, true);
    const n = Math.max(1, r.ghosts);
    for (let i = 0; i < r.ghosts; i++) {
      const x = W / 2 - (n - 1) * 30 + i * 60, color = GHOST_COLORS[i % GHOST_COLORS.length];
      const glow = this.add.image(x, 315, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      const body = this.add.image(x, 330, 'body').setOrigin(0.5, 1).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.add.image(x, 330, 'eyes').setOrigin(0.5, 1).setAlpha(0).setName('e' + i);
      this.time.delayedCall(400 + i * 220, () => {
        Sfx.tick();
        [glow, body, this.children.getByName('e' + i)].forEach(o => this.tweens.add({ targets: o, alpha: o === glow ? 0.9 : 0.7, y: o.y - 10, duration: 300, ease: 'Back.Out' }));
      });
    }
    if (r.ghosts === 0) this.add.text(W / 2, 315, '(no ghosts needed!)', { fontFamily: FONT, fontSize: '18px', color: '#8f86d0' }).setOrigin(0.5);

    this.add.text(W / 2, 380, `Attempts: ${r.attempts}     Final run: ${r.time.toFixed(2)}s`, {
      fontFamily: FONT, fontSize: '20px', color: '#cfc8ff', fontStyle: '500',
    }).setOrigin(0.5);
    const prompt = this.add.text(W / 2, 460, last ? 'Press SPACE for the ending' : 'Press SPACE for the next level', {
      fontFamily: FONT, fontSize: '24px', color: '#7dffb2', fontStyle: '700',
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.4, duration: 650, yoyo: true, repeat: -1 });
    this.add.text(W / 2, 500, 'R: replay this level    ESC: menu', { fontFamily: FONT, fontSize: '14px', color: '#7d74b8' }).setOrigin(0.5);

    const go = (scene, data) => {
      if (this.leaving) return;
      this.leaving = true;
      Sfx.click();
      this.cameras.main.fadeOut(250, 5, 4, 13);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
    };
    this.time.delayedCall(500, () => {
      const kb = this.input.keyboard;
      kb.on('keydown-SPACE', () => last ? go('End') : go('Game', { level: r.level + 1 }));
      kb.on('keydown-ENTER', () => last ? go('End') : go('Game', { level: r.level + 1 }));
      kb.on('keydown-R', () => go('Game', { level: r.level }));
      kb.on('keydown-ESC', () => go('Title'));
      this.input.on('pointerdown', () => last ? go('End') : go('Game', { level: r.level + 1 }));
    });
    this.cameras.main.fadeIn(300, 5, 4, 13);
  }
}
