// The ending screen.
class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    const total = this.registry.get('totalDeaths');
    const perLevel = this.registry.get('levelDeaths');
    Textures.drawBackground(this, 960, [0xffd166, 0xff8fab]);
    const font = 'Arial Black, Arial, sans-serif';

    this.add.text(480, 90, 'YOU MADE IT!', {
      fontFamily: font, fontSize: '60px', color: '#ffffff', stroke: '#22223b', strokeThickness: 10,
    }).setOrigin(0.5);
    this.add.text(480, 175, `You bounced back ${total} times.`, {
      fontFamily: font, fontSize: '34px', color: '#22223b',
    }).setOrigin(0.5);

    const rows = LEVELS.map((L, i) => `${i + 1}. ${L.name}`.padEnd(22, ' ') + `${perLevel[i] || 0}`.padStart(4, ' '));
    this.add.text(480, 330, rows.join('\n'), {
      fontFamily: 'Courier New, monospace', fontSize: '18px', color: '#22223b', fontStyle: 'bold',
      backgroundColor: 'rgba(255,255,255,0.55)', padding: { x: 18, y: 12 },
    }).setOrigin(0.5);

    // celebration: confetti rain + a ball bouncing with joy
    this.add.particles(0, -20, 'dot', {
      x: { min: 0, max: 960 }, speedY: { min: 80, max: 220 }, speedX: { min: -40, max: 40 },
      lifespan: 4000, frequency: 40, scale: { min: 0.4, max: 0.9 },
      tint: [0xff006e, 0xffd60a, 0x2ec4b6, 0x8338ec, 0x3a86ff, 0xffffff],
    }).setDepth(-1);
    for (const [x, d] of [[120, 0], [840, 250]]) {
      const ball = this.add.image(x, 440, 'ball').setScale(1.6).setOrigin(0.5, 1);
      this.tweens.add({ targets: ball, y: 300, duration: 450, yoyo: true, repeat: -1, ease: 'Quad.Out', delay: d });
    }
    Sfx.win();

    const prompt = this.add.text(480, 495, 'Press SPACE to play again', {
      fontFamily: font, fontSize: '22px', color: '#ff006e', stroke: '#ffffff', strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, scale: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.time.delayedCall(600, () => {
      const again = () => { Sfx.click(); this.scene.start('Title'); };
      this.input.keyboard.once('keydown-SPACE', again);
      this.input.once('pointerdown', again);
    });
  }
}
