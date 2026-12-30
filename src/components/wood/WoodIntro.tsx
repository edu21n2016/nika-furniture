import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n'
import { clamp, drawChip, loadImage, pixelDensity, random } from './shared'

const LOGO_RATIO = 786 / 900
// Timeline in ms: dust gathers → the carved logo is whole → the wind takes it apart.
// One second in all: people came for the furniture.
const GATHER = 400
const RELEASE = 620
const SWEEP = 130 // how long the wind needs to cross the logo
const LATE = 40
const FLIGHT = 210
/** How long the pictures of the logo may take, in ms. */
const PATIENCE = 250
/** Height in px of the rows the logo crumbles in. */
const ROW = 3
const END = RELEASE + SWEEP + LATE + FLIGHT

type Chip = {
  sx: number; sy: number // start, outside the screen
  tx: number; ty: number // its place in the logo or tagline
  ex: number; ey: number // where the wind carries it
  bend: number
  delay: number
  release: number
  length: number
  thickness: number
  angle: number
  spin: number
  color: string
}

const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeIn = (t: number) => t * t

/** index.html decides, before anything is shown: it covers the page only when the line is fast enough. */
const shouldPlay = () => document.documentElement.classList.contains('intro-soon')

function markSeen() {
  try {
    window.localStorage.setItem('anika-intro-seen', '1')
  } catch {
    // Not remembered; the intro plays again next visit.
  }
}

/**
 * First visit to the home page: wood dust blows in from every side and settles into
 * the ANIKA logo carved in wood, then the wind carries it off and the page appears.
 * Takes one second, once for each visitor, and never on a slow line. Any tap, key or scroll ends it.
 */
