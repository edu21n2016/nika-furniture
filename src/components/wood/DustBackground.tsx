import { useEffect, useRef } from 'react'
import { drawChip, pixelDensity, prefersReducedMotion, random, WOOD } from './shared'

type Dust = { x: number; y: number; speed: number; length: number; thickness: number; alpha: number; phase: number; color: string }

const makeDust = (width: number, height: number, anywhere: boolean): Dust => {
  const near = Math.random() // closer flecks are larger, faster and clearer
  return {
    x: anywhere ? random(0, width) : random(-40, -5),
    y: random(-20, height + 20),
    speed: 10 + near * 26, // px per second
    length: 2 + near * 5.5,
    thickness: 0.9 + near * 1.5,
    alpha: 0.28 + near * 0.37,
    phase: random(0, Math.PI * 2),
    color: WOOD[Math.floor(random(0, WOOD.length))],
  }
}

/** Wood shavings drifting left to right behind the content, on every page. */
export function DustBackground() {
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

    const resize = () => {
      // Phones fire resize when the address bar hides; only a new width needs new dust.
      const widthChanged = width !== window.innerWidth
      width = window.innerWidth
      height = window.innerHeight
      density = pixelDensity()
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      if (widthChanged) dust = Array.from({ length: width < 720 ? 110 : 280 }, () => makeDust(width, height, true))
    }
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      const delta = Math.min(time - last, 60) / 1000
      last = time
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      for (const d of dust) {
        d.x += d.speed * delta
        if (d.x > width + 10) Object.assign(d, makeDust(width, height, false))
        context.globalAlpha = d.alpha
        context.fillStyle = `rgb(${d.color})`
        drawChip(context, density, d.x, d.y + Math.sin(time * 0.0005 + d.phase) * 14, d.length, d.thickness, Math.sin(time * 0.0006 + d.phase) * 0.9)
      }
    }
    const onVisibility = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden) frame = requestAnimationFrame(draw)
    }

    resize()
    frame = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />
}
