// Title screen: bouncing logo, a happy ball, and the main menu.
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    UI.cleanupOnShutdown(this);
    Textures.drawBackground(this, 960, THEMES.meadow);
    this.add.image(480, 520, Textures.block(this, 'ground', 1000, 60, THEMES.meadow));

    // logo: each letter drops in and bounces, then keeps bobbing
    const colors = ['#ff5e5b', '#ff9f1c', '#ffd60a', '#2ec4b6', '#3a86ff', '#8338ec', '#ff006e'];
    const words = [['RUBBER', 92], ['COMEBACK', 162]];
    let k = 0;
    const letters = [];
    for (const [word, y] of words) {
      const size = word === 'RUBBER' ? 70 : 82, spacing = size * 0.72;
      const x0 = 480 - ((word.length - 1) * spacing) / 2;
      [...word].forEach((ch, i) => {
        const t = UI.text(this, x0 + i * spacing, y, ch, size, colors[k++ % colors.length]);
        t.setAngle(((i % 2) * 2 - 1) * 4);
        letters.push(t);
      });
    }
    gsap.from(letters, { y: -120, duration: 0.9, ease: 'bounce.out', stagger: 0.05 });
    letters.forEach((t, i) => {
      gsap.to(t, { y: '-=8', duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.2 + i * 0.08 });
    });

    const tag = UI.text(this, 480, 218, 'Every fall makes you bouncier.', 24, '#2b2250', { stroke: '#ffffff', strokeThickness: 6 });
    tag.setShadow(0, 0, '#000', 0);
    gsap.from(tag, { alpha: 0, y: '+=20', duration: 0.6, delay: 0.9 });

    // the hero ball bouncing with squash and stretch
    const ball = this.add.image(150, 490, 'ball').setOrigin(0.5, 1);
    const shadow = this.add.ellipse(150, 492, 70, 14, COLORS.ink, 0.25);
    const bounce = gsap.timeline({ repeat: -1 });
    bounce.to(ball, { y: 300, scaleX: 0.85, scaleY: 1.15, duration: 0.45, ease: 'power2.out' })
          .to(ball, { y: 490, scaleX: 1, scaleY: 1, duration: 0.45, ease: 'power2.in' })
          .to(ball, { scaleX: 1.3, scaleY: 0.7, duration: 0.08, ease: 'power1.out', yoyo: true, repeat: 1 });
    gsap.to(shadow, { scaleX: 0.5, alpha: 0.1, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: -1, repeatDelay: 0.16 });
    // a second ball on the right
    const ball2 = this.add.image(820, 490, 'ball2').setOrigin(0.5, 1).setScale(0.6);
    gsap.to(ball2, { y: 380, duration: 0.38, ease: 'power2.out', yoyo: true, repeat: -1, delay: 0.3 });

    // menu
    const save = Save.data;
    const hasProgress = Object.keys(save.levels).length > 0;
    const items = [
      [hasProgress ? 'CONTINUE' : 'PLAY', 0xff5e5b, () => this.go('Game', { level: Math.min(save.unlocked, LEVELS.length) - 1 })],
      ['LEVELS', 0x2ec4b6, () => this.go('LevelSelect')],
    ];
    const buttons = items.map(([label, color, fn], i) => {
      const b = UI.button(this, 480, 300 + i * 82, label, 280, 64, color);
      b.press = () => { Sfx.boing(0.7); fn(); };
      return b;
    });
    gsap.from(buttons, { scale: 0, duration: 0.6, ease: 'back.out(2)', stagger: 0.1, delay: 0.8 });
    this.menu = UI.menu(this, buttons);

    const stars = Save.totalStars();
    if (stars > 0) {
      this.add.image(870, 28, 'starSmall').setScale(1.3);
      UI.text(this, 912, 28, `${stars}/${LEVELS.length * 3}`, 20, '#ffffff');
    }
    UI.text(this, 480, 465, 'ARROWS / WASD move   ·   SPACE jump   ·   R pop   ·   M mute', 16, '#ffffff');
    this.add.text(950, 532, 'Made for the "Bounce Back" game jam', {
      fontFamily: FONT, fontSize: '13px', color: '#2b2250', fontStyle: '500',
    }).setOrigin(1, 1).setAlpha(0.7);

    this.cameras.main.fadeIn(300, 43, 34, 80);
  }

  go(scene, data) {
    if (this.leaving) return;
    this.leaving = true;
    this.registry.set('totalDeaths', 0);
    this.registry.set('levelDeaths', []);
    this.registry.set('levelTimes', []);
    this.registry.set('levelStars', []);
    this.cameras.main.fadeOut(250, 43, 34, 80);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
