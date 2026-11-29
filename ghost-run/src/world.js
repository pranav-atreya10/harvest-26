// The level grid: walls, spikes, start and goal. Pure logic, no drawing.
const TILE = 32;

class World {
  constructor(level) {
    this.level = level;
    this.grid = level.map.map(row => row.split(''));
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;
    this.spikes = [];
    this.plates = [];   // a, b, c...: pressure plates
    this.doors = {};    // A, B, C...: doors, open while any plate with the same letter is pressed
    for (let ty = 0; ty < this.rows; ty++) {
      for (let tx = 0; tx < this.cols; tx++) {
        const c = this.grid[ty][tx];
        const px = tx * TILE, py = ty * TILE;
        if (c === 'P') this.start = { x: px + (TILE - PHYS.W) / 2, y: py + TILE - PHYS.H };
        else if (c === 'G') this.goal = { x: px + 4, y: py - TILE, w: TILE - 8, h: TILE * 2 };
        else if (c === '^') this.spikes.push({ x: px + 4, y: py + TILE - 14, w: TILE - 8, h: 14, dir: 'up' });
        else if (c === 'v') this.spikes.push({ x: px + 4, y: py, w: TILE - 8, h: 14, dir: 'down' });
        else if (c >= 'a' && c <= 'e') {
          this.plates.push({ id: c.toUpperCase(), x: px + 3, y: py + TILE - 6, w: TILE - 6, h: 6, tx, ty, pressed: false });
        } else if (c >= 'A' && c <= 'E') {
          const d = this.doors[c] || (this.doors[c] = { id: c, tiles: [], open: false });
          d.tiles.push({ tx, ty, x: px, y: py, w: TILE, h: TILE });
        }
      }
    }
  }

  get width() { return this.cols * TILE; }
  get height() { return this.rows * TILE; }

  char(tx, ty) {
    if (tx < 0 || tx >= this.cols) return '#';   // side walls
    if (ty < 0 || ty >= this.rows) return '.';   // open top and bottom (you can fall out)
    return this.grid[ty][tx];
  }

  isSolid(tx, ty) {
    const c = this.char(tx, ty);
    if (c === '#') return true;
    if (c >= 'A' && c <= 'E') return !this.doors[c].open;
    return false;
  }

  // One-way ledges: only solid when landing on them from above.
  isOneWay(tx, ty) { return this.char(tx, ty) === '-'; }

  // Everything that changes over a run goes back to how it started.
  reset() {
    this.events = [];
    for (const p of this.plates) p.pressed = false;
    for (const id in this.doors) this.doors[id].open = false;
  }

  // Called after everyone has moved: plates are pressed by anything standing on them,
  // and a door is open while any of its plates is pressed.
  update(bodies) {
    this.events = [];
    const live = bodies.filter(b => !b.gone);
    for (const p of this.plates) {
      const was = p.pressed;
      p.pressed = live.some(b => overlaps(b, p));
      if (was !== p.pressed) this.events.push({ type: 'plate', down: p.pressed, plate: p });
    }
    for (const id in this.doors) {
      const d = this.doors[id];
      const pressed = this.plates.some(p => p.id === id && p.pressed);
      // never slam shut on someone standing in the doorway
      const blocked = d.open && live.some(b => d.tiles.some(t => overlaps(b, t)));
      const was = d.open;
      d.open = pressed || blocked;
      if (was !== d.open) this.events.push({ type: 'door', open: d.open, door: d });
    }
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
