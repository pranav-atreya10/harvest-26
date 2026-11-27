// The main gameplay scene: builds a level from LEVELS data and runs it.
const BASE_STATS = { jumpVelocity: 540, bounce: 0.32, airControl: 0.55, padVelocity: 820 };

class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.dead = false;
    this.finished = false;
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

    this.player = new Player(this, L.start.x, L.start.y, BASE_STATS);
    this.physics.add.collider(this.player.sprite, this.solids);
    this.physics.add.overlap(this.player.sprite, this.hazards, () => this.killPlayer());
    this.physics.add.overlap(this.player.sprite, this.goalZone, () => this.reachGoal());

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE,R');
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
    if (this.dead || this.finished) return;

    this.player.update(dt, this.readInput());

    if (this.player.sprite.y > 620) this.killPlayer();
    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) this.killPlayer();
  }

  killPlayer() {
    if (this.dead || this.finished) return;
    this.dead = true;
    this.player.hide();
    this.time.delayedCall(600, () => this.respawn());
  }

  respawn() {
    const s = this.level.start;
    this.player.respawnAt(s.x, s.y);
    this.dead = false;
  }

  reachGoal() {
    if (this.finished || this.dead) return;
    this.finished = true;
    this.player.body.setVelocity(0, 0);
    this.time.delayedCall(800, () => {
      const next = this.levelIndex + 1;
      if (next < LEVELS.length) this.scene.restart({ level: next });
      else this.scene.start('Title');
    });
  }
}
