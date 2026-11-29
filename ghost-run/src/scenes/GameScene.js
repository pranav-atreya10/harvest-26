// Runs a level: steps the simulation at a fixed 60 steps/second and draws it.
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.acc = 0;
    this.pause = 0;   // seconds to freeze the sim (death animation)
  }

  create() {
    this.sim = new GameSim(LEVELS[this.levelIndex]);
    Art.drawLevel(this, this.sim.world);
    this.mech = new MechanismView(this, this.sim.world);
    this.playerView = new RunnerView(this, PAL.player, false);
    this.ghostViews = new Map();

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,R,C');
    // remember quick taps that happen between two steps
    this.jumpLatch = false;
    for (const k of ['SPACE', 'UP', 'W']) this.keys[k].on('down', () => { this.jumpLatch = true; });
    this.keys.R.on('down', () => this.restart(false));
    this.keys.C.on('down', () => this.clearGhosts());

    this.add.text(12, 8, `${this.levelIndex + 1}. ${LEVELS[this.levelIndex].name}`, {
      fontFamily: FONT, fontSize: '18px', color: '#ffffff', fontStyle: '700',
    }).setDepth(100);
    this.ghostText = this.add.text(948, 8, '', {
      fontFamily: FONT, fontSize: '18px', color: '#3cf2ff', fontStyle: '700',
    }).setOrigin(1, 0).setDepth(100);
    this.updateHud();
  }

  readInput() {
    const k = this.keys;
    let bits = 0;
    if (k.LEFT.isDown || k.A.isDown) bits |= IN.LEFT;
    if (k.RIGHT.isDown || k.D.isDown) bits |= IN.RIGHT;
    if (k.DOWN.isDown || k.S.isDown) bits |= IN.DOWN;
    if (k.SPACE.isDown || k.UP.isDown || k.W.isDown || this.jumpLatch) bits |= IN.JUMP;
    this.jumpLatch = false;
    return bits;
  }

  update(time, delta) {
    const dt = Math.min(delta, 100) / 1000;
    if (this.pause > 0) { this.pause -= dt; this.render(1); return; }
    this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      const result = this.sim.step(this.readInput());
      this.handleEvents();
      if (result === 'dead') { this.onDeath(); break; }
      if (result === 'win') { this.onWin(); break; }
    }
    this.render(this.acc / STEP);
  }

  // React to what happened this step (squash, bounces...). Polish hooks in here too.
  handleEvents() {
    const all = [[this.sim.player, this.playerView]];
    for (const g of this.sim.ghosts) all.push([g.runner, this.ghostViews.get(g.id)]);
    for (const [r, view] of all) {
      if (!view) continue;
      for (const e of r.events) {
        if (e.type === 'land') view.squashBy(clamp(e.speed / 1400, 0.1, 0.45));
        else if (e.type === 'jump') view.squashBy(-0.25, 300);
        else if (e.type === 'bounce') view.squashBy(-0.4, 420);
        else if (e.type === 'bounced') view.squashBy(0.45, 420);
        if (this.onRunnerEvent) this.onRunnerEvent(r, view, e);
      }
    }
  }

  render(alpha) {
    this.mech.update(this.game.loop.delta / 1000);
    this.playerView.sync(this.sim.player, alpha);
    for (const g of this.sim.ghosts) {
      if (!this.ghostViews.has(g.id)) this.ghostViews.set(g.id, new RunnerView(this, g.color, true));
      this.ghostViews.get(g.id).sync(g.runner, alpha);
    }
  }

  updateHud() {
    this.ghostText.setText(`Ghosts: ${this.sim.ghosts.length}/${MAX_GHOSTS}`);
  }

  // R (or dying): this run becomes a ghost, and everyone starts over together.
  restart(died) {
    if (this.won) return;
    const { dropped } = this.sim.endAttempt(true);
    if (dropped) { this.ghostViews.get(dropped.id).destroy(); this.ghostViews.delete(dropped.id); }
    this.acc = 0;
    this.updateHud();
  }

  clearGhosts() {
    if (this.won) return;
    this.ghostViews.forEach(v => v.destroy());
    this.ghostViews.clear();
    this.sim.clearGhosts();
    this.acc = 0;
    this.updateHud();
  }

  onDeath() {
    this.playerView.setVisible(false);
    this.pause = 0.5;
    this.time.delayedCall(500, () => this.restart(true));
  }

  onWin() {
    this.won = true;
    this.time.delayedCall(800, () => {
      const next = (this.levelIndex + 1) % LEVELS.length;
      this.scene.restart({ level: next });
    });
  }
}
