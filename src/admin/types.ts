// What the admin pages and /api/admin send to each other.
import type { Lang, Localized, Photo, ProductTag, VideoKind } from '../data/types'

export type StoredPhoto = Photo & { id: number }
export type StoredFilm = { id: number; src: string }
export type Status = 'draft' | 'published'

/** What the admin fills in for a piece. */
export type PieceInput = {
  /** Slug of the room. */
  room: string
  name: Localized
  summary: Localized
  description: Localized
  material: Localized
  dimensions: Localized
  finish: Localized
  delivery: Localized
  guarantee: Localized
  otherNames: string
  priceBirr: number | null
  /** Shown as "From … Birr". */
  priceFrom: boolean
  offerPercent: number | null
  tag: ProductTag | null
  featured: boolean
  madeToOrder: boolean
  /** The first one is the cover. */
  photoIds: number[]
  filmId: number | null
  status: Status
}

export type Piece = Omit<PieceInput, 'photoIds' | 'filmId'> & {
  id: number
  slug: string
  photos: StoredPhoto[]
  film: StoredFilm | null
  updatedAt: string
}

/** One line in the furniture list. */
export type PieceLine = Pick<Piece, 'id' | 'slug' | 'room' | 'name' | 'priceBirr' | 'priceFrom' | 'offerPercent' | 'status'> & {
  /** Stands on the home page now. */
  onHome: boolean
  cover?: Photo
  /** Texts written in one language only. */
  halfTranslated: boolean
}

/** A video as the admin sees it. `tiktokUrl` and `duration` are empty when there is none. */
export type StoredVideo = {
  id: string
  title: Localized
  caption: Localized
  kind: VideoKind
  film: StoredFilm | null
  tiktokUrl: string
  poster: StoredPhoto | null
  duration: string
  /** The piece in the video. */
  productId: number | null
  status: Status
  updatedAt: string
}
export type VideoInput = Omit<StoredVideo, 'id' | 'film' | 'poster' | 'updatedAt'> & { filmId: number | null; posterId: number | null }

export type OrderStatus = 'new' | 'contacted' | 'closed'
/** What the list can show: orders that look like spam are kept apart from the others. */
export type OrderGroup = OrderStatus | 'spam'

/** An order from the Contact page. */
export type Order = {
  id: number
  name: string
  phone: string
  room: Localized | null
  /** `slug` only while visitors can see the piece. */
  piece: { slug: string | null; name: Localized } | null
  /** What the customer needs, in their own words. */
  item: string
  size: string
  message: string
  hasPhoto: boolean
  /** The language the customer used on the site. */
  lang: Lang
  status: OrderStatus
  spam: boolean
  /** Only the shop reads this. */
  note: string
  writtenAt: string
}
/** Every new order gets a higher number, so `latest` tells whether something came in. */
export type OrderNews = { count: number; latest: number }
export type OrderPage = { orders: Order[]; more: boolean; counts: Record<OrderGroup, number> }

/** A category in the list. `pieces` counts hidden ones too. `shown`: visitors see it. `onHome`: it stands on the TV of the home page. */
export type RoomLine = { id: number; slug: string; name: Localized; tagline: Localized; cover: Photo; pieces: number; shown: boolean; onHome: boolean }

export type HomeRoom = { id: number; name: Localized; tagline: Localized; cover: StoredPhoto; /** Wide, above the room in the Showroom. */ top: StoredPhoto | null; /** Wide, on the television of the home page. */ tv: StoredPhoto | null }
export type HomeSlide = { id: string; title: Localized; lead: Localized; photo: StoredPhoto }
/** What stands on the home page. The number of places never changes. */
export type HomePage = { pieces: { id: number; name: Localized; cover: Photo }[]; /** The rooms on the TV. */ rooms: { id: number; name: Localized; cover: Photo }[]; slides: HomeSlide[] }

/** The shop's details as the shop types them. The site gets the hours in words from these. */
export type ShopInput = {
  phone: string
  whatsapp: string
  telegram: string
  email: string
  tiktok: string
  instagram: string
  facebook: string
  area: Localized
  landmark: Localized
  /** The city. */
  address: Localized
  /** Coordinates or a place name for Google Maps. Empty: the address. */
  mapQuery: string
  /** 0 = Sunday. */
  days: number[]
  /** 8.5 = 8:30 in the morning. */
  from: number
  to: number
}

export type Me = { email: string; /** The test login of this computer. */ local: boolean }

export type Overview = { newOrders: number; published: number; drafts: number; videos: number; /** Pieces and videos with a text in one language only. */ halfPieces: number; halfVideos: number; /** The newest new orders. */ latest: { id: number; name: string; writtenAt: string; piece: Localized | null }[]; storedBytes: number; mostStored: number }

/**
 * Why the server refused, so the page can say it in the visitor's language.
 * `many`: too many photos. `missing`: a photo or film is no longer stored. `changed`: somebody else saved it in between.
 * `same`: a category with this name exists. `used`: a category with furniture in it. `rooms`: too many categories.
 * `translator`: the AI that translates did not answer.
 * `link`: not a TikTok link. `source`: a video without film and without link.
 */
export type Refusal = 'name' | 'room' | 'photos' | 'price' | 'offer' | 'text' | 'film' | 'file' | 'large' | 'full' | 'gone' | 'many' | 'missing' | 'changed' | 'link' | 'source' | 'phone' | 'whatsapp' | 'telegram' | 'email' | 'social' | 'address' | 'hours' | 'cover' | 'same' | 'used' | 'rooms' | 'translator'
