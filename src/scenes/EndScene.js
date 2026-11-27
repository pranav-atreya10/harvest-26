// The ending screen: "You bounced back X times."
class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    UI.cleanupOnShutdown(this);
    const reg = this.registry;
    const total = reg.get('totalDeaths') || 0;
    const deaths = reg.get('levelDeaths') || [];
    const times = reg.get('levelTimes') || [];
    const stars = reg.get('levelStars') || [];
    const totalTime = times.reduce((a, b) => a + (b || 0), 0);
    const totalStars = stars.reduce((a, b) => a + (b || 0), 0);

    Textures.drawBackground(this, 960, THEMES.finale);
    this.add.particles(0, -20, 'dot', {
      x: { min: 0, max: 960 }, speedY: { min: 80, max: 220 }, speedX: { min: -40, max: 40 },
      lifespan: 4000, frequency: 35, scale: { min: 0.4, max: 0.9 },
      tint: [0xff006e, 0xffd60a, 0x2ec4b6, 0x8338ec, 0x3a86ff, 0xffffff],
    });

    const title = UI.text(this, 480, 66, 'YOU MADE IT!', 64, '#ffd60a');
    gsap.from(title, { scale: 0, angle: -15, duration: 0.8, ease: 'elastic.out(1, 0.5)' });

    // the big line, with the number counting up
    const line = UI.text(this, 480, 142, 'You bounced back 0 times.', 38, '#ffffff');
    const counter = { n: 0 };
    gsap.to(counter, {
      n: total, duration: Math.min(2.5, 0.4 + total * 0.05), delay: 0.6, ease: 'power2.out',
      onUpdate: () => line.setText(`You bounced back ${Math.round(counter.n)} time${Math.round(counter.n) === 1 ? '' : 's'}.`),
      onComplete: () => { Sfx.upgrade(); gsap.fromTo(line, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }); },
    });
    gsap.from(line, { alpha: 0, y: '+=20', duration: 0.5, delay: 0.4 });

    const sub = UI.text(this, 480, 190, `★ ${totalStars} / ${LEVELS.length * 3} stars    ·    ${formatTime(totalTime)} total`, 22, '#ffd60a');
    gsap.from(sub, { alpha: 0, duration: 0.5, delay: 1 });

    // per-level table
    const panel = this.add.container(480, 330);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.9).fillRoundedRect(-270, -100, 540, 214, 18);
    g.lineStyle(3, COLORS.ink, 1).strokeRoundedRect(-270, -100, 540, 214, 18);
    panel.add(g);
    const small = (x, y, str, color = '#2b2250', ox = 0) => this.add.text(x, y, str, {
      fontFamily: FONT, fontSize: '16px', color, fontStyle: '700',
    }).setOrigin(ox, 0.5);
    panel.add([small(-250, -82, 'LEVEL', '#7a6fa8'), small(60, -82, 'POPS', '#7a6fa8', 0.5), small(150, -82, 'STARS', '#7a6fa8', 0.5), small(250, -82, 'TIME', '#7a6fa8', 1)]);
    LEVELS.forEach((L, i) => {
      const y = -56 + i * 21;
      const row = [
        small(-250, y, `${i + 1}. ${L.name}`),
        small(60, y, deaths[i] === undefined ? '-' : `${deaths[i]}`, '#2b2250', 0.5),
        small(150, y, stars[i] === undefined ? '-' : '★'.repeat(stars[i]) + '☆'.repeat(3 - stars[i]), '#f4a20b', 0.5),
        small(250, y, times[i] === undefined ? '-' : formatTime(times[i]), '#2b2250', 1),
      ];
      panel.add(row);
      gsap.from(row, { alpha: 0, x: '-=20', duration: 0.3, delay: 1.2 + i * 0.07 });
    });
    gsap.from(g, { alpha: 0, duration: 0.4, delay: 1 });

    for (const [x, d, key] of [[90, 0, 'ball'], [870, 0.25, 'ball2']]) {
      const ball = this.add.image(x, 520, key).setOrigin(0.5, 1).setScale(0.8);
      gsap.to(ball, { y: 360, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: -1, delay: d });
    }

    const items = [
      ['PLAY AGAIN', 0xff5e5b, () => this.go('Game', { level: 0 }, true)],
      ['LEVELS', 0x8338ec, () => this.go('LevelSelect')],
    ];
    const buttons = items.map(([label, color, fn], i) => {
      const b = UI.button(this, 370 + i * 220, 490, label, 200, 56, color);
      b.press = () => { Sfx.click(); fn(); };
      return b;
    });
    gsap.from(buttons, { y: 620, duration: 0.5, ease: 'back.out(1.6)', stagger: 0.08, delay: 1.8 });
    this.time.delayedCall(1000, () => { this.menu = UI.menu(this, buttons, { columns: 2 }); });
    this.cameras.main.fadeIn(300, 43, 34, 80);
  }

  go(scene, data, reset) {
    if (this.leaving) return;
    this.leaving = true;
    if (reset) ['levelDeaths', 'levelTimes', 'levelStars'].forEach(k => this.registry.set(k, []));
    if (reset) this.registry.set('totalDeaths', 0);
    this.cameras.main.fadeOut(250, 43, 34, 80);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
