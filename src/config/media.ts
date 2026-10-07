// Fixed brand photography used by page sections (not admin-managed products).
// Each name maps to the -sm / -lg WebP pair made by `npm run images`.
import type { Photo } from '../data/types'

export const brandPhoto = (name: string): Photo => ({ src: `/media/${name}-lg.webp`, srcSm: `/media/${name}-sm.webp` })

export const brandMedia = {
  story: brandPhoto('fluted-cabinet'),
  /** Looping workshop film behind the About block on the home page. */
  storyVideo: '/media/video/fluted-cabinet.mp4',
  visit: brandPhoto('live-edge-dining'),
  aboutMain: brandPhoto('dovetail-joinery'),
  aboutDetail: brandPhoto('wood-grain'),
}
