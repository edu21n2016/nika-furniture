// Helpers shared by the wood-dust background, the intro and the particle headings.

export const random = (min: number, max: number) => min + Math.random() * (max - min)
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const easeOut = (value: number) => 1 - Math.pow(1 - value, 3)

/** Warm timber tones, darkest to lightest. */
export const WOOD = ['124, 74, 38', '150, 88, 44', '166, 109, 58', '194, 151, 92']

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Canvas pixel density, capped so large screens stay smooth. */
export const pixelDensity = () => Math.min(window.devicePixelRatio || 1, 1.5)

/** A start point just outside a w×h box, on a random edge. */
export function edgePoint(width: number, height: number, reach = 120): [number, number] {
  switch (Math.floor(Math.random() * 4)) {
    case 0:
      return [random(-reach, -10), random(0, height)]
    case 1:
      return [random(width + 10, width + reach), random(0, height)]
    case 2:
      return [random(0, width), random(-reach, -10)]
    default:
      return [random(0, width), random(height + 10, height + reach)]
  }
}

/** Opaque pixels of a mask canvas, sampled every `step` pixels. */
export function samplePoints(context: CanvasRenderingContext2D, width: number, height: number, step = 2, test?: (r: number, g: number, b: number, a: number) => boolean) {
  const data = context.getImageData(0, 0, width, height).data
  const points: Array<[number, number]> = []
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4
      if (test ? test(data[i], data[i + 1], data[i + 2], data[i + 3]) : data[i + 3] > 120) points.push([x, y])
    }
  }
  return points
}

// The intro tells the rest of the page when it has finished, so the hero video can
// start from its first frame instead of playing unseen behind the splash.
let introPlaying = false
const INTRO_DONE = 'anika:intro-done'

export const isIntroPlaying = () => introPlaying
export function setIntroPlaying(playing: boolean) {
  introPlaying = playing
  if (!playing) window.dispatchEvent(new Event(INTRO_DONE))
}
export function onIntroDone(callback: () => void) {
  window.addEventListener(INTRO_DONE, callback)
  return () => window.removeEventListener(INTRO_DONE, callback)
}
