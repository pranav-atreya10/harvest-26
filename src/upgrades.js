// The "Bounce Back" upgrade system.
// Each death in a level raises your bounce level by 1 (up to MAX_LEVEL).
// The bounce level resets at the start of every level, so each level has to be earned.
const Upgrades = {
  MAX_LEVEL: 8,

  BASE: { jumpVelocity: 540, bounce: 0.32, airControl: 0.55, padVelocity: 820 },
  PER_LEVEL: { jumpVelocity: 28, bounce: 0.05, airControl: 0.045, padVelocity: 22 },

  // Ball color shifts from coral -> orange -> gold -> lime as you power up.
  COLORS: [0xff5e5b, 0xff6b4a, 0xff7d3c, 0xff9233, 0xffa62b, 0xffbb24, 0xf2cf1f, 0xb9e03a, 0x5ff08a],

  stats(level) {
    const l = Phaser.Math.Clamp(level, 0, this.MAX_LEVEL);
    const s = { level: l };
    for (const k in this.BASE) s[k] = this.BASE[k] + this.PER_LEVEL[k] * l;
    return s;
  },

  color(level) {
    return this.COLORS[Phaser.Math.Clamp(level, 0, this.MAX_LEVEL)];
  },

  // Short human-readable summary for the HUD.
  summary(level) {
    const s = this.stats(level), b = this.BASE;
    const pct = (v, base) => Math.round((v / base - 1) * 100);
    return `JUMP +${pct(s.jumpVelocity, b.jumpVelocity)}%   ` +
           `BOUNCE ${Math.round(s.bounce * 100)}%   ` +
           `AIR +${pct(s.airControl, b.airControl)}%`;
  },
};
