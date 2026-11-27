// Level data. Coordinates are in pixels; the screen is 960x540 and ground level is y=480.
//   ground:    solid blocks          [x, y, w, h]
//   platforms: thin one-way ledges   [x, y, w]          (you can jump up through them)
//   movers:    moving ledges         {x, y, w, axis: 'x'|'y', to, speed}  (travel from x/y to `to`)
//   pads:      yellow bounce pads    [x, y, w]          (y = surface the pad sits on)
//   spikes:    rows of spikes        [x, y, w, 'up'|'down']
//   goal:      flag                  {x, y}             (y = surface the flag stands on)
//   hints:     tutorial text         [x, y, text]
const LEVELS = [
  {
    name: 'Hello, Ball',
    width: 1800,
    sky: [0x6ee7ff, 0xfff3b0],
    start: { x: 80, y: 440 },
    ground: [[0, 480, 560, 60], [640, 480, 440, 60], [1160, 480, 640, 60]],
    platforms: [[760, 390, 120]],
    movers: [],
    pads: [],
    spikes: [[1320, 480, 60, 'up']],
    goal: { x: 1700, y: 480 },
    hints: [
      [150, 340, '← →  or  A D  to roll'],
      [480, 300, 'SPACE to jump'],
      [900, 280, 'Hold SPACE to jump higher'],
      [1350, 330, 'Spikes pop you...\n...but you come back BOUNCIER!'],
    ],
  },
];
