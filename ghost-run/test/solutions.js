// One known solution per level (x positions are in tiles; see solve.js for the actions).
// Every run except the last ends with R or a death, and becomes a ghost.
module.exports = [
  // 1 Hold the Door: ghost stands on the plate, player walks through
  [
    [['to', 10.5], ['stop'], ['wait', 10]],
    [['to', 27]],
  ],
  // 2 Head Start: ghost waits by the wall, player bounces off its head
  [
    [['to', 20.4], ['stop'], ['wait', 5]],
    [['wait', 50], ['to', 19.3], ['jump', 12], ['to', 21.3], ['to', 27]],
  ],
  // 3 Stepping Stone: ghost dies in the spikes, player bounces off it
  [
    [['to', 7.6], ['jump', 14], ['to', 20]],
    [['wait', 40], ['to', 7.6], ['jump', 14], ['to', 25.5]],
  ],
  // 4 Double Doors
  [
    [['to', 8.5], ['stop'], ['wait', 5]],
    [['to', 18.5], ['stop'], ['wait', 5]],
    [['to', 27.5]],
  ],
  // 5 Relay
  [
    [['to', 7.5], ['stop'], ['wait', 5]],
    [['to', 20.4], ['stop'], ['wait', 5]],
    [['wait', 60], ['to', 6.0], ['jump', 10], ['to', 19.2], ['jump', 12], ['to', 21.6], ['to', 26.5]],
  ],
  // 6 Tower
  [
    [['to', 9.4], ['stop'], ['wait', 5]],
    [['wait', 40], ['to', 7.6], ['jump', 12], ['to', 10.8], ['stop'], ['wait', 60]],
    [['wait', 40], ['to', 7.6], ['jump', 12], ['to', 26.5]],
  ],
  // 7 Spike Bridge
  [
    [['to', 6.2], ['jump', 14], ['to', 20]],
    [['wait', 60], ['to', 6.2], ['jump', 14], ['to', 16.5], ['stop'], ['wait', 60]],
    [['wait', 60], ['to', 6.2], ['jump', 14], ['to', 26.5]],
  ],
  // 8 Every Failure
  [
    [['to', 5.2], ['jump', 14], ['to', 20]],
    [['wait', 60], ['to', 5.2], ['jump', 14], ['to', 14.5], ['stop'], ['wait', 60]],
    [['wait', 80], ['to', 5.2], ['jump', 14], ['to', 13.2], ['jump', 10], ['to', 22.4], ['stop'], ['wait', 60]],
    [['wait', 100], ['to', 5.2], ['jump', 14], ['to', 13.2], ['jump', 10], ['to', 21.3], ['jump', 12], ['to', 27.5]],
  ],
];
