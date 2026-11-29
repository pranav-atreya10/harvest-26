// Loads the game's logic files into Node so levels can be tested without a browser.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = vm.createContext({ console, Math, Set, Map, Array, Object, JSON });
for (const f of ['src/player.js', 'src/world.js', 'src/ghosts.js', 'src/sim.js', 'src/levels.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
}
vm.runInContext('this.API = { TILE, STEP, IN, PHYS, Runner, World, GameSim, LEVELS, MAX_GHOSTS, overlaps }', ctx);
module.exports = ctx.API;
