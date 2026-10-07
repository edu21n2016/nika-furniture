import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n'
import { clamp, easeOut, edgePoint, pixelDensity, prefersReducedMotion, random, samplePoints, setIntroPlaying } from './shared'

const SEEN_KEY = 'anika-intro-seen'
const GATHER = 1900
const HOLD_UNTIL = 3300
const BURST = 800

type Chip = { sx: number; sy: number; tx: number; ty: number; ox: number; oy: number; size: number; alpha: number; delay: number; color: string }

function markSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // Not remembered; the intro plays again next visit.
  }
}

function shouldPlay() {
  if (window.location.pathname !== '/' || prefersReducedMotion()) return false
  try {
    return window.sessionStorage.getItem(SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

/**
 * First visit to the home page: wood dust streams in from every edge and gathers
 * into the ANIKA mark, holds, then bursts outward to reveal the page. Plays once per
 * browser session; any click, key or scroll skips it.
 */
export function IntroSplash() {
  const { t } = useLanguage()
  const [active, setActive] = useState(shouldPlay)
  const [leaving, setLeaving] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active) return undefined
    setIntroPlaying(true)
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      setActive(false)
      setIntroPlaying(false)
      return undefined
    }

    const width = window.innerWidth
    const height = window.innerHeight
    const density = pixelDensity()
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    context.scale(density, density)
    document.body.style.overflow = 'hidden'

    let chips: Chip[] = []
    let frame = 0
    let start = 0
    let finished = false
    const logo = new Image()

    const finish = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(frame)
      document.body.style.overflow = ''
      markSeen()
      setActive(false)
      setIntroPlaying(false)
    }

    // Where the mark sits: centred, a little above the middle.
    const logoWidth = Math.min(width * 0.42, 240)
    const logoHeight = logoWidth * (180 / 206)
    const logoX = width / 2 - logoWidth / 2
    const logoY = height / 2 - logoHeight / 2 - height * 0.05

    const build = () => {
      const mask = document.createElement('canvas')
      mask.width = width
      mask.height = height
      const maskContext = mask.getContext('2d', { willReadFrequently: true })
      if (!maskContext) return
      // 1) The red block of the logo.
      maskContext.drawImage(logo, logoX, logoY, logoWidth, logoHeight)
      const markPoints = samplePoints(maskContext, width, height, 2, (r, g, b, a) => a > 120 && r > 130 && g < 120 && b < 120)
      // 2) The company line under it.
      maskContext.clearRect(0, 0, width, height)
      const textSize = clamp(Math.round(logoWidth / 11), 13, 22)
      maskContext.font = `600 ${textSize}px Inter, "Noto Sans Ethiopic", sans-serif`
      maskContext.textAlign = 'center'
      maskContext.textBaseline = 'middle'
      if ('letterSpacing' in maskContext) (maskContext as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${textSize * 0.3}px`
      maskContext.fillStyle = '#000'
      maskContext.fillText('FURNITURE & WOOD WORK', width / 2, logoY + logoHeight + textSize * 2.2)
      const textPoints = samplePoints(maskContext, width, height, 1)

      const chip = (tx: number, ty: number, color: string, size: number): Chip => {
        const [sx, sy] = edgePoint(width, height, 160)
        const angle = Math.atan2(ty - height / 2, tx - width / 2) + random(-0.6, 0.6)
        const distance = random(width * 0.4, width * 0.8)
        return { sx, sy, tx, ty, ox: tx + Math.cos(angle) * distance, oy: ty + Math.sin(angle) * distance, size, alpha: random(0.55, 0.95), delay: random(0, 0.35), color }
      }
      const markCount = Math.min(5200, markPoints.length)
      for (let i = 0; i < markCount; i += 1) {
        const [x, y] = markPoints[Math.floor(Math.random() * markPoints.length)]
        chips.push(chip(x, y, '181, 48, 41', random(1.2, 2.2)))
      }
      const textCount = Math.min(2600, textPoints.length)
      for (let i = 0; i < textCount; i += 1) {
        const [x, y] = textPoints[Math.floor(Math.random() * textPoints.length)]
        chips.push(chip(x, y, '128, 80, 31', random(0.8, 1.5)))
      }
      // A loose halo of wood dust settling around the mark.
      for (let i = 0; i < 700; i += 1) {
        const tx = width / 2 + random(-logoWidth * 1.4, logoWidth * 1.4)
        const ty = logoY + logoHeight / 2 + random(-logoHeight * 1.3, logoHeight * 1.3)
        if (tx > logoX - 16 && tx < logoX + logoWidth + 16 && ty > logoY - 16 && ty < logoY + logoHeight + 40) continue
        const c = chip(tx, ty, ['150, 88, 44', '194, 151, 92'][i % 2], random(0.6, 1.4))
        c.alpha *= 0.45
        chips.push(c)
      }
    }

    const render = (time: number) => {
      if (!start) start = time
      const elapsed = time - start
      context.clearRect(0, 0, width, height)
      const bursting = elapsed > HOLD_UNTIL ? clamp((elapsed - HOLD_UNTIL) / BURST, 0, 1) : 0
      if (bursting > 0) setLeaving(true)

      for (const c of chips) {
        let x: number
        let y: number
        let alpha: number
        if (bursting > 0) {
          const p = easeOut(bursting)
          x = c.tx + (c.ox - c.tx) * p
          y = c.ty + (c.oy - c.ty) * p
          alpha = c.alpha * (1 - bursting)
        } else {
          const p = easeOut(clamp(elapsed / GATHER - c.delay, 0, 1) / (1 - c.delay))
          x = c.sx + (c.tx - c.sx) * p
          y = c.sy + (c.ty - c.sy) * p
          alpha = c.alpha * Math.min(1, p * 1.6)
        }
        context.globalAlpha = alpha
        context.fillStyle = `rgb(${c.color})`
        context.fillRect(x, y, c.size, c.size)
      }

      // The crisp mark resolves inside the gathered dust, then leaves with it.
      const logoAlpha = bursting > 0 ? 1 - bursting : clamp((elapsed - GATHER * 0.75) / 700, 0, 1)
      if (logoAlpha > 0) {
        context.globalAlpha = logoAlpha
        context.drawImage(logo, logoX, logoY, logoWidth, logoHeight)
      }
      context.globalAlpha = 1

      if (elapsed > HOLD_UNTIL + BURST) finish()
      else frame = requestAnimationFrame(render)
    }

    logo.onload = () => {
      build()
      frame = requestAnimationFrame(render)
    }
    logo.onerror = finish
    logo.src = '/media/logo-mark.webp'

    // Anything the visitor does ends the intro at once.
    const skip = () => finish()
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    // Safety net: never hold the page longer than this.
    const safety = window.setTimeout(finish, 6000)

    return () => {
      finished = true
      cancelAnimationFrame(frame)
      window.clearTimeout(safety)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      document.body.style.overflow = ''
      setIntroPlaying(false)
    }
  }, [active])

  if (!active) return null
  const close = () => {
    markSeen()
    setActive(false)
  }
  return (
    <div
      role="presentation"
      onClick={close}
      className={`fixed inset-0 z-[100] transition-[background-color] duration-700 ${leaving ? 'bg-cream/0' : 'bg-cream'}`}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="h-full w-full" />
      <button type="button" onClick={close} className="btn btn-sm btn-outline absolute bottom-6 right-6">
        {t.intro.skip}
      </button>
    </div>
  )
}
