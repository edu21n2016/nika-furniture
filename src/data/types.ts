// The data contract between this site and the (future) Python backend.
// The backend should return JSON in exactly these shapes; see src/data/api.ts
// for the endpoints. Every visitor-facing text field is bilingual.

export type Lang = 'en' | 'am'

/** A text in both site languages. */
export type Localized = Record<Lang, string>

/** An uploaded photo. `srcSm` is an optional ~800px version for cards and phones. */
export type Photo = {
  src: string
  srcSm?: string
  alt?: Localized
}

/** A room / collection, used for the showroom filter and the "shop by room" tiles. */
export type Room = {
  slug: string
  name: Localized
  tagline: Localized
  cover: Photo
}

export type ProductTag = 'new' | 'limited'

export type Product = {
  slug: string
  name: Localized
  /** Slug of the Room this piece belongs to. */
  room: string
  summary: Localized
  description: Localized
  material: Localized
  dimensions: Localized
  finish: Localized
  /** First photo is the cover. */
  photos: Photo[]
  /** Optional video of this piece (uploaded MP4). */
  video?: { src: string; poster?: Photo }
  tag?: ProductTag
  /** Shown in the Signature Pieces gallery on the home page. */
  featured?: boolean
  /** Shown in the New Arrivals rail on the home page. */
  newArrival?: boolean
  /** Limited-time discount, e.g. { percent: 15 }. */
  offer?: { percent: number }
  /** Can be made to other sizes / finishes on request. */
  madeToOrder?: boolean
}

export type VideoKind = 'workshop' | 'showroom' | 'delivery'

export type Video = {
  id: string
  title: Localized
  caption: Localized
  kind: VideoKind
  /** Uploaded MP4. Empty while the admin has not uploaded the file yet. */
  src?: string
  poster: Photo
  /** e.g. "0:48" */
  duration?: string
  /** Slug of a product shown in the video, if any. */
  productSlug?: string
}

export type HeroSlide = {
  id: string
  photo: Photo
  /** Optional MP4; the photo is used as the poster and as the fallback. */
  video?: string
  eyebrow: Localized
  title: Localized
  accent: Localized
  copy: Localized
}

export type Inquiry = {
  name: string
  phone: string
  room?: string
  productSlug?: string
  message: string
  lang: Lang
}
