// The rubber ball. Physics lives on an invisible square body; the visible ball is a
// separate container so we can squash and stretch it without messing up collisions.
const PLAYER = {
  maxSpeed: 280,
  groundAccel: 2400,
  groundDecel: 2800,
  airDecel: 500,
  maxFall: 950,
  radius: 16,
  coyoteTime: 0.1,   // seconds you can still jump after leaving the ground
  jumpBuffer: 0.12,  // seconds a jump press is remembered before landing
  minBounce: 150,    // landing bounces weaker than this are ignored (ball settles)
};

class Player {
  constructor(scene, x, y, stats) {
    this.scene = scene;
    this.stats = stats;

    this.sprite = scene.physics.add.image(x, y, 'hitbox').setVisible(false);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setMaxVelocity(2000, PLAYER.maxFall);
    this.sprite.setDepth(10);

    this.view = scene.add.container(x, y).setDepth(10);
    this.aura = scene.add.graphics();   // glow that grows with bounce level
    this.ball = scene.add.container(0, 0); // the part that squashes and stretches
    this.gfx = scene.add.graphics();
    this.face = scene.add.container(0, -2);
    const eyes = scene.add.graphics();
    eyes.fillStyle(0xffffff, 1).fillCircle(-5, 0, 4.8).fillCircle(5, 0, 4.8);
    this.pupils = scene.add.graphics();
    this.pupils.fillStyle(COLORS.ink, 1).fillCircle(-4.4, 0.6, 2.6).fillCircle(5.6, 0.6, 2.6);
    this.pupils.fillStyle(0xffffff, 1).fillCircle(-3.6, -0.5, 0.9).fillCircle(6.4, -0.5, 0.9);
    this.face.add([eyes, this.pupils]);
    this.ball.add([this.gfx, this.face]);
    this.view.add([this.aura, this.ball]);
    this.color = COLORS.ball;
    this.redraw();
    this.squashTween = null;
    this.startBlinking();

    this.resetState();
  }

  resetState() {
    this.coyote = 0;
    this.buffer = 0;
    this.airTime = 0;
    this.prevVy = 0;
    this.jumping = false;
    this.padHit = null;
    if (this.squashTween) this.squashTween.stop();
    this.squash = 0;
  }

  setStats(stats) {
    this.stats = stats;
    const a = this.aura.clear(), lvl = stats.level || 0;
    if (lvl > 0) {
      a.fillStyle(0xffffff, 0.12 + lvl * 0.03).fillCircle(0, 0, PLAYER.radius + 4 + lvl * 1.2);
      a.lineStyle(2, 0xffffff, 0.25 + lvl * 0.06).strokeCircle(0, 0, PLAYER.radius + 5 + lvl * 1.2);
    }
  }

  setColor(color) { this.color = color; this.redraw(); }

  redraw() {
    this.gfx.clear();
    Textures.drawBall(this.gfx, 0, 0, PLAYER.radius, this.color, 'none');
  }

  // Blink every few seconds -- small thing, makes the ball feel alive.
  startBlinking() {
    const blink = () => {
      if (!this.face.scene) return;
      this.scene.tweens.add({ targets: this.face, scaleY: 0.1, duration: 70, yoyo: true });
      this.scene.time.delayedCall(Phaser.Math.Between(1800, 4200), blink);
    };
    this.scene.time.delayedCall(1500, blink);
  }

  get body() { return this.sprite.body; }

