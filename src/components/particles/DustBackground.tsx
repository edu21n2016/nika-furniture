import { useEffect, useRef } from 'react'
import { clamp, pixelDensity, prefersReducedMotion, random } from './shared'

type Dust = { x: number; y: number; speed: number; size: number; length: number; alpha: number; wave: number; phase: number; color: string }

// Fine wood shavings drifting right-to-left behind every page. They are born at the
// right edge and fade gently as they cross to the left, so the field reads as one
// slow, continuous airflow under the content.
function makeDust(width: number, height: number, anywhere = false): Dust {
  const depth = Math.random()
  return {
    x: anywhere ? random(0, width) : random(width + 2, width + 40),
    y: random(0, height),
    speed: random(0.22, 0.75) * (depth > 0.72 ? 1.3 : 1),
    size: depth > 0.9 ? random(1.6, 2.6) : depth > 0.48 ? random(0.9, 1.7) : random(0.6, 1.1),
    length: depth > 0.76 ? random(2, 4.6) : random(0.7, 2.4),
    alpha: depth > 0.85 ? random(0.5, 0.72) : depth > 0.42 ? random(0.3, 0.55) : random(0.16, 0.34),
    wave: random(6, 30),
    phase: random(0, Math.PI * 2),
    color: depth > 0.88 ? '130, 72, 42' : depth > 0.56 ? '166, 109, 58' : '194, 151, 92',
  }
}

/** Fixed full-screen canvas under all content. Click-through and hidden from assistive tech. */
export function DustBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    let width = 0
    let height = 0
    let density = 1
    let dust: Dust[] = []
    let frame = 0
    const reduced = prefersReducedMotion()

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      density = pixelDensity()
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      const count = width < 720 ? 900 : 2200
      dust = Array.from({ length: count }, () => makeDust(width, height, true))
      if (reduced) draw(0)
    }

    const draw = (time: number) => {
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      for (const particle of dust) {
        if (!reduced) {
          particle.x -= particle.speed
          particle.y += Math.sin(time * 0.00042 + particle.phase) * 0.14
          if (particle.x < -20) Object.assign(particle, makeDust(width, height))
        }
        // Full presence on the right, fading as the dust drifts past the left third.
        const fade = particle.x < width * 0.35 ? 0.2 + clamp(particle.x / (width * 0.35), 0, 1) * 0.8 : 1
        const angle = Math.sin(time * 0.00055 + particle.phase) * 0.35
        const cos = Math.cos(angle) * density
        const sin = Math.sin(angle) * density
        const y = particle.y + Math.sin(time * 0.0007 + particle.phase) * particle.wave
        context.setTransform(cos, sin, -sin, cos, particle.x * density, y * density)
        context.globalAlpha = particle.alpha * fade * 0.6
        context.fillStyle = `rgb(${particle.color})`
        context.fillRect(-particle.length / 2, -particle.size / 2, particle.length, particle.size)
      }
      context.globalAlpha = 1
    }

    const loop = (time: number) => {
      frame = requestAnimationFrame(loop)
      draw(time)
    }

    const onVisibility = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden && !reduced) frame = requestAnimationFrame(loop)
    }

    resize()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    if (!reduced) frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-screen w-screen" />
}
