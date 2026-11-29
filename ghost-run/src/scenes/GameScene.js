// Runs a level: steps the simulation at a fixed 60 steps per second, draws it, and adds the juice.
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.acc = 0;
    this.pause = 0;      // seconds to freeze the sim (death animation)
    this.won = false;
    this.leaving = false;
    this.attempts = 1;
    this.frame = 0;
  }

  create() {
    const level = LEVELS[this.levelIndex];
    this.sim = new GameSim(level);
    Art.drawLevel(this, this.sim.world);
    this.mech = new MechanismView(this, this.sim.world);
    this.playerView = new RunnerView(this, PAL.player, false);
    this.ghostViews = new Map();
    this.buildParticles();
    this.buildHud(level);

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,R,C,M,ESC');
    // remember quick taps that happen between two steps
    this.jumpLatch = false;
    for (const k of ['SPACE', 'UP', 'W']) this.keys[k].on('down', () => { this.jumpLatch = true; });
    this.keys.R.on('down', () => this.restart(false));
    this.keys.C.on('down', () => this.clearGhosts());
    this.keys.M.on('down', () => { Sfx.toggleMute(); this.toast(Sfx.isMuted() ? 'Sound off' : 'Sound on'); });
    this.keys.ESC.on('down', () => this.leave('Title'));

    this.cameras.main.fadeIn(300, 5, 4, 13);
    this.spawnFx(PAL.player);
  }

  // ---------- setup ----------
  buildParticles() {
    const add = (cfg) => this.add.particles(0, 0, 'dot', Object.assign({ emitting: false }, cfg));
    this.dust = add({ speed: { min: 20, max: 90 }, angle: { min: 200, max: 340 }, lifespan: 350, scale: { start: 0.8, end: 0 }, alpha: { start: 0.7, end: 0 }, gravityY: 150 }).setDepth(8);
    this.burst = add({ speed: { min: 120, max: 460 }, lifespan: 700, gravityY: 700, scale: { start: 1.3, end: 0 }, blendMode: 'ADD' }).setDepth(20);
    this.ring = add({ speed: { min: 180, max: 220 }, lifespan: 400, scale: { start: 1, end: 0 }, blendMode: 'ADD' }).setDepth(20);
    this.trail = add({ lifespan: 350, scale: { start: 2.2, end: 0.4 }, alpha: { start: 0.18, end: 0 }, blendMode: 'ADD' }).setDepth(3);
    this.sparkle = add({ speed: { min: 40, max: 260 }, lifespan: 900, scale: { start: 1, end: 0 }, gravityY: -60, blendMode: 'ADD' }).setDepth(20);
    // drifting motes in the dark
    this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: 960 }, y: { min: 0, max: 544 }, speedY: { min: -12, max: -4 }, speedX: { min: -6, max: 6 },
      lifespan: 6000, frequency: 160, scale: { min: 0.2, max: 0.55 }, alpha: { start: 0, end: 0.45, ease: 'Sine.inOut' },
      tint: [0x6c5cff, 0x3cf2ff, 0xff4fd8], blendMode: 'ADD',
    }).setDepth(-50);
  }

  buildHud(level) {
    const bar = this.add.graphics().setDepth(99);
    bar.fillStyle(0x05040d, 0.75).fillRect(0, 0, 960, 34);
    bar.lineStyle(1, PAL.edge, 0.6).lineBetween(0, 34, 960, 34);
    this.add.text(12, 7, `${this.levelIndex + 1}. ${level.name}`, {
      fontFamily: FONT, fontSize: '18px', color: '#ffffff', fontStyle: '700',
    }).setDepth(100);
    // recording light + run timer
    this.recDot = this.add.circle(430, 17, 6, 0xff3d6e).setDepth(100);
    this.tweens.add({ targets: this.recDot, alpha: 0.25, duration: 500, yoyo: true, repeat: -1 });
    this.timeText = this.add.text(442, 7, '', { fontFamily: FONT, fontSize: '17px', color: '#ff8fae', fontStyle: '700' }).setDepth(100);
    // ghost slots
    this.ghostText = this.add.text(948, 7, '', { fontFamily: FONT, fontSize: '18px', color: '#ffffff', fontStyle: '700' }).setOrigin(1, 0).setDepth(100);
    this.slots = this.add.graphics().setDepth(100);
    // hint + controls
    this.hint = this.add.text(480, 512, level.hint, {
      fontFamily: FONT, fontSize: '16px', color: '#cfc8ff', fontStyle: '500', align: 'center',
    }).setOrigin(0.5).setDepth(100);
    this.add.text(480, 538, 'R: restart + make ghost    C: clear ghosts    M: mute    ESC: menu', {
      fontFamily: FONT, fontSize: '11px', color: '#7d74b8', fontStyle: '500',
    }).setOrigin(0.5, 1).setDepth(100).setAlpha(0.9);
    this.toastText = this.add.text(480, 70, '', {
      fontFamily: FONT, fontSize: '22px', color: '#ffffff', fontStyle: '700', stroke: '#05040d', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(100).setAlpha(0);
    this.updateHud();
  }

  updateHud() {
    const n = this.sim.ghosts.length;
    this.ghostText.setText(`Ghosts: ${n}/${MAX_GHOSTS}`);
    const g = this.slots.clear();
    const x0 = 948 - this.ghostText.width - 16 - MAX_GHOSTS * 18;
    for (let i = 0; i < MAX_GHOSTS; i++) {
      const ghost = this.sim.ghosts[i];
      const x = x0 + i * 18 + 6;
      if (ghost) { g.fillStyle(ghost.color, 0.35).fillCircle(x, 17, 9); g.fillStyle(ghost.color, 1).fillCircle(x, 17, 5); }
      else g.lineStyle(2, 0x4a4380, 1).strokeCircle(x, 17, 5);
    }
  }

  toast(msg, color = '#ffffff') {
    this.toastText.setText(msg).setColor(color).setAlpha(1).setScale(0.6);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({ targets: this.toastText, scale: 1, duration: 250, ease: 'Back.Out' });
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1400, duration: 400 });
  }

  // ---------- loop ----------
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
    this.mech.update(dt);
    if (this.pause > 0 || this.won) { this.pause -= dt; this.render(1); return; }
    this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      const result = this.sim.step(this.readInput());
      this.handleEvents();
      if (result === 'dead') { this.onDeath(); break; }
      if (result === 'win') { this.onWin(); break; }
    }
    this.timeText.setText((this.sim.t * STEP).toFixed(2) + 's');
    this.render(this.acc / STEP);
  }

  // React to what happened this step: squash, sounds, particles.
  handleEvents() {
    const all = [[this.sim.player, this.playerView, PAL.player, true]];
    for (const g of this.sim.ghosts) all.push([g.runner, this.ghostViews.get(g.id), g.color, false]);
    for (const [r, view, color, isPlayer] of all) {
      if (!view) continue;
      for (const e of r.events) {
        const bx = r.x + PHYS.W / 2, by = r.y + PHYS.H;
        if (e.type === 'land') {
          const power = clamp(e.speed / 900, 0, 1);
          view.squashBy(0.1 + power * 0.35);
          if (power > 0.25) this.dust.setParticleTint(color).explode(Math.round(3 + power * 8), bx, by);
          if (isPlayer && power > 0.2) Sfx.land(power);
        } else if (e.type === 'jump') {
          view.squashBy(-0.28, 300);
          if (isPlayer) Sfx.jump();
        } else if (e.type === 'bounce') {
          view.squashBy(-0.45, 450);
          this.ring.setParticleTint(e.on && this.colorOf(e.on)).explode(14, bx, by);
          if (isPlayer) { Sfx.boing(); this.cameras.main.shake(80, 0.003); }
          else Sfx.boing();
        } else if (e.type === 'bounced') {
          view.squashBy(0.5, 450);
        }
      }
    }
    for (const e of this.sim.world.events || []) {
      if (e.type === 'plate') Sfx.plate(e.down);
      else if (e.type === 'door') {
        Sfx.door(e.open);
        const t = e.door.tiles[0];
        this.sparkle.setParticleTint(PAL.link[e.door.id]).explode(10, t.x + TILE / 2, t.y + TILE * 2);
      }
    }
  }

  colorOf(runner) {
    if (runner === this.sim.player) return PAL.player;
    const g = this.sim.ghosts.find(gh => gh.runner === runner);
    return g ? g.color : 0xffffff;
  }

  render(alpha) {
    this.frame++;
    this.playerView.sync(this.sim.player, alpha);
    this.sim.ghosts.forEach((g, i) => {
      let view = this.ghostViews.get(g.id);
      if (!view) { view = new RunnerView(this, g.color, true); this.ghostViews.set(g.id, view); }
      view.sync(g.runner, alpha);
      view.setLabel(i + 1, this.sim.t >= g.inputs.length);
      const r = g.runner;
      if (this.frame % 3 === 0 && !r.gone && (Math.abs(r.vx) > 20 || Math.abs(r.vy) > 60)) {
        this.trail.setParticleTint(g.color).explode(1, r.x + PHYS.W / 2, r.y + PHYS.H / 2);
      }
    });
  }

  // ---------- restarting & ghosts ----------
  // R (or dying): this run becomes a ghost, and everyone starts over together.
  restart(died) {
    if (this.won || (this.pause > 0 && !died)) return;
    const { ghost, dropped } = this.sim.endAttempt(true);
    if (dropped) {
      const v = this.ghostViews.get(dropped.id);
      if (v) v.destroy();
      this.ghostViews.delete(dropped.id);
      this.toast('Oldest ghost faded away (max 5)', '#ffb13c');
    }
    this.attempts++;
    this.acc = 0;
    this.pause = 0;
    this.playerView.setVisible(true);
    this.updateHud();
    if (ghost) {
      Sfx.whoosh();
      this.spawnFx(ghost.color);
      this.cameras.main.flash(180, 120, 110, 255);
    }
  }

  clearGhosts() {
    if (this.won || this.pause > 0) return;
    for (const [id, v] of this.ghostViews) {
      const g = this.sim.ghosts.find(gh => gh.id === id);
      if (g) this.sparkle.setParticleTint(g.color).explode(12, g.runner.x + PHYS.W / 2, g.runner.y + PHYS.H / 2);
      v.destroy();
    }
    this.ghostViews.clear();
    this.sim.clearGhosts();
    this.acc = 0;
    Sfx.rewind();
    this.toast('Ghosts cleared');
    this.updateHud();
  }

  spawnFx(color) {
    const s = this.sim.world.start;
    const x = s.x + PHYS.W / 2, y = s.y + PHYS.H / 2;
    this.ring.setParticleTint(color).explode(20, x, y);
    const ring = this.add.image(x, y, 'ring').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(20).setScale(0.2);
    this.tweens.add({ targets: ring, scale: 1.6, alpha: 0, duration: 500, ease: 'Cubic.Out', onComplete: () => ring.destroy() });
  }

  onDeath() {
    const p = this.sim.player;
    const x = p.x + PHYS.W / 2, y = Math.min(p.y + PHYS.H / 2, 530);
    this.playerView.setVisible(false);
    this.burst.setParticleTint([PAL.player, PAL.spike, 0xffffff]).explode(30, x, y);
    this.cameras.main.shake(260, 0.012);
    this.cameras.main.flash(90, 255, 60, 110);
    Sfx.death();
    this.pause = 0.55;
    this.time.delayedCall(550, () => this.restart(true));
  }

  onWin() {
    this.won = true;
    const g = this.sim.world.goal;
    this.sparkle.setParticleTint([PAL.goal, 0xffffff, PAL.player]).explode(60, g.x + g.w / 2, g.y + 20);
    this.cameras.main.flash(250, 125, 255, 178);
    Sfx.win();
    const stats = this.registry.get('stats') || [];
    stats[this.levelIndex] = { ghosts: this.sim.ghosts.length, attempts: this.attempts, time: this.sim.t * STEP };
    this.registry.set('stats', stats);
    Progress.unlock(this.levelIndex + 1);
    this.time.delayedCall(1100, () => this.leave('LevelComplete', { level: this.levelIndex, ...stats[this.levelIndex] }));
  }

  leave(scene, data) {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(280, 5, 4, 13);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
