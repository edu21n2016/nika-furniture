import { useEffect, useRef } from 'react'
import { pixelDensity, prefersReducedMotion, random } from './shared'

type Grain = {
  y: number
  /** How far it has come, 0 at the right edge to 1 where it is gone. */
  progress: number
  /** Distance it lives for, in px. Most are short, so dust is thick at the right and thin at the left. */
  travel: number
  speed: number
  radius: number
  alpha: number
  phase: number
  sway: number
  color: number
}

/** Honey and oak on white; pale, lit grains on dark. */
const ON_LIGHT = ['158,92,38', '184,116,52', '204,142,76']
const ON_DARK = ['255,214,160', '240,190,130', '222,168,110']

const makeGrain = (width: number, height: number, progress: number): Grain => {
  const near = Math.random() ** 2 // mostly fine dust, a few closer grains
  return {
    y: random(-10, height + 10),
    progress,
    travel: width * (0.12 + 0.95 * Math.random() ** 1.7),
    speed: 16 + near * 34, // px per second
    radius: 0.6 + near * 1.3,
    // Closer grains are paler, like something out of focus: no single grain asks to be looked at.
    alpha: 0.5 - near * 0.22,
    phase: random(0, Math.PI * 2),
    sway: random(6, 22),
    color: Math.floor(random(0, 3)),
  }
}

/**
 * Fine sawdust in the warm light of a workshop window: it enters thick from the right and vanishes towards the left.
 * Soft and pale on purpose, because the furniture is what people should see.
 * `faint` is for pages with a lot to read. It sits behind the page; with `inside` it fills its parent instead, behind the furniture and the words.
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
    let dust: Grain[] = []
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
      const count = Math.round((width < 720 ? 50 : 340) * (inside ? 0.35 : 1))
      if (widthChanged) dust = Array.from({ length: count }, () => makeGrain(width, height, Math.random()))
    }
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      // Phones draw every second time: slow dust looks the same, and the battery and the scrolling are better for it.
      if (width < 720 && time - last < 30) return
      const delta = Math.min(time - last, 60) / 1000
      last = time
      context.setTransform(density, 0, 0, density, 0, 0)
      context.clearRect(0, 0, width, height)
      const colors = inside || document.documentElement.classList.contains('dark') ? ON_DARK : ON_LIGHT
      for (const grain of dust) {
        grain.progress += (grain.speed * delta) / grain.travel
        if (grain.progress >= 1) Object.assign(grain, makeGrain(width, height, 0))
        const left = 1 - grain.progress
        context.globalAlpha = grain.alpha * Math.min(1, left * 1.6)
        context.fillStyle = `rgb(${colors[grain.color]})`
        context.beginPath()
        context.arc(width + 6 - grain.progress * grain.travel, grain.y + Math.sin(time * 0.0005 + grain.phase) * grain.sway, grain.radius * (0.5 + 0.5 * left), 0, Math.PI * 2)
        context.fill()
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

  return (
    <>
      {!inside && <div aria-hidden="true" className="window-light" />}
      <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none inset-0 h-full w-full transition-opacity ${faint ? 'opacity-50' : ''} ${inside ? 'absolute -z-30' : 'fixed z-0'}`} />
    </>
  )
}
