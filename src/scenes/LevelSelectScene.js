// Pick a level. Shows stars and best time for each; locked levels open as you beat the one before.
class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelect'); }

  create() {
    UI.cleanupOnShutdown(this);
    Textures.drawBackground(this, 960, THEMES.dream);
    const title = UI.text(this, 480, 56, 'PICK A LEVEL', 48, '#ffffff');
    gsap.from(title, { y: -60, duration: 0.6, ease: 'back.out(2)' });

    const cards = LEVELS.map((L, i) => this.card(L, i, 150 + (i % 4) * 220, 205 + Math.floor(i / 4) * 175));
    gsap.from(cards, { scale: 0, angle: -10, duration: 0.5, ease: 'back.out(2)', stagger: 0.05 });
    const firstOpen = Math.min(Save.data.unlocked, LEVELS.length) - 1;
    this.menu = UI.menu(this, cards, { columns: 4, start: firstOpen });

    const back = UI.button(this, 110, 500, '◀ BACK', 170, 48, 0x8338ec);
    back.on('pointerup', () => this.leave('Title'));
    this.input.keyboard.on('keydown-ESC', () => this.leave('Title'));
    UI.text(this, 600, 500, `★ ${Save.totalStars()} / ${LEVELS.length * 3} stars collected`, 22, '#ffffff');

    this.cameras.main.fadeIn(250, 43, 34, 80);
  }

  card(L, i, x, y) {
    const w = 196, h = 150;
    const theme = THEMES[L.theme] || THEMES.meadow;
    const open = Save.isUnlocked(i);
    const rec = Save.level(i);
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const draw = (sel) => {
      g.clear();
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 18);
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
      g.fillGradientStyle(theme.sky[0], theme.sky[0], theme.sky[1], theme.sky[1], 1);
      g.fillRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 14);
      g.fillStyle(theme.ground, 1).fillRoundedRect(-w / 2 + 4, h / 2 - 34, w - 8, 30, { tl: 0, tr: 0, bl: 14, br: 14 });
      g.fillStyle(theme.grass, 1).fillRect(-w / 2 + 4, h / 2 - 36, w - 8, 7);
      if (sel) g.lineStyle(6, 0xffd60a, 1).strokeRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 20);
      if (!open) g.fillStyle(COLORS.ink, 0.55).fillRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 14);
    };
    draw(false);
    const items = [g];
    items.push(UI.text(this, 0, -40, `${i + 1}`, 40, '#ffffff'));
    items.push(UI.text(this, 0, 2, L.name, 19, '#ffffff'));
    if (open) {
      const got = rec ? rec.stars : 0;
      for (let s = 0; s < 3; s++) items.push(this.add.image(-26 + s * 26, 34, s < got ? 'starSmall' : 'starEmptySmall'));
      items.push(this.add.text(0, 57, rec ? `best ${formatTime(rec.time)}` : 'not beaten yet', {
        fontFamily: FONT, fontSize: '13px', color: '#ffffff', fontStyle: '700', stroke: '#2b2250', strokeThickness: 3,
      }).setOrigin(0.5));
    } else {
      items.push(this.add.image(0, 40, 'lock'));
    }
    c.add(items);
    c.setSize(w, h).setInteractive({ useHandCursor: open });
    c.setSelected = (sel) => {
      if (c.selected === sel) return;
      c.selected = sel;
      draw(sel);
      gsap.to(c, { scale: sel ? 1.08 : 1, duration: 0.3, ease: 'back.out(3)' });
    };
    c.press = () => {
      if (!open) {
        Sfx.death();
        gsap.fromTo(c, { x: x - 8 }, { x, duration: 0.4, ease: 'elastic.out(1.5, 0.3)' });
        return;
      }
      Sfx.boing(0.7);
      this.registry.set('totalDeaths', 0);
      this.registry.set('levelDeaths', []);
      this.registry.set('levelTimes', []);
      this.registry.set('levelStars', []);
      this.leave('Game', { level: i });
    };
    return c;
  }

  leave(scene, data) {
    if (this.leaving) return;
    this.leaving = true;
    Sfx.click();
    this.cameras.main.fadeOut(250, 43, 34, 80);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
