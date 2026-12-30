export const random = (min: number, max: number) => min + Math.random() * (max - min)
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

/** Timber tones as r,g,b, darkest to lightest. */
export const WOOD = ['96,54,27', '142,86,44', '178,116,63', '201,150,98']

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Canvas pixel density, capped so cheap phones and large screens stay smooth. */
export const pixelDensity = () => Math.min(window.devicePixelRatio || 1, 1.5)

/** Draws one shaving: a tiny rotated sliver. */
export function drawChip(context: CanvasRenderingContext2D, density: number, x: number, y: number, length: number, thickness: number, angle: number) {
  const cos = Math.cos(angle) * density
  const sin = Math.sin(angle) * density
  context.setTransform(cos, sin, -sin, cos, x * density, y * density)
  context.fillRect(-length / 2, -thickness / 2, length, thickness)
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
