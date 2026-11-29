// One known solution per level (tile x positions; see solve.js for the actions).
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
];
