// Entry point: creates the Phaser game.
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#6ee7ff',
  fps: { target: 60, smoothStep: false }, // run at real speed even if the frame rate drops
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 1400 }, debug: false },
  },
  scene: [BootScene, TitleScene, GameScene, LevelCompleteScene, EndScene],
};

window.game = new Phaser.Game(config);
