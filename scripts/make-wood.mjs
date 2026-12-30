// Makes ANIKA's own wood material: no stock pictures, nothing to license.
//
//   public/media/wood/grain.webp  carved headings and the hanging sign
//   public/media/wood/logo.webp   the logo carved from that wood (intro)
//
// Run with: npm run wood
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const output = join(root, 'public', 'media', 'wood')
mkdirSync(output, { recursive: true })

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// Repeatable value noise, so every run gives the same wood.
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 }
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi)
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v)
}
const fbm = (x, y, octaves = 4) => { let sum = 0, amp = 0.5; for (let i = 0; i < octaves; i += 1) { sum += noise(x, y) * amp; x *= 2.03; y *= 2.03; amp /= 2 } return sum }

const W = 1600, H = 1000
// Knots: position, size and strength. The grain flows around them.
const knots = [[330, 210, 95, 1], [1180, 330, 120, 1.1], [720, 560, 85, 0.9], [250, 780, 100, -1], [1360, 800, 80, 0.9], [900, 130, 50, 0.7]]
const tones = [[52, 28, 14], [96, 54, 27], [142, 86, 44], [178, 116, 63]]
const tone = (t) => { const s = clamp(t) * (tones.length - 1), i = Math.min(tones.length - 2, Math.floor(s)); return tones[i].map((c, k) => mix(c, tones[i + 1][k], s - i)) }

const height = new Float32Array(W * H), light = new Float32Array(W * H)
for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
  let flow = y + (fbm(x / 420, y / 160) - 0.5) * 190 + (fbm(x / 120 + 40, y / 40) - 0.5) * 16
  let knot = 0
  for (const [kx, ky, size, strength] of knots) {
    const dx = (x - kx) / (size * 1.9), dy = (y - ky) / size, d = dx * dx + dy * dy
    flow += strength * size * 1.5 * Math.exp(-d * 1.1)
    knot = Math.max(knot, Math.exp(-d * 9))
  }
  const ring = 0.5 + 0.5 * Math.sin(flow / 5.2 + fbm(x / 200, flow / 30) * 5)
  const broad = fbm(x / 600 + 9, flow / 46, 3)
  const fibre = noise(x / 46, flow * 1.15) * 0.6 + noise(x / 14 + 7, flow * 2.4) * 0.4
  const crack = smooth(0.032, 0, Math.abs(fbm(x / 520 + 3, flow / 62 + 11, 3) - 0.44)) * smooth(0.42, 0.62, noise(x / 230, y / 60 + 5))
  const i = y * W + x
  height[i] = ring * 0.5 + fibre * 0.7 + broad * 0.6 - crack * 2.2 - knot * 0.8
  light[i] = 0.2 + broad * 0.72 + ring * 0.13 + (fibre - 0.5) * 0.3 - crack * 0.6 - knot * 0.42
}
const grain = Buffer.alloc(W * H * 3)
for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
  const i = y * W + x
  const relief = height[Math.min(H - 1, y + 1) * W + x] - height[Math.max(0, y - 1) * W + x] // lit from above
  tone(light[i] + relief * 0.1).forEach((c, k) => { grain[i * 3 + k] = clamp(c, 0, 255) })
}
const raw = { raw: { width: W, height: H, channels: 3 } }
await sharp(grain, raw).webp({ quality: 55 }).toFile(join(output, 'grain.webp'))

// Logo: cut the red mark (without the tagline and phone number) out of the wood,
// then round its edges with light from the top left.
const crop = { left: 60, top: 14, width: 1060, height: 926 }
const w = 900, h = Math.round((w * crop.height) / crop.width)
const mark = await sharp(join(root, 'media-src', 'logow.jpg')).extract(crop).resize(w, h).removeAlpha().raw().toBuffer()
const mask = Buffer.alloc(w * h)
for (let i = 0; i < w * h; i += 1) mask[i] = clamp((235 - mark[i * 3 + 1]) / 150) * 255
const gray = { raw: { width: w, height: h, channels: 1 } }
const blurred = await sharp(mask, gray).blur(7).toColourspace('b-w').raw().toBuffer()
const wood = await sharp(grain, raw).extract({ left: 200, top: 0, width: 1140, height: Math.round((1140 * h) / w) }).resize(w, h).removeAlpha().raw().toBuffer()
const logo = Buffer.alloc(w * h * 4)
for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
  const i = y * w + x, at = (dx, dy) => blurred[clamp(y + dy, 0, h - 1) * w + clamp(x + dx, 0, w - 1)]
  const slope = (at(3, 0) - at(-3, 0) + (at(0, 3) - at(0, -3)) * 1.3) / 255
  for (let k = 0; k < 3; k += 1) logo[i * 4 + k] = clamp(wood[i * 3 + k] * (1.08 + slope * 0.95) + Math.max(0, slope) * 34, 0, 255)
  logo[i * 4 + 3] = mask[i]
}
await sharp(logo, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 65 }).toFile(join(output, 'logo.webp'))
// Small ones for the opening (src/intro.ts), which must start at once.
await sharp(join(output, 'logo.webp')).resize({ width: 640 }).webp({ quality: 62 }).toFile(join(output, 'logo-sm.webp'))
await sharp(join(output, 'grain.webp')).resize({ width: 640 }).webp({ quality: 45 }).toFile(join(output, 'grain-sm.webp'))
console.log('✓ wood grain and wood logo')
