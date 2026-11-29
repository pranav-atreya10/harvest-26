// Builds textures, loads progress, unlocks audio on the first key/click, then shows the title.
class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    Art.makeBase(this);
    Progress.load();
    this.registry.set('stats', []);
    const unlock = () => {
      Sfx.init();
      Sfx.startAmbient();
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);

    // ?level=N in the URL jumps straight to a level (handy for testing / judges)
    const param = parseInt(new URLSearchParams(window.location.search).get('level'), 10);
    if (Number.isFinite(param)) this.scene.start('Game', { level: clamp(param - 1, 0, LEVELS.length - 1) });
    else this.scene.start('Title');
  }
}
