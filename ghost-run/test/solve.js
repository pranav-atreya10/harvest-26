// Plays scripted solutions through the real game logic to prove each level can be beaten.
// A solution is a list of runs; each run is a list of [action, arg] steps the "bot" follows.
//   ['to', x]     walk until the player's center reaches x (tile units)
//   ['jump', n]   hold jump for n steps (while still walking in the current direction)
//   ['wait', n]   do nothing for n steps
//   ['hold', bits, n] hold raw input bits for n steps
// Every run but the last ends with R (it becomes a ghost). The last run must reach the goal.
const { GameSim, LEVELS, IN, TILE, PHYS } = require('./load');

function playRun(sim, actions, maxSteps = 2400) {
  let dir = 0, result = null, steps = 0;
  const cx = () => (sim.player.x + PHYS.W / 2) / TILE;
  const go = (bits) => { result = sim.step(bits); steps++; return result || steps > maxSteps; };
  for (const [a, x, n] of actions) {
    if (a === 'to') {
      dir = x > cx() ? IN.RIGHT : IN.LEFT;
      while (dir === IN.RIGHT ? cx() < x : cx() > x) if (go(dir)) return result;
    } else if (a === 'jump') {
      for (let i = 0; i < x; i++) if (go(dir | IN.JUMP)) return result;
    } else if (a === 'stop') { dir = 0;
    } else if (a === 'wait') {
      for (let i = 0; i < x; i++) if (go(0)) return result;
    } else if (a === 'hold') {
      for (let i = 0; i < n; i++) if (go(x)) return result;
    }
  }
  return result;
}

function solve(levelIndex, runs, { verbose = false } = {}) {
  const sim = new GameSim(LEVELS[levelIndex]);
  let last = null;
  runs.forEach((actions, i) => {
    last = playRun(sim, actions);
    const p = sim.player;
    if (verbose) console.log(`  run ${i + 1}: ${last || 'still going'} at tile (${((p.x + PHYS.W / 2) / TILE).toFixed(1)}, ${((p.y + PHYS.H) / TILE).toFixed(1)}) t=${sim.t}`);
    if (i < runs.length - 1) sim.endAttempt(true);
  });
  return { win: last === 'win', ghosts: runs.length - 1 };
}

module.exports = { solve };
if (require.main === module) {
  const S = require('./solutions');
  let ok = true;
  S.forEach((runs, i) => {
    const r = solve(i, runs, { verbose: process.argv.includes('-v') });
    console.log(`Level ${i + 1} (${LEVELS[i].name}): ${r.win ? 'SOLVED' : 'NOT SOLVED'} with ${r.ghosts} ghost(s)`);
    ok = ok && r.win;
  });
  process.exit(ok ? 0 : 1);
}
