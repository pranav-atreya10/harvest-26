// HUD that sits on top of the game: deaths, stars, level name + timer, bounce meter, pause menu.
class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  init(data) { this.game_ = data.game; }

  create() {
    const g = this.game_;
    UI.cleanupOnShutdown(this);

    // --- panels ---
    const panels = this.add.graphics();
    const panel = (x, y, w, h) => {
      panels.fillStyle(COLORS.ink, 0.35).fillRoundedRect(x, y + 4, w, h, 14);
      panels.fillStyle(0xffffff, 0.92).fillRoundedRect(x, y, w, h, 14);
      panels.lineStyle(3, COLORS.ink, 1).strokeRoundedRect(x, y, w, h, 14);
    };
    panel(12, 10, 214, 70);
    panel(316, 10, 328, 58);
    panel(658, 10, 290, 78);

    // --- deaths ---
    this.add.image(42, 45, 'ballPopped').setScale(1.15);
    this.deathText = this.add.text(70, 22, '', { fontFamily: FONT, fontSize: '30px', color: '#2b2250', fontStyle: '700' });
    this.levelDeathText = this.add.text(72, 56, '', { fontFamily: FONT, fontSize: '14px', color: '#7a6fa8', fontStyle: '500' });

    // --- stars collected this level ---
    this.starIcons = g.starsGot.map((_, i) => this.add.image(150 + i * 25, 36, 'starEmptySmall').setScale(1.05));
    this.events.on('shutdown', () => g.events.off('star', this.onStar, this));
    g.events.on('star', this.onStar, this);

    // --- level name + timer ---
    this.add.text(480, 18, `${g.levelIndex + 1}. ${g.level.name.toUpperCase()}`, {
      fontFamily: FONT, fontSize: '19px', color: '#2b2250', fontStyle: '700',
    }).setOrigin(0.5, 0);
    this.timerText = this.add.text(480, 42, '0:00.00', {
      fontFamily: FONT, fontSize: '17px', color: '#ff5e5b', fontStyle: '700',
    }).setOrigin(0.5, 0);

    // --- bounce meter ---
    this.meterLabel = this.add.text(674, 16, '', { fontFamily: FONT, fontSize: '17px', color: '#2b2250', fontStyle: '700' });
    this.meterGfx = this.add.graphics();
    this.statText = this.add.text(674, 64, '', { fontFamily: FONT, fontSize: '13px', color: '#7a6fa8', fontStyle: '700' });

    this.helpText = this.add.text(14, 530, '', {
      fontFamily: FONT, fontSize: '14px', color: '#ffffff', fontStyle: '700', stroke: '#2b2250', strokeThickness: 4,
    }).setOrigin(0, 1).setAlpha(0.9);

    g.events.on('death', this.onDeath, this);
    g.events.on('respawn', this.onRespawn, this);
    this.events.on('shutdown', () => { g.events.off('death', this.onDeath, this); g.events.off('respawn', this.onRespawn, this); });

    this.refresh();
    this.showBanner();

    // pause
    const pause = () => this.togglePause();
    this.input.keyboard.on('keydown-ESC', pause);
    this.input.keyboard.on('keydown-P', pause);
  }

  refresh() {
    const g = this.game_;
    this.deathText.setText(`${this.registry.get('totalDeaths')}`);
    this.levelDeathText.setText(`pops this level: ${g.levelDeaths}`);
    const max = Upgrades.MAX_LEVEL, lvl = g.bounceLevel;
    this.meterLabel.setText(lvl >= max ? `BOUNCE  LV ${lvl}/${max}  MAX!` : `BOUNCE  LV ${lvl}/${max}`);
    const m = this.meterGfx.clear();
    for (let i = 0; i < max; i++) {
      const x = 674 + i * 33, y = 40;
      m.fillStyle(COLORS.ink, 1).fillRoundedRect(x, y, 29, 18, 7);
      m.fillStyle(0xe4e0f5, 1).fillRoundedRect(x + 2, y + 2, 25, 14, 5);
      if (i < lvl) {
        m.fillStyle(Upgrades.color(i + 1), 1).fillRoundedRect(x + 2, y + 2, 25, 14, 5);
        m.fillStyle(0xffffff, 0.5).fillRoundedRect(x + 5, y + 4, 19, 4, 2);
      }
    }
    this.statText.setText(Upgrades.summary(lvl));
    this.helpText.setText(`R: pop & retry    M: ${Sfx.isMuted() ? 'unmute' : 'mute'}    ESC: pause`);
  }

  bump(target, to = 1.4) {
    gsap.fromTo(target, { scale: to }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' });
  }

  onStar(i) {
    const icon = this.starIcons[i];
    icon.setTexture('starSmall');
    gsap.fromTo(icon, { scale: 2.6, angle: -90 }, { scale: 1.05, angle: 0, duration: 0.6, ease: 'back.out(2.5)' });
  }

  onDeath() { this.refresh(); this.bump(this.deathText, 1.6); }

  onRespawn(leveledUp) {
    this.refresh();
    if (leveledUp) {
      this.bump(this.meterLabel, 1.25);
      gsap.fromTo(this.meterGfx, { alpha: 0.3 }, { alpha: 1, duration: 0.4, repeat: 2, yoyo: true });
    }
  }

  showBanner() {
    const g = this.game_;
    const num = UI.text(this, 480, 205, `LEVEL ${g.levelIndex + 1}`, 28, '#ffd60a');
    const name = UI.text(this, 480, 255, g.level.name, 58, '#ffffff');
    const tl = gsap.timeline({ onComplete: () => { num.destroy(); name.destroy(); } });
    tl.from([num, name], { y: '-=60', alpha: 0, scale: 0.4, duration: 0.55, ease: 'back.out(2.5)', stagger: 0.08 })
      .to([num, name], { y: '-=30', alpha: 0, duration: 0.4, ease: 'power2.in', stagger: 0.05 }, '+=0.9');
  }

  update() {
    const g = this.game_;
    if (g.sys.isActive() || g.sys.isPaused()) this.timerText.setText(formatTime(g.elapsed));
    if (this.mutedShown !== Sfx.isMuted()) { this.mutedShown = Sfx.isMuted(); this.refresh(); }
  }

  // ---------- pause menu ----------
  togglePause() {
    const g = this.game_;
    if (g.finished) return;
    if (this.pauseLayer) return this.closePause();
    this.scene.pause('Game');
    Sfx.click();
    const layer = this.add.container(0, 0);
    const dim = this.add.rectangle(480, 270, 960, 540, COLORS.ink, 0.6);
    const title = UI.text(this, 480, 150, 'PAUSED', 56, '#ffffff');
    const items = [
      ['RESUME', () => this.closePause()],
      ['RESTART LEVEL', () => { this.closePause(); g.scene.restart({ level: g.levelIndex }); }],
      ['LEVEL SELECT', () => { this.closePause(); g.scene.start('LevelSelect'); }],
    ];
    const buttons = items.map(([label, fn], i) => {
      const b = UI.button(this, 480, 250 + i * 80, label, 300, 60, [0x2ec4b6, 0xff9f1c, 0x8338ec][i]);
      b.press = () => { Sfx.click(); fn(); };
      return b;
    });
    layer.add([dim, title, ...buttons]);
    gsap.from(dim, { alpha: 0, duration: 0.2 });
    gsap.from([title, ...buttons], { y: '+=40', alpha: 0, duration: 0.35, stagger: 0.05, ease: 'back.out(2)' });
    this.pauseLayer = layer;
    this.pauseMenu = UI.menu(this, buttons);
  }

  closePause() {
    if (!this.pauseLayer) return;
    this.pauseMenu.destroy();
    gsap.killTweensOf(this.pauseLayer.list);
    this.pauseLayer.destroy();
    this.pauseLayer = null;
    if (this.game_.sys.isPaused()) this.scene.resume('Game');
  }
}