export function WoodIntro() {
  const { t } = useLanguage()
  const [active, setActive] = useState(shouldPlay)
  const [leaving, setLeaving] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const tagline = t.intro.tagline

  useEffect(() => {
    if (!active) return undefined
    // Our own cover is there now.
    document.documentElement.classList.remove('intro-soon')
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    let frame = 0
    let stopped = false
    const finish = () => {
      markSeen()
      setActive(false)
    }
    if (!canvas || !context) {
      finish()
      return undefined
    }
    document.body.style.overflow = 'hidden'
    document.documentElement.classList.add('intro-playing')

    const width = window.innerWidth
    const height = window.innerHeight
    const density = pixelDensity()
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    const logoWidth = Math.round(Math.min(width * 0.62, height * 0.5, 400))
    const logoHeight = Math.round(logoWidth * LOGO_RATIO)
    const textSize = Math.round(clamp(logoWidth / 13, 17, 28))
    // The finished artwork: logo + tagline, both filled with wood.
    const artWidth = Math.min(width, logoWidth + 120)
    const artHeight = logoHeight + textSize * 3.4
    const left = (width - artWidth) / 2
    const top = (height - artHeight) / 2

    const drawArt = (logo: HTMLImageElement, grain: HTMLImageElement) => {
      const art = document.createElement('canvas')
      art.width = Math.round(artWidth * density)
      art.height = Math.round(artHeight * density)
      const c = art.getContext('2d', { willReadFrequently: true })!
      c.scale(density, density)
      c.font = `800 ${textSize}px "Archivo Variable", "Noto Sans Ethiopic Variable", sans-serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(tagline, artWidth / 2, logoHeight + textSize * 1.9)
      c.globalCompositeOperation = 'source-in'
      c.drawImage(grain, 0, 0, artWidth, artHeight)
      if (document.documentElement.classList.contains('dark')) {
        // Pale maple letters, readable on the dark page.
        c.globalCompositeOperation = 'source-atop'
        c.fillStyle = 'rgba(252, 220, 176, .75)'
        c.fillRect(0, 0, artWidth, artHeight)
      }
      c.globalCompositeOperation = 'source-over'
      c.drawImage(logo, (artWidth - logoWidth) / 2, 0, logoWidth, logoHeight)
      return { art, c }
    }

    const makeChips = (art: HTMLCanvasElement, c: CanvasRenderingContext2D) => {
      const { data } = c.getImageData(0, 0, art.width, art.height)
      const wanted = width < 720 ? 900 : 3500
      const chips: Chip[] = []
      const reach = Math.hypot(width, height) / 2 + 60
      for (let tries = 0; chips.length < wanted && tries < wanted * 12; tries += 1) {
        const px = Math.floor(Math.random() * art.width)
        const py = Math.floor(Math.random() * art.height)
        const i = (py * art.width + px) * 4
        if (data[i + 3] < 140) continue
        const tx = left + px / density
        const ty = top + py / density
        const from = random(0, Math.PI * 2) // any direction
        const small = py / density > logoHeight // tagline letters need finer dust
        chips.push({
          sx: width / 2 + Math.cos(from) * reach * random(1, 1.35),
          sy: height / 2 + Math.sin(from) * reach * random(1, 1.35),
          tx,
          ty,
          ex: tx - random(0.35, 0.95) * width,
          ey: ty + random(-0.42, 0.24) * height,
          bend: random(-140, 140),
          delay: random(0, 0.42),
          release: RELEASE + (1 - (tx - left) / artWidth) * SWEEP + random(0, LATE),
          length: small ? random(1, 2.2) : random(2, 6),
          thickness: small ? random(0.8, 1.4) : random(1, 2.2),
          angle: random(-0.5, 0.5),
          spin: random(-7, 7),
          color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
        })
      }
      return chips
    }

    const play = (art: HTMLCanvasElement, chips: Chip[]) => {
      let start = 0
      let faded = false
      const rows = Array.from({ length: Math.ceil(art.height / ROW) }, () => random(0, 0.25))
      const render = (time: number) => {
        if (!start) start = time
        const now = time - start
        if (now >= END) {
          finish()
          return
        }
        frame = requestAnimationFrame(render)
        if (now > RELEASE && !faded) {
          faded = true
          setLeaving(true)
        }
        context.setTransform(1, 0, 0, 1, 0, 0)
        context.clearRect(0, 0, canvas.width, canvas.height)

        // The solid carving fades in under the settling dust, then is wiped right to left.
        const solid = clamp((now - GATHER * 0.72) / 160)
        const wiped = clamp((now - RELEASE) / SWEEP)
        if (solid > 0 && wiped < 1) {
          context.globalAlpha = solid
          const x0 = Math.round(left * density)
          const y0 = Math.round(top * density)
          if (wiped === 0) context.drawImage(art, x0, y0)
          else {
            // Thin rows, each cut at a slightly different place, so the edge crumbles.
            for (let row = 0; row < rows.length; row += 1) {
              const cut = Math.max(0, Math.floor(art.width * (wiped * 1.25 - rows[row])))
              const rowHeight = Math.min(ROW, art.height - row * ROW)
              if (cut < art.width && rowHeight > 0) context.drawImage(art, 0, row * ROW, art.width - cut, rowHeight, x0, y0 + row * ROW, art.width - cut, rowHeight)
            }
          }
        }
        for (const c of chips) {
          let { tx: x, ty: y, angle } = c
          if (now < c.release) {
            const p = easeOut(clamp((now / GATHER - c.delay) / (1 - c.delay)))
            if (p <= 0 || (p === 1 && solid === 1)) continue // not here yet, or part of the carving
            const swirl = Math.sin(p * Math.PI) * c.bend
            x = c.sx + (c.tx - c.sx) * p + swirl
            y = c.sy + (c.ty - c.sy) * p - swirl * 0.5
            angle += (1 - p) * c.spin
            context.globalAlpha = Math.min(1, p * 2)
          } else {
            const p = clamp((now - c.release) / FLIGHT)
            if (p === 1) continue
            const e = easeIn(p)
            x += (c.ex - c.tx) * e
            y += (c.ey - c.ty) * e + Math.sin(p * 5 + c.bend) * 10 * p
            angle += p * c.spin
            context.globalAlpha = 1 - e
          }
          context.fillStyle = c.color
          drawChip(context, density, x, y, c.length, c.thickness, angle)
        }
        context.globalAlpha = 1
      }
      frame = requestAnimationFrame(render)
    }

    // On a slow connection show the page rather than make the visitor wait for the intro.
    const giveUp = window.setTimeout(finish, PATIENCE)
    Promise.all([loadImage('/media/wood/logo.webp'), loadImage('/media/wood/grain.webp'), document.fonts.load(`800 ${textSize}px "Archivo Variable"`), /[\u1200-\u137f]/.test(tagline) && document.fonts.load(`800 ${textSize}px "Noto Sans Ethiopic Variable"`, tagline)])
      .then(([logo, grain]) => {
        if (stopped) return
        window.clearTimeout(giveUp)
        const { art, c } = drawArt(logo, grain)
        play(art, makeChips(art, c))
      })
      .catch(() => !stopped && finish())

    window.addEventListener('keydown', finish)
    window.addEventListener('wheel', finish, { passive: true })
    window.addEventListener('touchmove', finish, { passive: true })
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      window.clearTimeout(giveUp)
      window.removeEventListener('keydown', finish)
      window.removeEventListener('wheel', finish)
      window.removeEventListener('touchmove', finish)
      document.body.style.overflow = ''
      document.documentElement.classList.remove('intro-playing')
    }
  }, [active, tagline])

  if (!active) return null
  return (
    <div
      aria-hidden="true"
      onClick={() => {
        markSeen()
        setActive(false)
      }}
      className={`fixed inset-0 z-[100] transition-colors duration-300 ${leaving ? 'bg-transparent' : 'bg-page'}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  )
}
