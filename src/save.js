// Progress saved in the browser (stars, best times, unlocked levels).
// Wrapped in try/catch so the game still works if storage is blocked.
const Save = {
  KEY: 'rubberComeback.v1',
  data: { levels: {}, unlocked: 1 },

  load() {
    try {
      const raw = window.localStorage.getItem(this.KEY);
      if (raw) this.data = Object.assign({ levels: {}, unlocked: 1 }, JSON.parse(raw));
    } catch (e) { /* storage unavailable: play without saving */ }
    return this.data;
  },

  write() {
    try { window.localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
  },

  level(i) { return this.data.levels[i] || null; },

  isUnlocked(i) { return i < this.data.unlocked; },

  // Record a finished level. Returns { newBestTime, newStars }.
  complete(i, stars, time, deaths) {
    const prev = this.data.levels[i] || { stars: 0, time: Infinity, deaths: Infinity };
    const res = { newBestTime: time < prev.time, newStars: stars > prev.stars };
    this.data.levels[i] = {
      stars: Math.max(prev.stars, stars),
      time: Math.min(prev.time, time),
      deaths: Math.min(prev.deaths, deaths),
    };
    this.data.unlocked = Math.max(this.data.unlocked, Math.min(i + 2, LEVELS.length));
    this.write();
    return res;
  },

  totalStars() {
    return Object.values(this.data.levels).reduce((n, l) => n + (l.stars || 0), 0);
  },
};

function formatTime(sec) {
  if (!isFinite(sec)) return '--:--';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}
