import { useEffect, useRef } from 'react'
import { drawChip, pixelDensity, prefersReducedMotion, random, WOOD } from './shared'

type Dust = {
  x: number
  y: number
  speed: number
  length: number
  thickness: number
  alpha: number
  phase: number
  sway: number
  color: string
  /** A curled shaving, like the ones that fall from a hand plane. */
  curl: boolean
}

const makeDust = (width: number, height: number, anywhere: boolean): Dust => {
  const near = Math.random() ** 1.4 // mostly fine dust far away; close pieces are larger and faster
  const curl = Math.random() < 0.09
  return {
    x: anywhere ? random(0, width) : width + random(10, 70),
    y: random(-20, height + 20),
    speed: 12 + near * 32, // px per second
    length: curl ? random(4, 8) : 2 + near * 6,
    thickness: curl ? random(1.2, 2) : 0.9 + near * 1.6,
    alpha: curl ? random(0.35, 0.6) : 0.28 + near * 0.38,
    phase: random(0, Math.PI * 2),
    sway: random(8, 26),
    color: WOOD[Math.floor(random(0, WOOD.length))],
    curl,
  }
}

/** Wood dust and a few curled shavings drifting right to left, always behind the content. */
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
      if (widthChanged) dust = Array.from({ length: width < 720 ? 110 : 300 }, () => makeDust(width, height, true))
    }
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      const delta = Math.min(time - last, 60) / 1000
      last = time
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      for (const d of dust) {
        d.x -= d.speed * delta
        if (d.x < -20) Object.assign(d, makeDust(width, height, false))
        const y = d.y + Math.sin(time * 0.0005 + d.phase) * d.sway
        context.globalAlpha = d.alpha
        if (d.curl) {
          context.setTransform(density, 0, 0, density, d.x * density, y * density)
          context.rotate(d.phase - time * 0.0005)
          context.strokeStyle = `rgb(${d.color})`
          context.lineWidth = d.thickness
          context.beginPath()
          context.arc(0, 0, d.length, 0, 3.9)
          context.arc(d.length * 0.25, 0, d.length * 0.55, 3.9, 6.6)
          context.stroke()
        } else {
          context.fillStyle = `rgb(${d.color})`
          drawChip(context, density, d.x, y, d.length, d.thickness, Math.sin(time * 0.0007 + d.phase) * 1.1)
        }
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
