const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 544,
  backgroundColor: '#0b0a1a',
  fps: { target: 60, smoothStep: false }, // real time even if the frame rate drops
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, GameScene, LevelCompleteScene, EndScene],
};
const fontsReady = document.fonts && document.fonts.load
  ? Promise.all([document.fonts.load('700 20px Fredoka'), document.fonts.load('500 20px Fredoka')]).catch(() => {})
  : Promise.resolve();
fontsReady.then(() => { window.game = new Phaser.Game(config); });
