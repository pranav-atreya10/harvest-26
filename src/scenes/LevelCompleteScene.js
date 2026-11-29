// Shown after each level: stars, time, pops, and what to do next.
class LevelCompleteScene extends Phaser.Scene {
  constructor() { super('LevelComplete'); }

  init(data) { this.result = data; }

  create() {
    UI.cleanupOnShutdown(this);
    const r = this.result;
    const L = LEVELS[r.level];
    const isLast = r.level + 1 >= LEVELS.length;
    Textures.drawBackground(this, 960, THEMES[L.theme]);
    this.add.rectangle(480, 270, 960, 540, COLORS.ink, 0.25);

    // card
    const card = this.add.container(480, 285);
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-300, -205, 600, 430, 28);
    g.fillStyle(0xffffff, 1).fillRoundedRect(-296, -213, 592, 422, 26);
    g.lineStyle(4, COLORS.ink, 1).strokeRoundedRect(-296, -213, 592, 422, 26);
    card.add(g);
    gsap.from(card, { y: 700, duration: 0.6, ease: 'back.out(1.4)' });

    const title = UI.text(this, 480, 92, 'LEVEL CLEAR!', 56, '#ffd60a');
    gsap.from(title, { scale: 0, duration: 0.6, delay: 0.25, ease: 'back.out(3)' });
    card.add(this.add.text(0, -148, `${r.level + 1}. ${L.name}`, {
      fontFamily: FONT, fontSize: '24px', color: '#7a6fa8', fontStyle: '700',
    }).setOrigin(0.5));

    // stars pop in one by one
    for (let i = 0; i < r.starsTotal; i++) {
      const got = i < r.stars;
      const s = this.add.image(-90 + i * 90, -80 + (i === 1 ? -14 : 0), got ? 'starBig' : 'starEmptyBig');
      card.add(s);
      gsap.from(s, {
        scale: 0, angle: -180, duration: 0.5, ease: 'back.out(2.5)', delay: 0.7 + i * 0.25,
        onStart: () => got && Sfx.starSlot(i),
      });
    }

    // stats
    const rec = Save.level(r.level);
    const rows = [
      ['TIME', formatTime(r.time) + (r.newBest ? '  NEW BEST!' : ''), r.newBest ? '#ff006e' : '#2b2250'],
      ['BEST', formatTime(rec ? rec.time : r.time), '#2b2250'],
      ['POPS', r.deaths === 0 ? '0  - flawless!' : `${r.deaths}  (bounced back ${r.deaths}x)`, '#2b2250'],
      ['BOUNCE LV', `${r.bounceLevel} / ${Upgrades.MAX_LEVEL}`, '#2b2250'],
    ];
    rows.forEach(([k, v, color], i) => {
      const y = 0 + i * 34;
      const kt = this.add.text(-220, y, k, { fontFamily: FONT, fontSize: '20px', color: '#7a6fa8', fontStyle: '700' }).setOrigin(0, 0.5);
      const vt = this.add.text(220, y, v, { fontFamily: FONT, fontSize: '22px', color, fontStyle: '700' }).setOrigin(1, 0.5);
      card.add([kt, vt]);
      gsap.from([kt, vt], { alpha: 0, x: '+=30', duration: 0.35, delay: 1.3 + i * 0.1 });
    });

    // buttons
    const items = [
      [isLast ? 'FINISH!' : 'NEXT ▶', 0xff5e5b, () => isLast ? this.go('End') : this.go('Game', { level: r.level + 1 })],
      ['RETRY', 0x2ec4b6, () => this.go('Game', { level: r.level })],
      ['LEVELS', 0x8338ec, () => this.go('LevelSelect')],
    ];
    const buttons = items.map(([label, color, fn], i) => {
      const b = UI.button(this, 300 + i * 180, 462, label, 160, 54, color);
      b.press = () => { Sfx.click(); fn(); };
      return b;
    });
    gsap.from(buttons, { y: 600, duration: 0.5, ease: 'back.out(1.6)', stagger: 0.07, delay: 1.5 });
    // short delay so a held jump key doesn't skip the screen
    this.time.delayedCall(700, () => { this.menu = UI.menu(this, buttons, { columns: 3 }); });

    // confetti from both bottom corners
    const confetti = (x, angle) => this.add.particles(0, 0, 'dot', {
      emitting: false, speed: { min: 350, max: 750 }, angle, lifespan: 2400, gravityY: 600,
      scale: { start: 0.9, end: 0.3 }, tint: [0xff006e, 0xffd60a, 0x2ec4b6, 0x8338ec, 0x3a86ff],
    });
    const left = confetti(30, { min: 285, max: 315 }), right = confetti(930, { min: 225, max: 255 });
    this.time.delayedCall(300, () => { left.explode(45, 30, 540); right.explode(45, 930, 540); });

    this.cameras.main.fadeIn(250, 43, 34, 80);
  }

  go(scene, data) {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(250, 43, 34, 80);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
