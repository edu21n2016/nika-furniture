// The data contract between this site and the backend in worker/.
// The backend returns JSON in exactly these shapes; see src/data/api.ts
// for the endpoints. Every visitor-facing text field is bilingual.

export type Lang = 'en' | 'am'

/** A text in both site languages. */
export type Localized = Record<Lang, string>

/** An uploaded photo. `srcSm` is an optional ~800px version for cards and phones. */
export type Photo = {
  src: string
  srcSm?: string
  /** Size in pixels, saved when the photo is uploaded. The pages use it to show photos of any shape without cutting them. */
  width?: number
  height?: number
  /** The edges are one calm colour, so the background can run on beside or above the photo. */
  plain?: boolean
  /** Its edges are white, so it needs a tone to stand out from the page. */
  light?: boolean
  alt?: Localized
}

/** A room / collection, used for the showroom filter and the "shop by room" tiles. */
export type Room = {
  slug: string
  name: Localized
  tagline: Localized
  cover: Photo
  /** Wide photo for the top of the room's showroom page, so the cover is not shown twice. `focus` is the part to keep in view. */
  top?: { photo: Photo; focus?: string }
  /** Wide photo for the television of the home page, with the whole furniture on it. */
  tv?: Photo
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
  /** How long it takes, and what the shop promises. Left out when the shop has not said it. */
  delivery?: Localized
  guarantee?: Localized
  /** More words people may search for. Never shown. */
  otherNames?: string
  /** First photo is the cover. */
  photos: Photo[]
  /** Optional video of this piece (uploaded MP4). */
  video?: { src: string; poster?: Photo }
  tag?: ProductTag
  /** Price in Birr before any offer. Leave empty to show "Ask for price". */
  priceBirr?: number
  /** The price is where prices begin: "From … Birr". */
  priceFrom?: boolean
  /** Shown under featured pieces on the home page. */
  featured?: boolean
  /** Its place on the home page, smallest first. */
  homePlace?: number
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
  /** The film on TikTok, when it is not uploaded here. */
  tiktokUrl?: string
  /** Without one, the photo of the piece or a wooden panel is shown. */
  poster?: Photo
  /** Size of the film in pixels, saved at upload. Phone films are tall; without a size it counts as a wide one. */
  width?: number
  height?: number
  /** e.g. "0:48" */
  duration?: string
  /** Slug of a product shown in the video, if any. */
  productSlug?: string
}

/** One photo with its line of text in the home page slideshow. */
export type HeroSlide = {
  id: string
  photo: Photo
  title: Localized
  lead: Localized
}

export type Inquiry = {
  name: string
  phone: string
  room?: string
  productSlug?: string
  /** What they need, in their own words: "a bed". */
  item?: string
  /** As the visitor sees it, with the unit. */
  size?: string
  message: string
  /** Already made small by the browser. */
  photo?: Blob
  lang: Lang
  /** A trap: people never see this field, robots fill it in. */
  leave_empty?: string
}

/** Where the shop is. Empty parts are not shown. */
export type Address = { area: Localized; landmark: Localized; city: Localized }

/** The shop's own details. The same fields as in src/config/site.ts, which holds the defaults. */
export type SiteSettings = {
  phone: { display: string; tel: string }
  whatsapp: string
  telegram: string
  email: string
  socials: { tiktok: string; instagram: string; facebook: string }
  address: Address
  hours: Localized
  openTimes: { days: number[]; from: number; to: number; fromLabel: Localized }
  /** Coordinates such as "9.0108, 38.7613", or the name of the shop on Google Maps. Empty: the map looks for the address. */
  mapQuery: string
}
