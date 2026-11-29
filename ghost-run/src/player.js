// Runner: one simulated character. The player AND every ghost are Runners,
// driven by the exact same step() code, so a ghost fed the same inputs does the same thing.
const STEP = 1 / 60;          // fixed timestep: replays never drift
const IN = { LEFT: 1, RIGHT: 2, JUMP: 4, DOWN: 8 };
const PHYS = {
  W: 22, H: 28,
  GRAV: 1800, MAX_FALL: 900,
  RUN: 190, ACC_GROUND: 2400, ACC_AIR: 1500, DEC_GROUND: 2800, DEC_AIR: 700,
  JUMP_V: 540,        // about 2.5 tiles high
  BOUNCE_V: 720,      // bouncing on a ghost's head: about 4.5 tiles
  CUT: 0.45,          // let go of jump early = shorter hop
  COYOTE: 6, BUFFER: 6, // steps of grace for jumping
};

class Runner {
  constructor(x, y) { this.reset(x, y); }

  reset(x, y) {
    this.x = x; this.y = y; this.w = PHYS.W; this.h = PHYS.H;
    this.prevX = x; this.prevY = y;
    this.vx = 0; this.vy = 0;
    this.onGround = false;
    this.coyote = 0; this.buffer = 0;
    this.prevIn = 0;
    this.jumping = false;
    this.standingOn = null;
    this.ignore = new Set();   // bodies we spawned inside of; ignored until we separate
    this.events = [];
    this.gone = false;
  }

  // input: bitmask of IN flags. solids: other Runners this one can stand on / bump into.
  step(input, world, solids = []) {
    this.events = [];
    if (this.gone) return;
    this.prevX = this.x; this.prevY = this.y;
    const jumpPressed = (input & IN.JUMP) && !(this.prevIn & IN.JUMP);
    this.prevIn = input;

    // ride along with whatever we're standing on
    if (this.standingOn) this.x += this.standingOn.x - this.standingOn.prevX;

    // --- horizontal ---
    const dir = ((input & IN.RIGHT) ? 1 : 0) - ((input & IN.LEFT) ? 1 : 0);
    if (dir !== 0) {
      const acc = (this.onGround ? PHYS.ACC_GROUND : PHYS.ACC_AIR) * STEP;
      if (Math.sign(this.vx) !== dir) this.vx += dir * acc;   // snappy turnaround
      this.vx = clamp(this.vx + dir * acc, -PHYS.RUN, PHYS.RUN);
    } else {
      const dec = (this.onGround ? PHYS.DEC_GROUND : PHYS.DEC_AIR) * STEP;
      this.vx = Math.abs(this.vx) <= dec ? 0 : this.vx - Math.sign(this.vx) * dec;
    }

    // --- jumping (coyote time + jump buffer, counted in steps) ---
    this.coyote = this.onGround ? PHYS.COYOTE : this.coyote - 1;
    this.buffer = jumpPressed ? PHYS.BUFFER : this.buffer - 1;
    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = -PHYS.JUMP_V;
      this.buffer = 0; this.coyote = 0;
      this.jumping = true;
      this.events.push({ type: 'jump' });
    }
    if (this.jumping && !(input & IN.JUMP) && this.vy < 0) { this.vy *= PHYS.CUT; this.jumping = false; }
    if (this.vy >= 0) this.jumping = false;
    this.vy = Math.min(this.vy + PHYS.GRAV * STEP, PHYS.MAX_FALL);

    const wasOnGround = this.onGround;
    const bodies = solids.filter(b => b !== this && !b.gone && !this.ignore.has(b));

    // push out of any body that moved into us
    for (const b of bodies) {
      if (!overlaps(this, b)) continue;
      const pushL = this.x + this.w - b.x, pushR = b.x + b.w - this.x;
      const pushU = this.y + this.h - b.y, pushD = b.y + b.h - this.y;
      const m = Math.min(pushL, pushR, pushU, pushD);
      if (m === pushU) this.y -= pushU;
      else if (m === pushL) this.x -= pushL;
      else if (m === pushR) this.x += pushR;
      else this.y += pushD;
    }

    // --- move X, then resolve ---
    this.x += this.vx * STEP;
    const dx = this.x - this.prevX;
    this.forEachHit(world, bodies, null, (r) => {
      if (dx > 0) this.x = r.x - this.w; else if (dx < 0) this.x = r.x + r.w;
      this.vx = 0;
    });

    // --- move Y, then resolve ---
    const fall = this.vy;
    const yBefore = this.y;
    this.y += this.vy * STEP;
    const dy = this.y - yBefore;
    this.onGround = false;
    this.standingOn = null;
    let landedOn = null;
    this.forEachHit(world, bodies, dy > 0 ? yBefore + this.h : null, (r, body) => {
      if (dy > 0) {
        this.y = r.y - this.h;
        this.vy = 0;
        this.onGround = true;
        if (body) landedOn = body;
      } else if (dy < 0) {
        this.y = r.y + r.h;
        this.vy = 0;
      }
    });

    if (landedOn) this.landOnBody(landedOn, input, fall);
    if (this.onGround && !wasOnGround) this.events.push({ type: 'land', speed: fall });

    // once we're out of a body we spawned inside, it becomes solid to us
    for (const b of [...this.ignore]) if (!overlaps(this, b)) this.ignore.delete(b);

    if (this.y > world.height + 200) this.gone = true;
  }

  // Landing on top of a ghost: BOING, launched higher than a normal jump.
  // Hold DOWN to land softly and stand on it instead.
  landOnBody(body, input, fall) {
    if (input & IN.DOWN) { this.standingOn = body; return; }
    this.vy = -PHYS.BOUNCE_V;
    this.onGround = false;
    this.coyote = 0;
    this.jumping = false;
    this.events.push({ type: 'bounce', on: body });
    body.events.push({ type: 'bounced' });
  }

  // Calls fn(rect, body?) for every solid tile/body we now overlap.
  // landFrom: previous bottom edge when falling (for one-way ledges), else null.
  forEachHit(world, bodies, landFrom, fn) {
    const x0 = Math.floor(this.x / TILE), x1 = Math.floor((this.x + this.w - 0.001) / TILE);
    const y0 = Math.floor(this.y / TILE), y1 = Math.floor((this.y + this.h - 0.001) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const r = { x: tx * TILE, y: ty * TILE, w: TILE, h: TILE };
        if (world.isSolid(tx, ty)) { if (overlaps(this, r)) fn(r, null); }
        else if (landFrom !== null && world.isOneWay(tx, ty) && landFrom <= r.y + 0.01) {
          if (overlaps(this, r)) fn(r, null);
        }
      }
    }
    for (const b of bodies) if (overlaps(this, b)) fn(b, b);
  }
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
