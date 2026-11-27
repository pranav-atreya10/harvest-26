// Builds the shared textures, then shows the title screen.
class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    Textures.makeBase(this);
    this.registry.set('totalDeaths', 0);
    this.registry.set('levelDeaths', []);
    this.scene.start('Title');
  }
}
