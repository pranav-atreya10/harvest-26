// Check: a ghost replaying a run ends up exactly where the player did.
const { GameSim, LEVELS, IN } = require('./load');
const sim = new GameSim(LEVELS[0]);
const script = [];
for (let i = 0; i < 200; i++) script.push(IN.RIGHT | (i % 50 < 12 ? IN.JUMP : 0));
const trail = [];
for (const inp of script) { if (sim.done) break; sim.step(inp); trail.push([sim.player.x, sim.player.y]); }
sim.endAttempt(true);
let maxErr = 0;
console.log('recorded steps:', trail.length);
for (let i = 0; i < trail.length; i++) {
  sim.step(0);
  const g = sim.ghosts[0].runner;
  maxErr = Math.max(maxErr, Math.abs(g.x - trail[i][0]), Math.abs(g.y - trail[i][1]));
}
console.log('player ended at', trail[trail.length - 1].map(Math.round), '| ghost max drift:', maxErr);
console.log(maxErr === 0 ? 'PASS: replay is exact' : 'FAIL: replay drifted');
