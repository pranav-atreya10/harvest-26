// Shown between levels.
class LevelCompleteScene extends Phaser.Scene {
  constructor() { super('LevelComplete'); }

  init(data) { this.data_ = data; }

  create() {
    const { level, deaths, bounceLevel } = this.data_;
    const L = LEVELS[level];
    Textures.drawBackground(this, 960, L.sky);
    const font = 'Arial Black, Arial, sans-serif';

    this.add.text(480, 120, 'LEVEL COMPLETE!', {
      fontFamily: font, fontSize: '56px', color: '#ffffff', stroke: '#22223b', strokeThickness: 10,
    }).setOrigin(0.5);
    this.add.text(480, 185, `${level + 1}. ${L.name}`, {
      fontFamily: font, fontSize: '24px', color: '#22223b',
    }).setOrigin(0.5);

    const line = deaths === 0 ? 'Flawless! Not a single pop.'
      : deaths === 1 ? 'Popped once, bounced back once.'
      : `Popped ${deaths} times. Bounced back ${deaths} times.`;
    this.add.text(480, 260, line, {
      fontFamily: 'Arial, sans-serif', fontSize: '26px', color: '#22223b', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(480, 300, `Finished at bounce level ${bounceLevel}/${Upgrades.MAX_LEVEL}`, {
      fontFamily: 'Arial, sans-serif', fontSize: '20px', color: '#3d3d5c',
    }).setOrigin(0.5);

    const isLast = level + 1 >= LEVELS.length;
    const prompt = this.add.text(480, 420, isLast ? 'Press SPACE for the finale' : 'Press SPACE for the next level', {
      fontFamily: font, fontSize: '24px', color: '#ff006e', stroke: '#ffffff', strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, scale: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const next = () => {
      if (isLast) this.scene.start('End');
      else this.scene.start('Game', { level: level + 1 });
    };
    // short delay so a held jump key doesn't skip the screen
    this.time.delayedCall(400, () => {
      this.input.keyboard.once('keydown-SPACE', next);
      this.input.once('pointerdown', next);
    });
  }
}
