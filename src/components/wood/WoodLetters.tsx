import { useEffect, useRef } from 'react'
import { clamp, drawChip, loadImage, pixelDensity, prefersReducedMotion, random, WOOD } from './shared'

const WORD = 'ANIKA'
/** Where the letters stand, in px above the lower edge of the canvas (the shelf is behind it). */
const STAND = 9
const SWEEP_RADIUS = 34
/** The canvas reaches this far past its box, so the dust can be seen coming, in px. */
const OVER_TOP = 40
const OVER_RIGHT = 170
// In seconds: the dust builds the name, it stays, the wind takes it, and the dust builds it again.
const BUILD = 2.6
const STAY = 60
const CRUMBLE = 1.5

/** One bit of dust that becomes part of a letter. */
type Chip = {
  tx: number; ty: number // its place in the letters
  sx: number; sy: number // where it comes from
  ex: number; ey: number // where the wind takes it
  delay: number
  size: number
  angle: number
  color: string
}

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
 * ANIKA in pale wooden letters standing on a shelf in the footer. Dust blows in and builds them,
 * and the last of it settles on top. A pointer passing by sweeps that off. Every minute the wind takes
 * the name and the dust builds it again.
 */
export function WoodLetters({ className = '' }: { className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!box || !canvas || !context) return undefined
    let stopped = false
    let frame = 0
    let last = 0
    /** Width of the shelf; the canvas is OVER_RIGHT wider. */
    let width = 0
    let height = 0
    let density = 1
    let grain: HTMLImageElement | null = null
    let art: HTMLCanvasElement | null = null
    let grains: Grain[] = []
    /** Height of the surface under each px column: letter tops, or the shelf between them. */
    let floor = new Float32Array(0)
    let visible = false
    let chips: Chip[] = []
    let phase: 'waiting' | 'build' | 'still' | 'crumble' = 'waiting'
    /** Seconds since the phase began. */
    let clock = 0
    let timer: number | undefined
    let due = false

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
        l.clearRect(0, 0, width + OVER_RIGHT, height)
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
        l.fillRect(0, 0, width + OVER_RIGHT, height)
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

      chips = []
      const wanted = width * 5
      for (let tries = 0; chips.length < wanted && tries < wanted * 12; tries += 1) {
        const px = Math.floor(Math.random() * width * ratio)
        const py = Math.floor(Math.random() * art.height)
        const i = (py * art.width + px) * 4
        if (data[i + 3] < 200) continue
        const tx = px / ratio
        const ty = py / ratio
        chips.push({
          tx,
          ty,
          sx: tx + random(110, 330),
          sy: ty + random(-70, 24),
          ex: tx - random(25, 110),
          ey: ty + random(-34, 10),
          // Mostly from left to right, with some early and late bits.
          delay: (tx / width) * 0.3 + random(0, 0.25),
          size: random(1, 2.3),
          angle: random(0, Math.PI),
          color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
        })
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

    /** The letters, whole or already crumbling from the right. */
    const paintLetters = () => {
      if (!art || phase === 'waiting') return
      if (phase !== 'crumble') {
        context.globalAlpha = phase === 'build' ? clamp((clock / BUILD - 0.72) / 0.28) : 1
        context.drawImage(art, 0, 0)
        return
      }
      // Thin rows, each cut at a slightly different place, so the edge crumbles.
      const edge = (1.1 - clock / (CRUMBLE * 0.6)) * width
      for (let y = 0; y < canvas.height; y += 3) {
        const cut = Math.floor((edge + Math.sin(y * 12.9) * 7) * density)
        const row = Math.min(3, canvas.height - y)
        if (cut > 0) context.drawImage(art, 0, y, Math.min(cut, canvas.width), row, 0, y, Math.min(cut, canvas.width), row)
      }
    }
    const paintChips = () => {
      for (const c of chips) {
        let x = 0
        let y = 0
        if (phase === 'build') {
          const p = clamp((clock / BUILD - c.delay) / 0.42)
          if (p === 0) continue
          const left = (1 - p) ** 3
          x = c.tx + (c.sx - c.tx) * left
          y = c.ty + (c.sy - c.ty) * left + Math.sin(p * Math.PI) * 9
          context.globalAlpha = Math.min(1, p * 2.5)
        } else {
          const p = clamp((clock - (1 - c.tx / width) * CRUMBLE * 0.6) / (CRUMBLE * 0.4))
          if (p === 0 || p === 1) continue
          x = c.tx + (c.ex - c.tx) * p * p
          y = c.ty + (c.ey - c.ty) * p * p
          context.globalAlpha = 1 - p
        }
        context.fillStyle = c.color
        drawChip(context, density, x, y, c.size * 1.4, c.size, c.angle)
      }
    }
    const paint = () => {
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.globalAlpha = 1
      context.clearRect(0, 0, canvas.width, canvas.height)
      paintLetters()
      if (phase === 'build' || phase === 'crumble') paintChips()
      if (phase === 'still' || phase === 'crumble') {
        context.globalAlpha = phase === 'still' ? 1 : clamp(1 - clock / 0.5)
        for (const g of grains) {
          if (g.wait > 0 || g.column >= floor.length) continue
          context.fillStyle = g.color
          drawChip(context, density, g.x, g.y, g.size * 1.5, g.size, g.angle)
        }
      }
      context.globalAlpha = 1
    }

    const enter = (next: typeof phase) => {
      phase = next
      clock = 0
      if (next !== 'still') return
      for (const g of grains) if (g.column >= 0 && g.column < floor.length) floor[g.column] += g.size * 0.55
      makeGrains()
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        due = true
        wake()
      }, STAY * 1000)
    }
    const run = (time: number) => {
      const delta = Math.min(time - last, 40) / 1000
      last = time
      clock += delta
      if (phase === 'waiting') enter('build')
      else if (phase === 'build' && clock >= BUILD) enter('still')
      else if (phase === 'crumble' && clock >= CRUMBLE + 0.3) enter('build')
      else if (phase === 'still' && due) {
        due = false
        enter('crumble')
      }
      let moving = phase !== 'still'
      if (phase === 'still') for (const g of grains) if (step(g, delta)) moving = true
      paint()
      // Nothing left in the air: rest until somebody sweeps or the minute is over.
      frame = moving && visible ? requestAnimationFrame(run) : 0
    }
    const wake = () => {
      if (frame || !visible || !art || prefersReducedMotion()) return
      last = performance.now()
      frame = requestAnimationFrame(run)
    }

    const build = () => {
      if (!grain) return
      width = box.clientWidth
      height = canvas.clientHeight
      density = pixelDensity()
      canvas.width = Math.round((width + OVER_RIGHT) * density)
      canvas.height = Math.round(height * density)
      drawLetters(grain)
      grains = []
      phase = 'waiting'
      if (prefersReducedMotion()) {
        // Show the name built and the dust already settled.
        phase = 'still'
        makeGrains()
        for (const g of grains) {
          g.wait = 0
          while (step(g, 0.03));
        }
      }
      paint()
      wake()
    }

    const sweep = (event: PointerEvent) => {
      if (phase !== 'still' || prefersReducedMotion()) return
      const place = canvas.getBoundingClientRect()
      const x = event.clientX - place.left
      const y = event.clientY - place.top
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
    }, { threshold: 0.6 })
    // Phones fire resize when the address bar hides; only a new width needs new letters.
    const onResize = () => {
      if (box.clientWidth !== width) build()
    }

    near.observe(box)
    seen.observe(box)
    window.addEventListener('resize', onResize)
    box.addEventListener('pointermove', sweep)
    box.addEventListener('pointerdown', sweep)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      near.disconnect()
      seen.disconnect()
      window.removeEventListener('resize', onResize)
      box.removeEventListener('pointermove', sweep)
      box.removeEventListener('pointerdown', sweep)
    }
  }, [])

  return (
    <div ref={boxRef} aria-hidden="true" className={`relative ${className}`}>
      {/* Lets clicks through: it reaches over the links beside it. */}
      <canvas ref={canvasRef} className="pointer-events-none absolute left-0 max-w-none" style={{ top: -OVER_TOP, width: `calc(100% + ${OVER_RIGHT}px)`, height: `calc(100% + ${OVER_TOP}px)` }} />
    </div>
  )
}
