import { createElement, useEffect, useRef, useState } from 'react'
import { WOOD, clamp, easeOut, edgePoint, pixelDensity, prefersReducedMotion, random, samplePoints } from './shared'

type Props = {
  text: string
  as?: 'h1' | 'h2' | 'h3'
  className?: string
}

const PAD = 90 // room around the heading for chips to fly in from
const DURATION = 1500

type Chip = { sx: number; sy: number; tx: number; ty: number; size: number; alpha: number; delay: number; color: string }

/** Splits text into lines the way the browser wraps it at this width. */
function wrapLines(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && context.measureText(next).width > maxWidth + 1) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/**
 * A heading that assembles itself from wood chips flying in from every side the first
 * time it scrolls into view, then settles into the real, crisp text. The real text is
 * always in the DOM, so search engines and screen readers read it normally.
 */
export function ParticleText({ text, as = 'h2', className = '' }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playedRef = useRef(false)
  const [phase, setPhase] = useState<'waiting' | 'playing' | 'done'>(() => (typeof window !== 'undefined' && prefersReducedMotion() ? 'done' : 'waiting'))

  useEffect(() => {
    // Plays once. A later language switch just shows the new text.
    if (playedRef.current || phase === 'done') return undefined
    const heading = headingRef.current
    const canvas = canvasRef.current
    if (!heading || !canvas) return undefined
    let frame = 0
    let cancelled = false

    const play = () => {
      const context = canvas.getContext('2d')
      const style = getComputedStyle(heading)
      const box = heading.getBoundingClientRect()
      if (!context || box.width === 0) {
        setPhase('done')
        return
      }
      playedRef.current = true
      const width = Math.ceil(box.width) + PAD * 2
      const height = Math.ceil(box.height) + PAD * 2
      const density = pixelDensity()
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.scale(density, density)

      // Draw the heading into a mask with the same font, then sample its pixels.
      const mask = document.createElement('canvas')
      mask.width = width
      mask.height = height
      const maskContext = mask.getContext('2d', { willReadFrequently: true })
      if (!maskContext) {
        setPhase('done')
        return
      }
      const fontSize = parseFloat(style.fontSize)
      maskContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      if ('letterSpacing' in maskContext) (maskContext as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
      maskContext.textBaseline = 'middle'
      const centered = style.textAlign === 'center'
      maskContext.textAlign = centered ? 'center' : 'left'
      const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.1
      const lines = wrapLines(maskContext, heading.textContent ?? text, box.width)
      lines.forEach((line, index) => {
        maskContext.fillText(line, centered ? PAD + box.width / 2 : PAD, PAD + lineHeight * (index + 0.5))
      })
      const points = samplePoints(maskContext, width, height, fontSize > 40 ? 2 : 1)
      if (!points.length) {
        setPhase('done')
        return
      }

      const count = clamp(Math.round(points.length * 1.1), 900, 7000)
      const chips: Chip[] = Array.from({ length: count }, () => {
        const [tx, ty] = points[Math.floor(Math.random() * points.length)]
        const [sx, sy] = edgePoint(width, height, 60)
        return { sx, sy, tx: tx + random(-0.5, 0.5), ty: ty + random(-0.5, 0.5), size: random(1.1, 2), alpha: random(0.55, 0.95), delay: random(0, 0.25), color: WOOD[Math.floor(Math.random() * WOOD.length)] }
      })

      setPhase('playing')
      let start = 0
      const render = (time: number) => {
        if (!start) start = time
        const elapsed = time - start
        context.clearRect(0, 0, width, height)
        for (const chip of chips) {
          const p = easeOut(clamp(elapsed / DURATION - chip.delay, 0, 1) / (1 - chip.delay))
          context.globalAlpha = chip.alpha * Math.min(1, p * 1.8)
          context.fillStyle = `rgb(${chip.color})`
          context.fillRect(chip.sx + (chip.tx - chip.sx) * p, chip.sy + (chip.ty - chip.sy) * p, chip.size, chip.size)
        }
        context.globalAlpha = 1
        if (elapsed > DURATION) setPhase('done')
        else frame = requestAnimationFrame(render)
      }
      frame = requestAnimationFrame(render)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        // Wait for web fonts so the mask matches the real text.
        void document.fonts.ready.then(() => !cancelled && play())
      },
      { threshold: 0.4 },
    )
    observer.observe(heading)
    return () => {
      cancelled = true
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="relative">
      {createElement(
        as,
        {
          ref: headingRef,
          className: `${className} transition-colors duration-700`,
          style: phase === 'done' ? undefined : { color: 'transparent' },
        },
        text,
      )}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute transition-opacity duration-700 ${phase === 'done' ? 'opacity-0' : 'opacity-100'}`}
        style={{ left: -PAD, top: -PAD }}
      />
    </div>
  )
}
