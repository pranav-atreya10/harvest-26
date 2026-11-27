class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    Textures.drawBackground(this, 960, [0x6ee7ff, 0xfff3b0]);
    this.add.text(480, 180, 'RUBBER COMEBACK', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '64px', color: '#ff5e5b',
      stroke: '#22223b', strokeThickness: 10,
    }).setOrigin(0.5);
    this.add.text(480, 330, 'Press SPACE to start', {
      fontFamily: 'Arial, sans-serif', fontSize: '28px', color: '#22223b',
    }).setOrigin(0.5);

    const start = () => {
      this.registry.set('totalDeaths', 0);
      this.registry.set('levelDeaths', []);
      this.scene.start('Game', { level: 0 });
    };
    this.input.keyboard.once('keydown-SPACE', start);
    this.input.once('pointerdown', start);
  }
}
