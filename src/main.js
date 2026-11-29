// Entry point: creates the Phaser game.
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#2b2250',
  fps: { target: 60, smoothStep: false }, // run at real speed even if the frame rate drops
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 1400 }, debug: false },
  },
  scene: [BootScene, TitleScene, LevelSelectScene, GameScene, UIScene, LevelCompleteScene, EndScene],
};

// Wait for the embedded font so text never flashes in a fallback font.
const fontsReady = document.fonts && document.fonts.load
  ? Promise.all([document.fonts.load('700 20px Fredoka'), document.fonts.load('500 20px Fredoka')]).catch(() => {})
  : Promise.resolve();
fontsReady.then(() => { window.game = new Phaser.Game(config); });
