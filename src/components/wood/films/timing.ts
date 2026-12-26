/**
 * The home films in order. `seconds` is how long each stays on screen; `speed` makes its
 * movements quicker or slower. Kept apart from the 3D code, which loads later.
 */
export const FILMS = [
  { id: 'block', seconds: 8.8, speed: 1.3 },
  { id: 'chair', seconds: 6.6, speed: 1.15 },
  { id: 'table', seconds: 7.2, speed: 1.3 },
  { id: 'sofa', seconds: 7, speed: 1.15 },
  { id: 'bed', seconds: 7.8, speed: 1.35 },
] as const
