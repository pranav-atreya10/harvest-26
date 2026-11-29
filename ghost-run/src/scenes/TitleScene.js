// Title screen: glowing logo, ghosts drifting by, and a level picker.
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.leaving = false;
    const W = 960, H = 544;
    const bg = this.add.graphics();
    bg.fillGradientStyle(PAL.bg2, PAL.bg2, PAL.bg, PAL.bg, 1).fillRect(0, 0, W, H);
    this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: W }, y: { min: 0, max: H }, speedY: { min: -14, max: -4 }, lifespan: 6000, frequency: 90,
      scale: { min: 0.2, max: 0.6 }, alpha: { start: 0, end: 0.5 }, tint: [0x6c5cff, 0x3cf2ff, 0xff4fd8], blendMode: 'ADD',
    });

    // a little floor with a parade of ghosts running across it (each one a "past attempt")
    const floorY = 430;
    const floor = this.add.graphics();
    floor.fillStyle(PAL.wall, 1).fillRect(0, floorY, W, H - floorY);
    floor.lineStyle(2, PAL.edge, 1).lineBetween(0, floorY, W, floorY);
    const parade = [PAL.player, ...GHOST_COLORS];
    parade.forEach((color, i) => {
      const isGhost = i > 0;
      const glow = this.add.image(0, 0, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(isGhost ? 0.8 : 0.5);
      const body = this.add.image(0, 0, 'body').setOrigin(0.5, 1).setTint(color).setAlpha(isGhost ? 0.55 : 1);
      if (isGhost) body.setBlendMode(Phaser.BlendModes.ADD);
      const eyes = this.add.image(0, 0, 'eyes').setOrigin(0.5, 1).setAlpha(isGhost ? 0.6 : 1);
      const state = { x: -60 - i * 70, hop: 0 };
      this.tweens.add({ targets: state, x: W + 60, duration: 5200, repeat: -1, delay: i * 380 });
      this.tweens.add({ targets: state, hop: 1, duration: 330, yoyo: true, repeat: -1, ease: 'Quad.Out', delay: i * 120 });
      this.events.on('update', () => {
        const y = floorY - state.hop * 46;
        const sq = state.hop < 0.15 ? 0.2 * (1 - state.hop / 0.15) : 0;
        body.setPosition(state.x, y).setScale(1 + sq, 1 - sq);
        eyes.setPosition(state.x + 2, y).setScale(1 + sq, 1 - sq);
        glow.setPosition(state.x, y - 15);
      });
    });

    // logo
    const title = this.add.text(W / 2, 120, 'GHOST RUN', {
      fontFamily: FONT, fontSize: '96px', color: '#ffffff', fontStyle: '700',
    }).setOrigin(0.5).setShadow(0, 0, '#3cf2ff', 24, true, true);
    this.tweens.add({ targets: title, scale: 1.04, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(W / 2, 190, 'Every failure becomes a helper.', {
      fontFamily: FONT, fontSize: '24px', color: '#ff8fe8', fontStyle: '500',
    }).setOrigin(0.5).setShadow(0, 0, '#ff4fd8', 12, true, true);

    // level picker
    this.level = Progress.unlocked - 1;
    this.pick = this.add.text(W / 2, 268, '', { fontFamily: FONT, fontSize: '30px', color: '#ffffff', fontStyle: '700' }).setOrigin(0.5);
    this.pickName = this.add.text(W / 2, 302, '', { fontFamily: FONT, fontSize: '18px', color: '#a59cf0', fontStyle: '500' }).setOrigin(0.5);
    const start = this.add.text(W / 2, 352, 'Press SPACE to start', {
      fontFamily: FONT, fontSize: '24px', color: '#7dffb2', fontStyle: '700',
    }).setOrigin(0.5).setShadow(0, 0, '#7dffb2', 10, true, true);
    this.tweens.add({ targets: start, alpha: 0.4, duration: 650, yoyo: true, repeat: -1 });
    this.add.text(W / 2, 395, 'Arrows/WASD move  ·  SPACE jump  ·  R restart (makes a ghost)  ·  C clear ghosts', {
      fontFamily: FONT, fontSize: '14px', color: '#8f86d0', fontStyle: '500',
    }).setOrigin(0.5);
    this.refreshPick();

    const kb = this.input.keyboard;
    const move = (d) => { this.level = clamp(this.level + d, 0, Progress.unlocked - 1); Sfx.tick(); this.refreshPick(); };
    kb.on('keydown-LEFT', () => move(-1)); kb.on('keydown-A', () => move(-1));
    kb.on('keydown-RIGHT', () => move(1)); kb.on('keydown-D', () => move(1));
    const go = () => {
      if (this.leaving) return;
      this.leaving = true;
      Sfx.init(); Sfx.whoosh();
      this.registry.set('stats', []);
      this.cameras.main.fadeOut(300, 5, 4, 13);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { level: this.level }));
    };
    kb.on('keydown-SPACE', go); kb.on('keydown-ENTER', go);
    this.input.on('pointerdown', go);
    this.cameras.main.fadeIn(400, 5, 4, 13);
  }

  refreshPick() {
    const n = Progress.unlocked;
    const left = this.level > 0 ? '◀  ' : '    ', right = this.level < n - 1 ? '  ▶' : '    ';
    this.pick.setText(`${left}LEVEL ${this.level + 1}${right}`);
    this.pickName.setText(`${LEVELS[this.level].name}   (${n}/${LEVELS.length} unlocked)`);
  }
}
