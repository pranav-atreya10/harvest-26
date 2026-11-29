const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 544,
  backgroundColor: '#141413',
  fps: { target: 60, smoothStep: false }, // real time even if the frame rate drops
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, GameScene, LevelCompleteScene, EndScene],
};
const fontsReady = document.fonts && document.fonts.load
  ? Promise.all(['500 20px Poppins', '600 20px Poppins', '500 20px Lora', '600 20px Lora', 'italic 500 20px Lora', '500 20px "JetBrains Mono"'].map(f => document.fonts.load(f))).catch(() => {})
  : Promise.resolve();
fontsReady.then(() => { window.game = new Phaser.Game(config); });
