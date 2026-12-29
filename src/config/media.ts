// Fixed brand photography used by page sections (not admin-managed products).
// Each name maps to the -sm / -lg WebP pair made by `npm run images`.
import type { Photo } from '../data/types'

export const brandPhoto = (name: string): Photo => ({
  src: `/media/${name}-lg.webp`,
  srcSm: `/media/${name}-sm.webp`,
  width: 1200,
  height: 896,
})

export const brandMedia = {
  showroom: { ...brandPhoto('work/hero-kitchen'), width: 1080, height: 1920 },
  aboutTop: { ...brandPhoto('work/about-kitchen'), width: 1080, height: 810 },
  aboutMain: { ...brandPhoto('work/about-workshop'), width: 1080, height: 1090 },
}
