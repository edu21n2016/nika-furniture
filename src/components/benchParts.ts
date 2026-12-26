/** Made with the pictures: each part's place on its third of the bench, in percent of the width (left, width) and height (top). */
export const BENCH_PARTS = {
  boards: [
    { name: 'shadow', left: 9.4, top: 56.62, width: 85.9, size: [859, 118] },
    { name: 'boards', left: 9, top: 38.18, width: 80, size: [800, 235] },
    { name: 'log', left: 35.5, top: 12.06, width: 42.2, size: [422, 291] },
    { name: 'saw', left: 7.3, top: 61.82, width: 39.3, size: [393, 85] },
  ],
  making: [
    { name: 'shadow', left: 4.8, top: 54.37, width: 93.5, size: [935, 145] },
    { name: 'right', left: 45, top: 22.81, width: 18.1, size: [181, 363] },
    { name: 'seat', left: 17.6, top: 41.13, width: 42.6, size: [426, 122] },
    { name: 'back', left: 14.8, top: 5.91, width: 32.6, size: [326, 336] },
    { name: 'left', left: 14, top: 27.3, width: 18.1, size: [181, 363] },
    { name: 'saw', left: 64.3, top: 41.84, width: 28.6, size: [286, 213] },
    { name: 'slats', left: 63.7, top: 59.22, width: 28.6, size: [286, 98] },
    { name: 'blade', left: 69.3, top: 31.68, width: 18, size: [180, 212] },
    { name: 'curls', left: 4.6, top: 64.66, width: 66, size: [660, 55] },
    { name: 'plane', left: 1.3, top: 60.05, width: 21.7, size: [217, 91] },
  ],
  chair: [
    { name: 'shadow', left: 17.3, top: 54.37, width: 81, size: [810, 131] },
    { name: 'wood', left: 24.7, top: 6.03, width: 48.3, size: [483, 542] },
    { name: 'seatpad', left: 29.4, top: 34.63, width: 40.6, size: [406, 138] },
    { name: 'backpad', left: 28, top: 8.16, width: 31, size: [310, 258] },
    { name: 'pillow', left: 41.2, top: 18.68, width: 19.2, size: [192, 157] },
    { name: 'table', left: 73.5, top: 28.72, width: 20.2, size: [202, 283] },
    { name: 'plant', left: 5.1, top: 22.81, width: 21.8, size: [218, 374] },
  ],
} as const
