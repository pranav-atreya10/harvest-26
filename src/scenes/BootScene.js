// Builds the shared textures, loads saved progress, then shows the title screen.
class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    Textures.makeBase(this);
    Save.load();
    this.registry.set('totalDeaths', 0);

    // Browsers only allow sound after the first key press or click.
    const unlock = () => {
      Sfx.init();
      Sfx.startMusic();
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);

    // ?level=N in the URL jumps straight to a level (handy for testing / judges)
    const param = parseInt(new URLSearchParams(window.location.search).get('level'), 10);
    if (Number.isFinite(param)) {
      this.scene.start('Game', { level: Phaser.Math.Clamp(param - 1, 0, LEVELS.length - 1) });
    } else {
      this.scene.start('Title');
    }
  }
}
