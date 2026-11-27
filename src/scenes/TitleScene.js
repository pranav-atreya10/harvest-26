// Title screen with a bouncing logo and a demo ball.
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    Textures.drawBackground(this, 960, [0x6ee7ff, 0xfff3b0]);
    const font = 'Arial Black, Arial, sans-serif';

    // ground strip
    this.add.image(480, 510, Textures.block(this, 'ground', 960, 60));

    // bouncing title letters
    const title = 'RUBBER COMEBACK';
    const colors = ['#ff5e5b', '#ff9f1c', '#ffd60a', '#2ec4b6', '#3a86ff', '#8338ec', '#ff006e'];
    const spacing = 50, startX = 480 - ((title.length - 1) * spacing) / 2;
    [...title].forEach((ch, i) => {
      if (ch === ' ') return;
      const t = this.add.text(startX + i * spacing, 120, ch, {
        fontFamily: font, fontSize: '66px', color: colors[i % colors.length], stroke: '#22223b', strokeThickness: 10,
      }).setOrigin(0.5, 1);
      this.tweens.add({
        targets: t, y: 92, duration: 420, yoyo: true, repeat: -1, ease: 'Quad.Out', delay: i * 70,
        onYoyo: () => t.setScale(1.08, 0.92), onRepeat: () => t.setScale(1),
      });
    });
    this.add.text(480, 150, 'Every fall makes you bouncier.', {
      fontFamily: font, fontSize: '22px', color: '#22223b',
    }).setOrigin(0.5);

    // demo ball bouncing on the ground with squash and stretch
    const ball = this.add.image(170, 300, 'ball').setScale(1.6).setOrigin(0.5, 1);
    this.tweens.chain({
      targets: ball, loop: -1,
      tweens: [
        { y: 480, scaleX: 1.45, scaleY: 1.8, duration: 420, ease: 'Quad.In' },
        { scaleX: 2.1, scaleY: 1.05, duration: 70, ease: 'Quad.Out' },
        { y: 300, scaleX: 1.45, scaleY: 1.8, duration: 420, ease: 'Quad.Out' },
        { scaleX: 1.6, scaleY: 1.6, duration: 80 },
      ],
    });

    // controls box
    const box = this.add.graphics();
    box.fillStyle(0xffffff, 0.75).fillRoundedRect(300, 200, 360, 160, 16);
    box.lineStyle(3, 0x22223b, 1).strokeRoundedRect(300, 200, 360, 160, 16);
    this.add.text(480, 280, [
      '← →  /  A D        roll',
      'SPACE  /  ↑  /  W    jump',
      'R                      pop & retry',
      'M                      mute',
    ].join('\n'), {
      fontFamily: 'Arial, sans-serif', fontSize: '19px', color: '#22223b', fontStyle: 'bold', lineSpacing: 8,
    }).setOrigin(0.5);

    const prompt = this.add.text(480, 410, 'Press SPACE to start', {
      fontFamily: font, fontSize: '30px', color: '#ff006e', stroke: '#ffffff', strokeThickness: 7,
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, scale: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.add.text(950, 530, 'Made for the "Bounce Back" game jam', {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 1).setAlpha(0.8);

    // ?level=N in the URL jumps straight to a level (handy for testing / judges)
    const param = parseInt(new URLSearchParams(window.location.search).get('level'), 10);
    const first = Number.isFinite(param) ? Phaser.Math.Clamp(param - 1, 0, LEVELS.length - 1) : 0;

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      Sfx.init();
      Sfx.boing(0.8);
      this.registry.set('totalDeaths', 0);
      this.registry.set('levelDeaths', []);
      this.cameras.main.fadeOut(250, 27, 19, 64);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { level: first }));
    };
    this.input.keyboard.on('keydown-SPACE', start);
    this.input.keyboard.on('keydown-ENTER', start);
    this.input.on('pointerdown', start);
  }
}
