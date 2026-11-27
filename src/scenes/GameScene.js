// The main gameplay scene: builds a level from LEVELS data and runs it.
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.dead = false;
    this.finished = false;
    this.levelDeaths = 0;
    this.bounceLevel = 0; // resets every level
  }

  create() {
    const L = LEVELS[this.levelIndex];
    this.level = L;

    // world: open at the bottom (falling = death) and at the top (pads can launch you high)
    this.physics.world.setBounds(0, -600, L.width, 540 + 1200);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.cameras.main.setBounds(0, 0, L.width, 540);

    Textures.drawBackground(this, L.width, L.sky);
    this.buildLevel(L);

    this.player = new Player(this, L.start.x, L.start.y, Upgrades.stats(0));
    this.player.setColor(Upgrades.color(0));
    this.physics.add.collider(this.player.sprite, this.solids);
    this.physics.add.collider(this.player.sprite, this.movers, (spr, mover) => {
      if (spr.body.touching.down) this.riding = mover;
    });
    this.physics.add.collider(this.player.sprite, this.pads, (spr, pad) => {
      if (spr.body.touching.down || spr.body.blocked.down) this.player.padHit = pad;
    });
    this.physics.add.overlap(this.player.sprite, this.hazards, () => this.killPlayer());
    this.physics.add.overlap(this.player.sprite, this.goalZone, () => this.reachGoal());

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE,R');

    this.buildHud();
  }

  // ---------- HUD: death counter + bounce meter ----------
  buildHud() {
    const font = 'Arial Black, Arial, sans-serif';
    const hud = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    const panel = this.add.graphics();
    panel.fillStyle(0x22223b, 0.55).fillRoundedRect(12, 10, 190, 62, 12).fillRoundedRect(618, 10, 330, 74, 12);
    hud.add(panel);

    this.deathText = this.add.text(26, 16, '', { fontFamily: font, fontSize: '26px', color: '#ffffff' });
    this.levelDeathText = this.add.text(27, 48, '', { fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#ffd6e0' });
    this.levelLabel = this.add.text(480, 18, `LEVEL ${this.levelIndex + 1}/${LEVELS.length}  ·  ${this.level.name}`, {
      fontFamily: font, fontSize: '18px', color: '#ffffff', stroke: '#22223b', strokeThickness: 5,
    }).setOrigin(0.5, 0);

    this.meterLabel = this.add.text(632, 16, '', { fontFamily: font, fontSize: '16px', color: '#ffffff' });
    this.meterGfx = this.add.graphics();
    this.statText = this.add.text(632, 62, '', { fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#d8f3ff', fontStyle: 'bold' });
    hud.add([this.deathText, this.levelDeathText, this.levelLabel, this.meterLabel, this.meterGfx, this.statText]);
    this.hud = hud;
    this.updateHud();
  }

  updateHud() {
    const total = this.registry.get('totalDeaths');
    this.deathText.setText(`DEATHS  ${total}`);
    this.levelDeathText.setText(`this level: ${this.levelDeaths}`);
    const max = Upgrades.MAX_LEVEL, lvl = this.bounceLevel;
    this.meterLabel.setText(lvl >= max ? `BOUNCE LV ${lvl}/${max}  MAX!` : `BOUNCE LV ${lvl}/${max}`);
    const g = this.meterGfx.clear();
    for (let i = 0; i < max; i++) {
      const x = 632 + i * 38, y = 40;
      g.fillStyle(0x000000, 0.35).fillRoundedRect(x, y, 32, 16, 6);
      if (i < lvl) {
        g.fillStyle(Upgrades.color(i + 1), 1).fillRoundedRect(x, y, 32, 16, 6);
        g.fillStyle(0xffffff, 0.45).fillRoundedRect(x + 4, y + 3, 24, 4, 2);
      }
    }
    this.statText.setText(Upgrades.summary(lvl));
  }

  buildLevel(L) {
    this.solids = this.physics.add.staticGroup();
    for (const [x, y, w, h] of L.ground) {
      this.solids.create(x + w / 2, y + h / 2, Textures.block(this, 'ground', w, h));
    }
    for (const [x, y, w] of L.platforms) {
      const p = this.solids.create(x + w / 2, y + 10, Textures.block(this, 'plat', w, 20));
      Object.assign(p.body.checkCollision, { down: false, left: false, right: false });
    }

    // moving platforms: immovable bodies that bounce between two points
    this.movers = this.physics.add.group({ allowGravity: false, immovable: true });
    for (const m of L.movers) {
      const img = this.movers.create(m.x + m.w / 2, m.y + 10, Textures.block(this, 'mover', m.w, 20));
      img.body.setAllowGravity(false).setImmovable(true);
      Object.assign(img.body.checkCollision, { down: false, left: false, right: false });
      const a = m.axis === 'x' ? m.x + m.w / 2 : m.y + 10;
      const b = m.axis === 'x' ? m.to + m.w / 2 : m.to + 10;
      img.path = { axis: m.axis, min: Math.min(a, b), max: Math.max(a, b), speed: m.speed };
      const dir = b > a ? 1 : -1;
      if (m.axis === 'x') img.body.setVelocityX(dir * m.speed); else img.body.setVelocityY(dir * m.speed);
      // track rail so players can read where it goes
      const rail = this.add.graphics().setDepth(-1);
      rail.lineStyle(4, 0xffffff, 0.45);
      if (m.axis === 'x') rail.lineBetween(Math.min(a, b), m.y + 10, Math.max(a, b), m.y + 10);
      else rail.lineBetween(m.x + m.w / 2, Math.min(a, b), m.x + m.w / 2, Math.max(a, b));
    }

    // bounce pads
    this.pads = this.physics.add.staticGroup();
    for (const [x, y, w] of L.pads) {
      this.pads.create(x + w / 2, y - 7, Textures.block(this, 'pad', w, 14));
    }

    // spikes: drawn with graphics, deadly zones slightly smaller than the art (forgiving)
    this.hazards = [];
    const sg = this.add.graphics().setDepth(5);
    for (const [x, y, w, dir] of L.spikes) {
      Textures.drawSpikes(sg, x, y, w, dir);
      const z = this.add.zone(x + w / 2, dir === 'up' ? y - 7 : y + 7, w - 8, 12);
      this.physics.add.existing(z, true);
      this.hazards.push(z);
    }

    // goal flag
    const { x: gx, y: gy } = L.goal;
    const pole = this.add.graphics().setDepth(4);
    pole.fillStyle(COLORS.ink, 1).fillRect(gx - 3, gy - 120, 6, 120).fillCircle(gx, gy - 122, 6);
    pole.fillStyle(0xffffff, 1).fillRect(gx - 1, gy - 118, 2, 116);
    const flag = this.add.graphics().setDepth(4);
    flag.fillStyle(COLORS.ink, 1).fillTriangle(0, -2, 62, 20, 0, 42);
    flag.fillStyle(COLORS.flag, 1).fillTriangle(2, 2, 54, 20, 2, 38);
    flag.setPosition(gx + 2, gy - 118);
    this.tweens.add({ targets: flag, scaleX: 0.8, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.flag = flag;
    this.goalZone = this.add.zone(gx + 10, gy - 60, 50, 120);
    this.physics.add.existing(this.goalZone, true);

    // tutorial hints
    for (const [x, y, text] of L.hints || []) {
      this.add.text(x, y, text, {
        fontFamily: 'Arial, sans-serif', fontSize: '20px', color: '#22223b', align: 'center',
        fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.75).setDepth(1);
    }
  }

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
    if (this.dead || this.finished) return;

    // carry the ball along with the moving platform it's standing on
    if (this.riding) {
      this.player.sprite.x += this.riding.body.velocity.x * dt;
      this.riding = null;
    }
    this.player.update(dt, this.readInput());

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

  killPlayer() {
    if (this.dead || this.finished) return;
    this.dead = true;
    this.player.hide();
    this.levelDeaths++;
    this.registry.set('totalDeaths', this.registry.get('totalDeaths') + 1);
    this.leveledUp = this.bounceLevel < Upgrades.MAX_LEVEL;
    if (this.leveledUp) this.bounceLevel++;
    this.updateHud();
    this.time.delayedCall(600, () => this.respawn());
  }

  respawn() {
    const s = this.level.start;
    this.player.setStats(Upgrades.stats(this.bounceLevel));
    this.player.setColor(Upgrades.color(this.bounceLevel));
    this.player.respawnAt(s.x, s.y);
    this.dead = false;
    this.showUpgradeText();
  }

  showUpgradeText() {
    const msg = this.leveledUp
      ? (this.bounceLevel >= Upgrades.MAX_LEVEL ? 'MAX BOUNCE! The rest is skill.' : `BOUNCE UP!  LV ${this.bounceLevel}`)
      : 'Bounce maxed - you got this!';
    const view = this.cameras.main.worldView;
    const tx = Phaser.Math.Clamp(this.player.view.x, view.x + 180, view.right - 180);
    const t = this.add.text(tx, this.player.view.y - 40, msg, {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '22px', color: '#ffffff',
      stroke: '#22223b', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, duration: 1300, ease: 'Cubic.out', onComplete: () => t.destroy() });
  }

  reachGoal() {
    if (this.finished || this.dead) return;
    this.finished = true;
    this.player.body.setVelocity(0, 0);
    this.player.body.setAllowGravity(false);
    const deaths = this.registry.get('levelDeaths');
    deaths[this.levelIndex] = this.levelDeaths;
    this.time.delayedCall(900, () => {
      this.scene.start('LevelComplete', {
        level: this.levelIndex, deaths: this.levelDeaths, bounceLevel: this.bounceLevel,
      });
    });
  }
}
