// The opening of the home page: wood dust blows in from every side and settles into the ANIKA logo carved in wood,
// then the wind carries it off and the page appears. One second, once for each visitor.
//
// vite.config.ts writes this small file into index.html itself. So it does not wait for the site's code: it plays while
// that is still arriving. index.html decides whether to play it (`intro-soon`): not on a slow line or without movement.
import { clamp, drawChip, loadImage, pixelDensity, random } from './components/wood/shared'

/** Filled in by vite.config.ts. */
declare const TAGLINE: { en: string; am: string }

const LOGO_RATIO = 786 / 900
// Timeline in ms: dust gathers → the carved logo is whole → the wind takes it apart.
// One second in all: people came for the furniture.
const GATHER = 400
const RELEASE = 620
const SWEEP = 130 // how long the wind needs to cross the logo
const LATE = 40
const FLIGHT = 210
/** How long the visitor may see only the page colour, in ms from the first byte of the page. Later than that, the page just opens. */
const PATIENCE = 1500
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

const root = document.documentElement

function opening() {
  const tagline = root.lang === 'am' ? TAGLINE.am : TAGLINE.en
  const cover = document.createElement('div')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  let frame = 0
  let over = false
  const finish = () => {
    if (over) return
    over = true
    cancelAnimationFrame(frame)
    ENDS.forEach((name) => window.removeEventListener(name, stopEarly))
    cover.remove()
    document.body.style.overflow = ''
    root.classList.remove('intro-soon', 'intro-playing')
  }
  const stopEarly = () => {
    markSeen()
    finish()
  }
  const arrived = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.responseStart ?? 0
  const left = arrived + PATIENCE - performance.now()
  if (!context || left <= 0) return finish()

  // The page behind must not start its own films yet.
  root.classList.add('intro-playing')
  const giveUp = window.setTimeout(finish, left)
  Promise.all([loadImage('/media/wood/logo-sm.webp'), loadImage('/media/wood/grain-sm.webp'), lettersReady()])
    .then(([logo, grain]) => {
      if (over) return
      window.clearTimeout(giveUp)
      cover.setAttribute('aria-hidden', 'true')
      cover.style.cssText = 'position:fixed;inset:0;z-index:100;background:rgb(var(--page));transition:background .3s'
      canvas.style.cssText = 'display:block;width:100%;height:100%'
      cover.append(canvas)
      document.body.append(cover)
      document.body.style.overflow = 'hidden'
      root.classList.remove('intro-soon')
      ENDS.forEach((name) => window.addEventListener(name, stopEarly, { passive: true }))
      markSeen()
      begin(context, logo, grain)
    })
    .catch(finish)

  function begin(context: CanvasRenderingContext2D, logo: HTMLImageElement, grain: HTMLImageElement) {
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
          cover.style.background = 'transparent'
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

    const { art, c } = drawArt(logo, grain)
    play(art, makeChips(art, c))
  }
}

/** Any of these ends the opening. */
const ENDS = ['click', 'keydown', 'wheel', 'touchmove']

/** The site's letters for the line under the logo, or after a short moment whatever the phone has. */
const lettersReady = () => Promise.race([document.fonts.load('800 24px "Archivo Variable"').catch(() => undefined), new Promise((done) => window.setTimeout(done, 400))])

function markSeen() {
  try {
    window.localStorage.setItem('anika-intro-seen', '1')
  } catch {
    // Not remembered; the opening plays again next visit.
  }
}

if (root.classList.contains('intro-soon')) opening()
