// GameSim: runs one level. Every step, the ghosts move first (oldest first), then the player.
// Each ghost can only bump into OLDER ghosts -- exactly what it could bump into when it was
// the player -- so its replay matches what you did.
class GameSim {
  constructor(level) {
    this.world = new World(level);
    this.ghosts = [];
    this.player = new Runner(0, 0);
    this.recorder = new InputRecorder();
    this.nextGhostId = 0;
    this.startAttempt();
  }

  startAttempt() {
    const s = this.world.start;
    this.t = 0;
    this.world.reset();
    this.recorder.clear();
    const all = [...this.ghosts.map(g => g.runner), this.player];
    all.forEach(r => r.reset(s.x, s.y));
    // everyone spawns in the same spot: ignore each other until separated
    all.forEach((r, i) => all.slice(0, i).forEach(o => r.ignore.add(o)));
    this.done = false;
  }

  // Ends the current attempt. Returns the new ghost (or null if keepGhost is false).
  endAttempt(keepGhost = true) {
    const inputs = this.recorder.take();
    let ghost = null, dropped = null;
    if (keepGhost && inputs.length > 0) {
      if (this.ghosts.length >= MAX_GHOSTS) dropped = this.ghosts.shift();
      const color = GHOST_COLORS[this.nextGhostId % GHOST_COLORS.length];
      ghost = new Ghost(inputs, color, this.nextGhostId++);
      this.ghosts.push(ghost);
    }
    this.startAttempt();
    return { ghost, dropped };
  }

  clearGhosts() {
    this.ghosts = [];
    this.nextGhostId = 0;
    this.recorder.clear();
    this.startAttempt();
  }

  // One fixed step. Returns 'dead', 'win' or null.
  step(input) {
    if (this.done) return null;
    const older = [];
    for (const g of this.ghosts) {
      g.runner.step(g.inputAt(this.t), this.world, older);
      older.push(g.runner);
    }
    this.recorder.record(input);
    this.player.step(input, this.world, older);
    this.world.update([...older, this.player]);
    this.t++;

    const p = this.player;
    if (p.gone || this.world.spikes.some(s => overlaps(p, s))) { this.done = true; return 'dead'; }
    if (overlaps(p, this.world.goal)) { this.done = true; return 'win'; }
    return null;
  }
}