  update(dt, input) {
    const body = this.body;
    const s = this.stats;

    // --- bounce pads (flagged by the scene's collider) ---
    if (this.padHit) {
      body.setVelocityY(-(this.padHit.power || s.padVelocity));
      this.onPad(this.padHit);
      this.padHit = null;
      this.coyote = 0;
      this.airTime = 0;
      this.jumping = false;
      this.prevVy = body.velocity.y;
      this.syncView(dt);
      return;
    }

    const onGround = body.blocked.down || body.touching.down;

    // --- landing: the ball always bounces a little ---
    if (onGround) {
      if (this.airTime > 0.08 && this.prevVy > 80) this.land(this.prevVy);
      this.airTime = 0;
      this.coyote = PLAYER.coyoteTime;
    } else {
      this.airTime += dt;
      this.coyote -= dt;
    }

    // --- horizontal movement ---
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let vx = body.velocity.x;
    if (dir !== 0) {
      const accel = PLAYER.groundAccel * (onGround ? 1 : s.airControl);
      vx = Phaser.Math.Clamp(vx + dir * accel * dt, -PLAYER.maxSpeed, PLAYER.maxSpeed);
      // turning around is snappier
      if (Math.sign(vx) !== dir) vx += dir * accel * dt;
    } else {
      const decel = (onGround ? PLAYER.groundDecel : PLAYER.airDecel) * dt;
      vx = Math.abs(vx) <= decel ? 0 : vx - Math.sign(vx) * decel;
    }
    body.setVelocityX(vx);

    // --- jumping (with coyote time + jump buffer) ---
    if (input.jumpPressed) this.buffer = PLAYER.jumpBuffer;
    else this.buffer -= dt;

    if (this.buffer > 0 && this.coyote > 0) {
      // "bounce-jump": jumping right as you bounce keeps a bit of the bounce
      const carry = Math.min(Math.max(0, -body.velocity.y) * 0.2, 60);
      body.setVelocityY(-(s.jumpVelocity + carry));
      this.buffer = 0;
      this.coyote = 0;
      this.jumping = true;
      this.onJump();
    }

    // variable jump height: let go early for a short hop
    if (this.jumping && !input.jumpHeld && body.velocity.y < 0) {
      body.setVelocityY(body.velocity.y * 0.45);
      this.jumping = false;
    }
    if (body.velocity.y >= 0) this.jumping = false;

    this.prevVy = body.velocity.y;
    this.syncView(dt);
  }

  land(speed) {
    const bounceV = speed * this.stats.bounce;
    if (bounceV > PLAYER.minBounce) this.body.setVelocityY(-bounceV);
    this.onLand(speed);
  }

  // Squash: >0 = flattened, <0 = stretched. Elastic ease makes it wobble like jelly.
  squashBy(amount, duration = 420) {
    if (this.squashTween) this.squashTween.stop();
    this.squash = amount;
    this.squashTween = this.scene.tweens.add({ targets: this, squash: 0, duration, ease: 'Elastic.Out', easeParams: [1.2, 0.35] });
  }

  onLand(speed) {
    const power = Phaser.Math.Clamp(speed / 900, 0, 1);
    this.squashBy(0.12 + power * 0.38);
    if (speed > 160) Sfx.boing(power);
    this.scene.dustPuff(this.body.center.x, this.body.bottom, Math.round(3 + power * 10));
  }

  onJump() {
    this.squashBy(-0.3, 360);
    Sfx.jump();
    this.scene.dustPuff(this.body.center.x, this.body.bottom, 4);
  }

  onPad(pad) {
    this.squashBy(-0.45, 600);
    Sfx.pad();
    this.scene.padBoing(pad);
  }

  // Make the visible ball follow the physics body.
  syncView() {
    const b = this.body;
    // stretch along the direction of fast vertical motion, plus the landing squash
    const stretch = Phaser.Math.Clamp(Math.abs(b.velocity.y) / 1600, 0, 0.22);
    let sy = (1 + stretch) * (1 - this.squash);
    let sx = (1 - stretch * 0.6) * (1 + this.squash);
    sy = Phaser.Math.Clamp(sy, 0.5, 1.6);
    sx = Phaser.Math.Clamp(sx, 0.6, 1.6);
    this.ball.setScale(sx, sy);
    this.view.x = b.center.x;
    // keep the bottom of the ball planted while squashing
    this.view.y = b.center.y - 2 + PLAYER.radius * (1 - sy);
    const look = Phaser.Math.Clamp(b.velocity.x / PLAYER.maxSpeed, -1, 1);
    this.face.x = look * 4;
    this.face.y = -2 + Phaser.Math.Clamp(b.velocity.y / 900, -1, 1) * 2;
  }

  hide() { this.view.setVisible(false); this.body.enable = false; }

  respawnAt(x, y) {
    this.body.enable = true;
    this.body.reset(x, y);
    this.resetState();
    this.view.setVisible(true);
    this.view.setScale(0);
    this.scene.tweens.add({ targets: this.view, scale: 1, duration: 450, ease: 'Back.Out' });
    this.syncView();
  }
}
