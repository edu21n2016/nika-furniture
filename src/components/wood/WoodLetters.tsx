import { useEffect, useRef } from 'react'
import { drawChip, loadImage, pixelDensity, prefersReducedMotion, random, WOOD } from './shared'

const WORD = 'ANIKA'
/** Where the letters stand, in px above the lower edge of the canvas (the shelf is behind it). */
const STAND = 9
const SWEEP_RADIUS = 34

type Grain = {
  x: number; y: number
  vx: number; vy: number
  size: number
  angle: number
  color: string
  /** Seconds before it appears. */
  wait: number
  /** Column it lies on, or -1 while it is in the air. */
  column: number
}

/**
 * ANIKA in pale wooden letters standing on a shelf in the footer. Dust lands here:
 * it settles on the letters and piles up between them. A pointer passing by sweeps it off.
 */
export function WoodLetters({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined
    let stopped = false
    let frame = 0
    let last = 0
    let width = 0
    let height = 0
    let density = 1
    let grain: HTMLImageElement | null = null
    let art: HTMLCanvasElement | null = null
    let grains: Grain[] = []
    /** Height of the surface under each px column: letter tops, or the shelf between them. */
    let floor = new Float32Array(0)
    let visible = false

    const drawLetters = (image: HTMLImageElement) => {
      art = document.createElement('canvas')
      art.width = canvas.width
      art.height = canvas.height
      const c = art.getContext('2d', { willReadFrequently: true })!
      const room = width - 24
      const depth = 5
      const font = (size: number) => `800 ${size}px "Archivo Variable", sans-serif`
      c.font = font(100)
      const size = (100 * (room - depth)) / c.measureText(WORD).width
      c.font = font(size)
      const base = height - STAND
      const left = (width - room) / 2
      const ratio = density

      c.scale(ratio, ratio)
      // Shadow where the letters touch the shelf.
      c.save()
      c.filter = `blur(${5 * ratio}px)`
      c.fillStyle = 'rgba(25, 10, 3, .55)'
      c.fillRect(left + 4, base - 2, room - 6, 5)
      c.restore()

      // One layer per letter, each cut from another part of the board.
      const letter = document.createElement('canvas')
      letter.width = art.width
      letter.height = art.height
      const l = letter.getContext('2d')!
      for (let i = 0; i < WORD.length; i += 1) {
        const x = left + c.measureText(WORD.slice(0, i)).width
        // Thickness, seen from a little above and to the right.
        for (let d = depth; d > 0; d -= 0.5) {
          c.fillStyle = d > depth - 1 ? '#c08a52' : '#6e3f1e'
          c.fillText(WORD[i], x + d, base - d * 0.7)
        }
        l.setTransform(ratio, 0, 0, ratio, 0, 0)
        l.globalCompositeOperation = 'source-over'
        l.clearRect(0, 0, width, height)
        l.fillStyle = '#000'
        l.font = c.font
        l.fillText(WORD[i], x, base)
        l.globalCompositeOperation = 'source-in'
        const board = Math.max(size * 1.7, height * 1.5)
        l.drawImage(image, x - board * (0.08 + 0.13 * i), base - board * (0.62 + 0.09 * ((i * 2) % 5)), board * 1.7, board * 1.4)
        l.globalCompositeOperation = 'source-atop'
        // Pale maple, so the name stands out from the dark wood behind it.
        const light = l.createLinearGradient(0, base - size * 0.7, 0, base)
        light.addColorStop(0, 'rgba(255, 234, 204, .82)')
        light.addColorStop(1, 'rgba(236, 192, 138, .66)')
        l.fillStyle = light
        l.fillRect(0, 0, width, height)
        // A planed edge that catches the lamp.
        c.fillStyle = '#fff1da'
        c.fillText(WORD[i], x + 0.8, base - 1)
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.drawImage(letter, 0, 0)
        c.setTransform(ratio, 0, 0, ratio, 0, 0)
      }

      // Read where the dust can land.
      const { data } = c.getImageData(0, 0, art.width, art.height)
      floor = new Float32Array(Math.ceil(width) + 1).fill(base + 4)
      for (let column = 0; column < floor.length; column += 1) {
        const px = Math.min(art.width - 1, Math.round(column * ratio))
        for (let py = 0; py < (base - 6) * ratio; py += 1) {
          if (data[(py * art.width + px) * 4 + 3] > 200) {
            floor[column] = py / ratio + 1
            break
          }
        }
      }
    }

    const makeGrains = () => {
      grains = Array.from({ length: Math.round(width * 0.75) }, () => ({
        // Thick at the right, thinner to the left, like the dust behind the page.
        x: width * (1.04 - 1.02 * Math.random() ** 1.35),
        y: random(-60, -5),
        vx: random(-34, -8),
        vy: random(20, 70),
        size: random(0.8, 1.9),
        angle: random(0, Math.PI),
        color: `rgb(${WOOD[Math.floor(random(0, WOOD.length))]})`,
        wait: random(0, 3.5),
        column: -1,
      }))
    }

    /** Moves one grain; true while it is still in the air. */
    const step = (g: Grain, delta: number) => {
      if (g.column >= 0) return false
      if (g.wait > 0) {
        g.wait -= delta
        return true
      }
      g.vy = Math.min(g.vy + 240 * delta, 190)
      g.vx *= 1 - 0.8 * delta
      g.x += g.vx * delta
      g.y += g.vy * delta
      g.angle += delta * 3
      if (g.x < 0 || g.x >= width) {
        if (g.y > height) g.column = floor.length // fell past the side, never drawn again
        return g.column < 0
      }
      let column = Math.floor(g.x)
      if (g.vy < 0 || g.y < floor[column]) return true
      // Loose dust runs downhill until it finds a place flat enough to lie.
      for (let i = 0; i < 500; i += 1) {
        const lower = [column - 1, column + 1].filter((next) => next >= 0 && next < width && floor[next] > floor[column] + 1.1)
        if (!lower.length) break
        column = lower[Math.floor(Math.random() * lower.length)]
      }
      g.column = column
      g.x = column + 0.5
      g.y = floor[column]
      g.angle = random(-0.5, 0.5)
      floor[column] -= g.size * 0.55
      return false
    }

    const paint = () => {
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      if (art) context.drawImage(art, 0, 0)
      for (const g of grains) {
        if (g.wait > 0 || g.column >= floor.length) continue
        context.fillStyle = g.color
        drawChip(context, density, g.x, g.y, g.size * 1.5, g.size, g.angle)
      }
    }

    const run = (time: number) => {
      const delta = Math.min(time - last, 40) / 1000
      last = time
      let moving = false
      for (const g of grains) if (step(g, delta)) moving = true
      paint()
      // Nothing left in the air: rest until somebody sweeps.
      frame = moving && visible ? requestAnimationFrame(run) : 0
    }
    const wake = () => {
      if (frame || !visible || !art) return
      last = performance.now()
      frame = requestAnimationFrame(run)
    }

    const build = () => {
      if (!grain) return
      width = canvas.clientWidth
      height = canvas.clientHeight
      density = pixelDensity()
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      drawLetters(grain)
      makeGrains()
      if (prefersReducedMotion()) {
        // Show the dust already settled.
        for (const g of grains) {
          g.wait = 0
          while (step(g, 0.03));
        }
      }
      paint()
      wake()
    }

    const sweep = (event: PointerEvent) => {
      if (prefersReducedMotion()) return
      const box = canvas.getBoundingClientRect()
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      const push = Math.max(-26, Math.min(26, event.movementX || 0))
      for (const g of grains) {
        if (g.column < 0 || g.column >= floor.length) continue
        const distance = Math.hypot(g.x - x, g.y - y)
        if (distance > SWEEP_RADIUS) continue
        const force = 1 - distance / SWEEP_RADIUS
        floor[g.column] += g.size * 0.55
        g.column = -1
        g.vx = push * 9 * force + random(-45, 45)
        g.vy = -random(40, 170) * (0.35 + force)
      }
      wake()
    }

    // Prepare a little before the footer is reached; let the dust fall once it is seen.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        Promise.all([loadImage('/media/wood/grain.webp'), document.fonts.load('800 100px "Archivo Variable"', WORD)])
          .then(([image]) => {
            if (stopped) return
            grain = image
            build()
          })
          .catch(() => undefined) // decoration only
      },
      { rootMargin: '500px' },
    )
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake()
    }, { threshold: 0.25 })
    // Phones fire resize when the address bar hides; only a new width needs new letters.
    const onResize = () => {
      if (canvas.clientWidth !== width) build()
    }

    near.observe(canvas)
    seen.observe(canvas)
    window.addEventListener('resize', onResize)
    canvas.addEventListener('pointermove', sweep)
    canvas.addEventListener('pointerdown', sweep)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      near.disconnect()
      seen.disconnect()
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('pointermove', sweep)
      canvas.removeEventListener('pointerdown', sweep)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={`block w-full ${className}`} />
}
