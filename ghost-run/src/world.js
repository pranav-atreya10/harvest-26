// The level grid: walls, spikes, start and goal. Pure logic, no drawing.
const TILE = 32;

class World {
  constructor(level) {
    this.level = level;
    this.grid = level.map.map(row => row.split(''));
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;
    this.spikes = [];
    for (let ty = 0; ty < this.rows; ty++) {
      for (let tx = 0; tx < this.cols; tx++) {
        const c = this.grid[ty][tx];
        const px = tx * TILE, py = ty * TILE;
        if (c === 'P') this.start = { x: px + (TILE - PHYS.W) / 2, y: py + TILE - PHYS.H };
        else if (c === 'G') this.goal = { x: px + 4, y: py - TILE, w: TILE - 8, h: TILE * 2 };
        else if (c === '^') this.spikes.push({ x: px + 4, y: py + TILE - 14, w: TILE - 8, h: 14, dir: 'up' });
        else if (c === 'v') this.spikes.push({ x: px + 4, y: py, w: TILE - 8, h: 14, dir: 'down' });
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
    return this.char(tx, ty) === '#';
  }

  // One-way ledges: only solid when landing on them from above.
  isOneWay(tx, ty) { return this.char(tx, ty) === '-'; }

  // Everything that changes over a run goes back to how it started.
  reset() {}

  update(bodies) {}
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
