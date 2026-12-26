import { useEffect, useRef } from 'react'
import { drawChip, pixelDensity, prefersReducedMotion, random, WOOD } from './shared'

type Dust = {
  y: number
  /** How far it has come, 0 at the right edge to 1 where it is gone. */
  progress: number
  /** Distance it lives for, in px. Most are short, so dust is thick at the right and thin at the left. */
  travel: number
  speed: number
  size: number
  alpha: number
  phase: number
  sway: number
  color: string
}

const makeDust = (width: number, height: number, progress: number): Dust => {
  const near = Math.random() ** 2 // mostly fine dust, a few closer grains
  return {
    y: random(-10, height + 10),
    progress,
    travel: width * (0.12 + 0.95 * Math.random() ** 1.7),
    speed: 16 + near * 34, // px per second
    size: 1.1 + near * 2.3,
    alpha: 0.4 + near * 0.35,
    phase: random(0, Math.PI * 2),
    sway: random(6, 22),
    color: WOOD[Math.floor(random(0, WOOD.length))],
  }
}

/**
 * Fine wood dust that enters thick from the right and vanishes towards the left.
 * `faint` is for pages with a lot to read. It sits behind the page; with `inside` it fills its parent instead, behind the words on a photo.
 */
export function DustBackground({ inside = false, faint = false }: { inside?: boolean; faint?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || prefersReducedMotion()) return undefined
    let width = 0
    let height = 0
    let density = 1
    let dust: Dust[] = []
    let frame = 0
    let last = 0
    let onScreen = true

    const resize = () => {
      // Phones fire resize when the address bar hides; only a new width needs new dust.
      const widthChanged = width !== canvas.clientWidth
      width = canvas.clientWidth
      height = canvas.clientHeight
      density = pixelDensity()
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      const count = (width < 720 ? 220 : 850) * (inside ? 0.4 : 1)
      if (widthChanged) dust = Array.from({ length: count }, () => makeDust(width, height, Math.random()))
    }
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      const delta = Math.min(time - last, 60) / 1000
      last = time
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      for (const d of dust) {
        d.progress += (d.speed * delta) / d.travel
        if (d.progress >= 1) Object.assign(d, makeDust(width, height, 0))
        const left = 1 - d.progress
        const size = d.size * (0.45 + 0.55 * left)
        context.globalAlpha = d.alpha * Math.min(1, left * 1.6)
        context.fillStyle = `rgb(${d.color})`
        const y = d.y + Math.sin(time * 0.0005 + d.phase) * d.sway
        drawChip(context, density, width + 6 - d.progress * d.travel, y, size * 1.5, size, d.phase + time * 0.0004)
      }
    }
    const update = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden && onScreen) frame = requestAnimationFrame(draw)
    }
    // Do not draw while scrolled out of view.
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting
      update()
    })

    resize()
    update()
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', update)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', update)
    }
  }, [inside])

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none inset-0 h-full w-full transition-opacity ${faint ? 'opacity-30' : ''} ${inside ? 'absolute -z-10' : 'fixed z-0'}`} />
}
