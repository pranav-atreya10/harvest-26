// Design system: one place for colors, type and UI pieces, so every screen matches.
// Warm dark palette (Anthropic brand colors), editorial serif headlines, clean sans UI, mono for keys and numbers.
const C = {
  canvas: 0x141413, surface: 0x1c1b19, line: 0x34322d, lineSoft: 0x26251f,
  text: '#faf9f5', muted: '#b0aea5', faint: '#75736b',
  textHex: 0xfaf9f5, mutedHex: 0xb0aea5,
  orange: 0xd97757, blue: 0x6a9bcc, green: 0x8fa872,
};
const TYPE = {
  serif: 'Lora, Georgia, serif',
  sans: 'Poppins, Arial, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", Menlo, monospace',
};

const UI = {
  // Text that stays sharp when the game is scaled up (rendered at 2x).
  text(scene, x, y, str, { font = 'sans', size = 16, color = C.text, weight = '500', style = 'normal', align = 'left', spacing = 0, lineSpacing = 0, origin = [0, 0] } = {}) {
    const t = scene.add.text(x, y, str, {
      fontFamily: TYPE[font], fontSize: `${size}px`, color, fontStyle: style === 'italic' ? `italic ${weight}` : weight,
      align, resolution: 2, lineSpacing,
    }).setOrigin(origin[0], origin[1]);
    if (spacing) t.setLetterSpacing(spacing);
    return t;
  },

  // Small uppercase label with wide tracking, e.g. "LEVEL 03".
  overline(scene, x, y, str, opts = {}) {
    return UI.text(scene, x, y, str.toUpperCase(), Object.assign({ font: 'mono', size: 12, color: C.muted, spacing: 2 }, opts));
  },

  // A keyboard key cap: [ R ]
  kbd(scene, x, y, label, { origin = 0 } = {}) {
    const t = UI.text(scene, 0, 0, label, { font: 'mono', size: 12, color: C.text });
    const w = Math.max(22, t.width + 14), h = 22;
    const g = scene.add.graphics();
    g.fillStyle(C.surface, 1).fillRoundedRect(0, 0, w, h, 4);
    g.lineStyle(1, C.line, 1).strokeRoundedRect(0.5, 0.5, w - 1, h - 1, 4);
    g.lineStyle(1, C.line, 1).lineBetween(3, h - 0.5, w - 3, h - 0.5);
    t.setPosition(w / 2, h / 2 - 0.5).setOrigin(0.5);
    const c = scene.add.container(x - w * origin, y, [g, t]);
    c.width = w; c.height = h;
    return c;
  },

  // A row of "key + description" hints, laid out left to right.
  hints(scene, x, y, pairs, { align = 'left', gap = 22 } = {}) {
    const row = scene.add.container(0, y);
    let cx = 0;
    for (const [keys, label] of pairs) {
      for (const k of [].concat(keys)) {
        const kc = UI.kbd(scene, cx, 0, k); row.add(kc); cx += kc.width + 4;
      }
      const t = UI.text(scene, cx + 4, 11, label, { size: 12, color: C.muted, origin: [0, 0.5] });
      row.add(t); cx += t.width + 4 + gap;
    }
    const width = cx - gap;
    row.x = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
    return row;
  },

  // Flat button: primary = light fill, dark text; secondary = 1px outline.
  button(scene, x, y, label, { primary = true, key = null, w = 200, h = 44 } = {}) {
    const c = scene.add.container(x, y);
    const g = scene.add.graphics();
    const draw = (hover) => {
      g.clear();
      if (primary) g.fillStyle(hover ? 0xffffff : C.textHex, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 6);
      else {
        g.fillStyle(hover ? C.surface : C.canvas, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 6);
        g.lineStyle(1, hover ? C.mutedHex : C.line, 1).strokeRoundedRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1, 6);
      }
    };
    draw(false);
    const t = UI.text(scene, 0, 0, label, { size: 15, weight: '600', color: primary ? '#141413' : C.text, origin: [0.5, 0.5] });
    c.add([g, t]);
    if (key) {
      const k = UI.text(scene, w / 2 - 14, 0, key, { font: 'mono', size: 11, color: primary ? '#75736b' : C.faint, origin: [1, 0.5] });
      c.add(k);
      t.x -= 10;
    }
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => draw(true));
    c.on('pointerout', () => draw(false));
    c.on('pointerdown', () => scene.tweens.add({ targets: c, scale: 0.98, duration: 70, yoyo: true }));
    return c;
  },

  // Hairline divider.
  rule(scene, x1, y, x2, color = C.line) {
    return scene.add.graphics().lineStyle(1, color, 1).lineBetween(x1, y + 0.5, x2, y + 0.5);
  },

  // Quiet background: flat warm black, a soft light spot and a faint dot grid for depth.
  backdrop(scene, W = 960, H = 544) {
    const g = scene.add.graphics().setDepth(-100);
    g.fillStyle(C.canvas, 1).fillRect(0, 0, W, H);
    for (let r = 420; r > 0; r -= 20) g.fillStyle(0xfaf9f5, 0.0045).fillCircle(W * 0.5, H * 0.18, r);
    g.fillStyle(0xfaf9f5, 0.05);
    for (let x = 16; x < W; x += 32) for (let y = 16; y < H; y += 32) g.fillRect(x, y, 1, 1);
    return g;
  },

  // Fade + small rise, staggered.
  reveal(scene, targets, { delay = 0, stagger = 80, rise = 12 } = {}) {
    [].concat(targets).forEach((t, i) => {
      t.setAlpha(0); t.y += rise;
      scene.tweens.add({ targets: t, alpha: 1, y: t.y - rise, duration: 600, delay: delay + i * stagger, ease: 'Expo.Out' });
    });
  },
};
