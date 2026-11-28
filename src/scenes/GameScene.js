// The main gameplay scene: builds a level from LEVELS data and runs it.
// The HUD lives in UIScene, which runs on top of this one.
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.dead = false;
    this.finished = false;
    this.levelDeaths = 0;
    this.bounceLevel = 0; // resets every level, so each level is earned
    this.riding = null;
    this.elapsed = 0;
    this.camLook = 0;
    this.recorder = new LifeRecorder();
    this.liveGhost = null;
    this.replaying = false;
  }

  create() {
    const L = LEVELS[this.levelIndex];
    this.level = L;
    this.theme = THEMES[L.theme] || THEMES.meadow;
    this.starsGot = (L.stars || []).map(() => false);

    // world: open at the bottom (falling = death) and at the top (pads can launch you high)
    this.physics.world.setBounds(0, -600, L.width, 540 + 1200);
    this.physics.world.setBoundsCollision(true, true, false, false);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, L.width, 540);
    cam.fadeIn(350, 43, 34, 80);

    Textures.drawBackground(this, L.width, this.theme);
    this.buildLevel(L);
    this.buildParticles();

    this.player = new Player(this, L.start.x, L.start.y, Upgrades.stats(0));
    this.player.setColor(Upgrades.color(0));

    const spr = this.player.sprite;
    this.recorder.start(this.player.color);
    this.physics.add.collider(spr, this.solids);
    // your popped past selves: squishy trampolines lying on the spikes
    this.corpses = this.physics.add.staticGroup();
    this.physics.add.collider(spr, this.corpses, (s, c) => {
      if (s.body.touching.down || s.body.blocked.down) this.player.padHit = c;
    });
    this.physics.add.collider(spr, this.movers, (s, mover) => {
      if (s.body.touching.down) this.riding = mover;
    });
    this.physics.add.collider(spr, this.pads, (s, pad) => {
      if (s.body.touching.down || s.body.blocked.down) this.player.padHit = pad;
    });
    this.physics.add.collider(spr, this.crumbles, (s, c) => {
      if ((s.body.touching.down || s.body.blocked.down) && c.state === 'idle') this.startCrumble(c);
    });
    this.physics.add.overlap(spr, this.hazards, (s, zone) => this.killPlayer(zone.row));
    this.physics.add.overlap(spr, this.saws, () => this.killPlayer());
    this.physics.add.overlap(spr, this.starGroup, (s, star) => this.collectStar(star));
    this.physics.add.overlap(spr, this.goalZone, () => this.reachGoal());

    cam.startFollow(spr, true, 0.12, 0.12);

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE,R,M');
    // don't let the key that closed the pause menu count as a jump
    this.events.on('resume', () => Object.values(this.keys).forEach(k => k.reset()));

    this.scene.launch('UI', { game: this });
    this.events.once('shutdown', () => this.scene.stop('UI'));
  }

  // ---------- level building ----------
  buildLevel(L) {
    const th = this.theme;
    this.solids = this.physics.add.staticGroup();
    for (const [x, y, w, h] of L.ground) {
      this.solids.create(x + w / 2, y + h / 2, Textures.block(this, 'ground', w, h, th));
    }
    const oneWay = (body) => Object.assign(body.checkCollision, { down: false, left: false, right: false });
    for (const [x, y, w] of L.platforms || []) {
      oneWay(this.solids.create(x + w / 2, y + 10, Textures.block(this, 'plat', w, 20)).body);
    }

    // crumbling ledges
    this.crumbles = this.physics.add.staticGroup();
    for (const [x, y, w] of L.crumbles || []) {
      const c = this.crumbles.create(x + w / 2, y + 10, Textures.block(this, 'crumble', w, 20));
      oneWay(c.body);
      c.state = 'idle';
      c.home = { x: c.x, y: c.y };
    }

    // moving platforms: immovable bodies that go back and forth between two points
    this.movers = this.physics.add.group({ allowGravity: false, immovable: true });
    for (const m of L.movers || []) {
      const img = this.movers.create(m.x + m.w / 2, m.y + 10, Textures.block(this, 'mover-' + m.axis, m.w, 20));
      img.body.setAllowGravity(false).setImmovable(true);
      oneWay(img.body);
      const a = m.axis === 'x' ? m.x + m.w / 2 : m.y + 10;
      const b = m.axis === 'x' ? m.to + m.w / 2 : m.to + 10;
      img.path = { axis: m.axis, min: Math.min(a, b), max: Math.max(a, b), speed: m.speed };
      const dir = b > a ? 1 : -1;
      if (m.axis === 'x') img.body.setVelocityX(dir * m.speed); else img.body.setVelocityY(dir * m.speed);
      if (m.axis === 'x') this.rail(Math.min(a, b), m.y + 10, Math.max(a, b), m.y + 10);
      else this.rail(m.x + m.w / 2, Math.min(a, b), m.x + m.w / 2, Math.max(a, b));
    }

    // bounce pads
    this.pads = this.physics.add.staticGroup();
    for (const [x, y, w] of L.pads || []) {
      const pad = this.pads.create(x + w / 2, y - 7, Textures.block(this, 'pad', w, 14));
      pad.setOrigin(0.5, 1).setY(y);  // squash from the bottom
      pad.refreshBody();
    }

    // spikes: drawn with graphics; the deadly zone is a bit smaller than the art (forgiving)
    this.hazards = [];
    const sg = this.add.graphics().setDepth(5);
    for (const [x, y, w, dir] of L.spikes || []) {
      Textures.drawSpikes(sg, x, y, w, dir);
      const z = this.add.zone(x + w / 2, dir === 'up' ? y - 7 : y + 7, w - 8, 12);
      this.physics.add.existing(z, true);
      z.row = { x, y, w, dir };
      this.hazards.push(z);
    }

    // spinning saw blades
    this.saws = this.physics.add.group({ allowGravity: false });
    for (const sw of L.saws || []) {
      const saw = this.saws.create(sw.x, sw.y, 'saw').setDepth(6);
      saw.body.setAllowGravity(false).setCircle(18, 10, 10);
      saw.body.moves = false; // the tween moves it; the body just follows
      this.tweens.add({ targets: saw, angle: 360, duration: 700, repeat: -1 });
      if (sw.tx !== undefined) {
        this.rail(sw.x, sw.y, sw.tx, sw.ty);
        this.tweens.add({ targets: saw, x: sw.tx, y: sw.ty, duration: sw.ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    }

    // collectible stars
    this.starGroup = this.physics.add.staticGroup();
    (L.stars || []).forEach(([x, y], i) => {
      const glow = this.add.image(x, y, 'glow').setTint(0xfff3a3).setAlpha(0.7).setScale(1.1).setDepth(3);
      const star = this.starGroup.create(x, y, 'star').setDepth(4);
      star.body.setSize(26, 26);
      star.index = i;
      star.glow = glow;
      this.tweens.add({ targets: [star, glow], y: y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: i * 200 });
      this.tweens.add({ targets: star, scaleX: 0.75, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: glow, scale: 1.4, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
    });

    // goal flag
    const { x: gx, y: gy } = L.goal;
    this.add.image(gx + 10, gy - 70, 'glow').setScale(3).setAlpha(0.5).setDepth(2);
    const pole = this.add.graphics().setDepth(4);
    pole.fillStyle(COLORS.ink, 1).fillRoundedRect(gx - 4, gy - 124, 8, 124, 3).fillCircle(gx, gy - 126, 8);
    pole.fillStyle(0xffffff, 1).fillRect(gx - 1.5, gy - 120, 3, 118);
    pole.fillStyle(0xffd60a, 1).fillCircle(gx, gy - 126, 5);
    const flag = this.add.graphics().setDepth(4);
    flag.fillStyle(COLORS.ink, 1).fillTriangle(0, -3, 66, 21, 0, 45);
    flag.fillStyle(COLORS.flag, 1).fillTriangle(2, 2, 56, 21, 2, 40);
    flag.fillStyle(0xffffff, 0.3).fillTriangle(2, 2, 56, 21, 2, 12);
    flag.fillStyle(0xffffff, 1).fillCircle(18, 21, 6);
    flag.setPosition(gx + 3, gy - 120);
    this.tweens.add({ targets: flag, scaleX: 0.82, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.flag = flag;
    this.goalPos = { x: gx, y: gy };
    this.goalZone = this.add.zone(gx + 10, gy - 60, 50, 120);
    this.physics.add.existing(this.goalZone, true);

    // tutorial hints, on little signboards
    for (const [x, y, text] of L.hints || []) {
      const t = this.add.text(x, y, text, {
        fontFamily: FONT, fontSize: '19px', color: '#2b2250', align: 'center', fontStyle: '700',
        backgroundColor: 'rgba(255,255,255,0.78)', padding: { x: 12, y: 6 },
      }).setOrigin(0.5).setDepth(1);
      this.tweens.add({ targets: t, y: y - 4, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  rail(x1, y1, x2, y2) {
    const g = this.add.graphics().setDepth(-1);
    const len = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    for (let d = 0; d <= len; d += 14) {
      const t = len ? d / len : 0;
      g.fillStyle(0xffffff, 0.6).fillCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 2.5);
    }
  }

  buildParticles() {
    const cfg = (extra) => Object.assign({ emitting: false, lifespan: 500, scale: { start: 0.8, end: 0 } }, extra);
    this.dust = this.add.particles(0, 0, 'dot', cfg({
      speed: { min: 30, max: 130 }, angle: { min: 200, max: 340 }, lifespan: 400,
      scale: { start: 0.7, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: 0xffffff, gravityY: 200,
    })).setDepth(9);
    this.burst = this.add.particles(0, 0, 'dot', cfg({
      speed: { min: 150, max: 560 }, lifespan: 800, gravityY: 900, scale: { start: 1.2, end: 0.2 },
    })).setDepth(20);
    this.ring = this.add.particles(0, 0, 'dot', cfg({
      speed: { min: 220, max: 260 }, lifespan: 420, scale: { start: 0.9, end: 0 },
      tint: [0xffffff, 0xffd60a, 0x9bf6ff],
    })).setDepth(20);
    this.sparkle = this.add.particles(0, 0, 'dot', cfg({
      speed: { min: 60, max: 260 }, lifespan: 600, scale: { start: 0.8, end: 0 },
      tint: [0xffd60a, 0xffffff, 0xfff3a3],
    })).setDepth(20);
    this.confetti = this.add.particles(0, 0, 'dot', cfg({
      speed: { min: 200, max: 650 }, angle: { min: 220, max: 320 }, lifespan: 1700, gravityY: 600,
      scale: { start: 0.9, end: 0.3 },
      tint: [0xff006e, 0xffd60a, 0x2ec4b6, 0x8338ec, 0x3a86ff, 0xff5e5b],
    })).setDepth(20);
    // motion trail behind the ball when it's moving fast
    this.trail = this.add.particles(0, 0, 'dot', {
      emitting: false, frequency: 22, lifespan: 260, scale: { start: 2.2, end: 0.3 }, alpha: { start: 0.35, end: 0 },
    }).setDepth(9);
    // floating sparkles in the air
    this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: 960 }, y: { min: 300, max: 560 }, speedY: { min: -25, max: -10 }, speedX: { min: -8, max: 8 },
      lifespan: 7000, frequency: 280, scale: { min: 0.15, max: 0.4 }, alpha: { start: 0.7, end: 0 },
    }).setScrollFactor(0).setDepth(-60);
  }

  dustPuff(x, y, n) { this.dust.explode(n, x, y); }

  padBoing(pad) {
    this.tweens.add({ targets: pad, scaleY: 0.45, scaleX: 1.15, duration: 70, yoyo: true, ease: 'Quad.Out' });
    this.ring.explode(12, pad.x, pad.y - 14);
    const cam = this.cameras.main;
    cam.zoom = 1.035;
    this.tweens.add({ targets: cam, zoom: 1, duration: 260, ease: 'Quad.Out' });
  }

  // ---------- crumbling ledges ----------
  startCrumble(c) {
    c.state = 'shaking';
    Sfx.crumble();
    this.dust.explode(6, c.x, c.y);
    c.shake = this.tweens.add({ targets: c, x: c.home.x + 2, duration: 40, yoyo: true, repeat: 6 });
    c.fallTimer = this.time.delayedCall(560, () => {
      c.state = 'gone';
      c.body.enable = false;
      this.dust.explode(10, c.x, c.y + 6);
      c.fall = this.tweens.add({ targets: c, y: c.home.y + 60, alpha: 0, angle: 8, duration: 420, ease: 'Quad.In' });
      c.backTimer = this.time.delayedCall(2200, () => this.restoreCrumble(c));
    });
  }

  restoreCrumble(c) {
    [c.shake, c.fall].forEach(t => t && t.stop());
    [c.fallTimer, c.backTimer].forEach(t => t && t.remove(false));
    c.setPosition(c.home.x, c.home.y).setAngle(0).setAlpha(1);
    c.body.enable = true;
    c.refreshBody();
    if (c.state !== 'idle') {
      c.setScale(0.6);
      this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.Out' });
    }
    c.state = 'idle';
  }

  // ---------- stars ----------
  collectStar(star) {
    if (this.starsGot[star.index]) return;
    this.starsGot[star.index] = true;
    star.body.enable = false;
    Sfx.star();
    this.sparkle.explode(18, star.x, star.y);
    this.tweens.killTweensOf([star, star.glow]);
    this.tweens.add({ targets: star, y: star.y - 50, scale: 2, alpha: 0, angle: 180, duration: 500, ease: 'Cubic.Out', onComplete: () => star.destroy() });
    this.tweens.add({ targets: star.glow, scale: 3, alpha: 0, duration: 400, onComplete: () => star.glow.destroy() });
    this.events.emit('star', star.index);
  }

  // ---------- game loop ----------
  readInput() {
    const k = this.keys;
    const jumpKeys = [k.SPACE, k.UP, k.W];
    return {
      left: k.LEFT.isDown || k.A.isDown,
      right: k.RIGHT.isDown || k.D.isDown,
      jumpHeld: jumpKeys.some(key => key.isDown),
      jumpPressed: jumpKeys.some(key => Phaser.Input.Keyboard.JustDown(key)),
    };
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.updateMovers();

    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) Sfx.toggleMute();
    if (this.replaying) { this.updateReplay(dt); return; }
    if (this.finished) { this.player.syncView(); return; }
    this.elapsed += dt;
    if (this.dead) return;

    // carry the ball along with the moving platform it's standing on
    if (this.riding) {
      this.player.sprite.x += this.riding.body.velocity.x * dt;
      this.riding = null;
    }
    this.player.update(dt, this.readInput());
    const c = this.player.body.center;
    this.recorder.sample(dt, c.x, c.y);
    if (this.liveGhost && !this.liveGhost.update(this.recorder.current.t)) this.fadeLiveGhost();

    // trail + camera look-ahead in the direction you're rolling
    const body = this.player.body;
    this.trail.emitting = body.speed > 330;
    this.trail.setParticleTint(this.player.color);
    this.trail.setPosition(body.center.x, body.center.y);
    this.camLook = Phaser.Math.Linear(this.camLook, Phaser.Math.Clamp(-body.velocity.x * 0.3, -90, 90), 0.04);
    this.cameras.main.setFollowOffset(this.camLook, 0);

    if (this.player.sprite.y > 620) this.killPlayer();
    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) this.killPlayer();
  }

  updateMovers() {
    for (const m of this.movers.getChildren()) {
      const p = m.path, b = m.body;
      if (p.axis === 'x') {
        if (m.x <= p.min && b.velocity.x < 0) b.setVelocityX(p.speed);
        else if (m.x >= p.max && b.velocity.x > 0) b.setVelocityX(-p.speed);
      } else {
        if (m.y <= p.min && b.velocity.y < 0) b.setVelocityY(p.speed);
        else if (m.y >= p.max && b.velocity.y > 0) b.setVelocityY(-p.speed);
      }
    }
  }

  // ---------- death & the comeback ----------
  killPlayer(spikeRow) {
    if (this.dead || this.finished) return;
    this.dead = true;
    const { x, y } = this.player.body.center;
    const deathY = Math.min(y, 540);
    this.recorder.finish('pop', x, deathY);
    this.fadeLiveGhost();
    const deadColor = this.player.color;
    if (spikeRow && spikeRow.dir === 'up') this.time.delayedCall(250, () => this.addCorpse(spikeRow, x, deadColor));
    this.player.hide();
    this.trail.emitting = false;

    Sfx.death();
    this.cameras.main.shake(260, 0.014);
    this.cameras.main.flash(120, 255, 255, 255);
    this.burst.setParticleTint(this.player.color);
    this.burst.explode(28, x, deathY);
    this.dust.explode(10, x, deathY);
    const ghost = this.add.image(x, deathY, 'ballPoppedWhite').setDepth(21).setTint(this.player.color);
    this.tweens.add({ targets: ghost, y: deathY - 60, alpha: 0, angle: 40, duration: 600, ease: 'Cubic.Out', onComplete: () => ghost.destroy() });

    this.levelDeaths++;
    this.registry.set('totalDeaths', this.registry.get('totalDeaths') + 1);
    this.leveledUp = this.bounceLevel < Upgrades.MAX_LEVEL;
    if (this.leveledUp) this.bounceLevel++;
    this.events.emit('death');

    this.time.delayedCall(650, () => this.respawn());
  }

  respawn() {
    const s = this.level.start;
    this.crumbles.getChildren().forEach(c => this.restoreCrumble(c));
    this.player.setStats(Upgrades.stats(this.bounceLevel));
    this.player.setColor(Upgrades.color(this.bounceLevel));
    this.player.respawnAt(s.x, s.y);
    this.dead = false;
    this.recorder.start(this.player.color);
    // the ghost of your last life plays alongside you
    this.liveGhost = new Ghost(this, this.recorder.last, { alpha: 0.32 });

    Sfx.respawn();
    this.ring.explode(18, s.x, s.y);
    this.burst.setParticleTint(Upgrades.color(this.bounceLevel));
    this.burst.explode(12, s.x, s.y);
    if (this.leveledUp) this.time.delayedCall(180, () => Sfx.upgrade());
    this.showUpgradeText();
    this.events.emit('respawn', this.leveledUp);
  }

  fadeLiveGhost() {
    const gh = this.liveGhost;
    if (!gh) return;
    this.liveGhost = null;
    this.tweens.add({ targets: gh.img, alpha: 0, scale: 1.6, duration: 250, onComplete: () => gh.destroy() });
  }

  // Leave your flattened past self on the spikes as a trampoline. Failing literally builds your path.
  addCorpse(row, x, color) {
    const cx = Phaser.Math.Clamp(x, row.x + 18, row.x + row.w - 18);
    const c = this.corpses.create(cx, row.y - 22 + 7, 'corpse').setTint(color).setDepth(6);
    c.power = Math.max(620, this.player.stats.jumpVelocity + 80);
    const all = this.corpses.getChildren();
    if (all.length > 6) all[0].destroy();     // keep it from paving every level
    c.setScale(0.2, 2);
    this.tweens.add({ targets: c, scaleX: 1, scaleY: 1, duration: 450, ease: 'Elastic.Out', easeParams: [1.2, 0.4] });
    this.sparkle.explode(10, cx, row.y - 20);
    if (!this.corpseTipShown) {
      this.corpseTipShown = true;
      const t = UI.text(this, cx, row.y - 70, 'Your past self has your back!\nBounce on it!', 20, '#ffd60a').setDepth(50);
      this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, delay: 2200, duration: 600, onComplete: () => t.destroy() });
    }
  }

  showUpgradeText() {
    const msg = this.leveledUp
      ? (this.bounceLevel >= Upgrades.MAX_LEVEL ? 'MAX BOUNCE! The rest is skill.' : `BOUNCE UP!  LV ${this.bounceLevel}`)
      : 'Bounce maxed - you got this!';
    const view = this.cameras.main.worldView;
    const tx = Phaser.Math.Clamp(this.player.view.x, view.x + 180, view.right - 180);
    const t = UI.text(this, tx, this.player.view.y - 44, msg, 26, '#ffffff').setDepth(50).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, delay: 500, duration: 900, ease: 'Cubic.In', onComplete: () => t.destroy() });
  }

  // ---------- winning ----------
  reachGoal() {
    if (this.finished || this.dead) return;
    this.finished = true;
    this.trail.emitting = false;
    const body = this.player.body;
    body.setVelocity(0, -380);
    Sfx.win();
    this.confetti.explode(70, this.goalPos.x, this.goalPos.y - 120);
    this.tweens.add({ targets: this.flag, y: this.flag.y - 10, duration: 120, yoyo: true, repeat: 2 });
    this.player.squashBy(-0.4, 500);
    this.cameras.main.zoomTo(1.12, 900, 'Sine.easeInOut');
    this.events.emit('finish');

    const stars = this.starsGot.filter(Boolean).length;
    const reg = this.registry;
    for (const [key, val] of [['levelDeaths', this.levelDeaths], ['levelTimes', this.elapsed], ['levelStars', stars]]) {
      const arr = reg.get(key) || [];
      arr[this.levelIndex] = val;
      reg.set(key, arr);
    }
    const result = Save.complete(this.levelIndex, stars, this.elapsed, this.levelDeaths);
    this.recorder.finish('goal', body.center.x, body.center.y);
    this.fadeLiveGhost();
    this.results = {
      level: this.levelIndex, deaths: this.levelDeaths, bounceLevel: this.bounceLevel,
      stars, starsTotal: this.starsGot.length, time: this.elapsed, newBest: result.newBestTime,
    };
    this.time.delayedCall(1300, () => (this.recorder.lives.length > 1 ? this.startReplay() : this.goToResults()));
  }

  goToResults() {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(300, 43, 34, 80);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('LevelComplete', this.results));
  }

  // ---------- the "every life at once" replay ----------
  startReplay() {
    this.replaying = true;
    const cam = this.cameras.main;
    cam.flash(250, 255, 255, 255);
    cam.zoomTo(0.85, 500, 'Sine.easeInOut');
    this.player.view.setVisible(false);
    this.player.body.enable = false;
    this.corpses.getChildren().forEach(c => c.setAlpha(0.4));

    const lives = this.recorder.lives;
    this.ghosts = lives.map((life, i) => new Ghost(this, life, {
      alpha: life.end === 'goal' ? 1 : 0.55, depth: life.end === 'goal' ? 12 : 8,
    }));
    const hero = this.ghosts[this.ghosts.length - 1];
    hero.img.setTexture('ball').clearTint();
    hero.baseScale = 0.42;
    cam.startFollow(hero.img, true, 0.15, 0.15);
    cam.setFollowOffset(0, 0);

    const longest = Math.max(...this.ghosts.map(g => g.duration));
    this.replaySpeed = Phaser.Math.Clamp(longest / 5, 1.2, 8);  // the whole replay lasts about 5 seconds
    this.replayT = 0;

    this.replayTitle = UI.text(this, 480, 120, 'EVERY LIFE AT ONCE', 44, '#ffd60a').setScrollFactor(0).setDepth(60);
    this.replaySub = UI.text(this, 480, 165, `${lives.length} lives  ·  ${lives.length - 1} comebacks`, 22, '#ffffff').setScrollFactor(0).setDepth(60);
    const skip = UI.text(this, 480, 505, 'SPACE to skip', 18, '#ffffff').setScrollFactor(0).setDepth(60).setAlpha(0.8);
    this.tweens.add({ targets: [this.replayTitle, this.replaySub, skip], scale: { from: 0.3, to: 1 }, duration: 400, ease: 'Back.Out' });
    this.input.keyboard.once('keydown-SPACE', () => this.goToResults());
    this.input.keyboard.once('keydown-ENTER', () => this.goToResults());
    Sfx.upgrade();
  }

  updateReplay(dt) {
    if (this.leaving) return;
    this.replayT += dt * this.replaySpeed;
    let running = 0;
    for (const g of this.ghosts) {
      if (g.done) continue;
      if (g.update(this.replayT)) { running++; continue; }
      // this life just ended: pop (or celebrate) where it ended
      const { x, y } = g.img;
      if (g.life.end === 'pop') {
        this.burst.setParticleTint(g.life.color);
        this.burst.explode(10, x, y);
        Sfx.boing(0.2);
        this.tweens.add({ targets: g.img, alpha: 0, scale: 1.8, duration: 200, onComplete: () => g.destroy() });
      } else {
        this.confetti.explode(40, x, y);
        Sfx.win();
      }
    }
    if (running === 0 && !this.replayEnding) {
      this.replayEnding = true;
      this.time.delayedCall(900, () => this.goToResults());
    }
  }
}
