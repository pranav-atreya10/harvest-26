class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    Art.makeBase(this);
    const param = parseInt(new URLSearchParams(window.location.search).get('level'), 10);
    const level = Number.isFinite(param) ? clamp(param - 1, 0, LEVELS.length - 1) : 0;
    this.scene.start('Game', { level });
  }
}
