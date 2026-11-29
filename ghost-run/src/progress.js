// Remembers which levels you've unlocked (in this browser). Safe if storage is blocked.
const Progress = {
  KEY: 'ghostRun.v1',
  unlocked: 1,
  load() {
    try { this.unlocked = Math.max(1, JSON.parse(localStorage.getItem(this.KEY) || '{}').unlocked || 1); } catch (e) { /* ignore */ }
  },
  unlock(levelsBeaten) {
    this.unlocked = Math.min(LEVELS.length, Math.max(this.unlocked, levelsBeaten + 1));
    try { localStorage.setItem(this.KEY, JSON.stringify({ unlocked: this.unlocked })); } catch (e) { /* ignore */ }
  },
};
