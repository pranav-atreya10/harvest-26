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

    const prompt = this.add.text(480, 495, 'Press SPACE to play again', {
      fontFamily: font, fontSize: '22px', color: '#ff006e', stroke: '#ffffff', strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, scale: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.time.delayedCall(600, () => {
      this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Title'));
      this.input.once('pointerdown', () => this.scene.start('Title'));
    });
  }
}
