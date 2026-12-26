// Fixed brand photography used by page sections (not admin-managed products).
// Each name maps to the -sm / -lg WebP pair made by `npm run images`.
import type { Photo } from '../data/types'

const WIDE = ['oak-dining', 'live-edge-dining', 'wood-grain']

export const brandPhoto = (name: string): Photo => ({
  src: `/media/${name}-lg.webp`,
  srcSm: `/media/${name}-sm.webp`,
  ...(WIDE.includes(name) ? { width: 1376, height: 768 } : { width: 1200, height: 896 }),
})

export const brandMedia = {
  showroom: brandPhoto('walnut-sideboard'),
  aboutTop: brandPhoto('walnut-sideboard'),
  aboutMain: brandPhoto('dovetail-joinery'),
  aboutDetail: brandPhoto('wood-grain'),
}
