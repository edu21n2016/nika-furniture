// What the admin pages and /api/admin send to each other.
import type { Localized, Photo, ProductTag } from '../data/types'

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
  otherNames: string
  priceBirr: number | null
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
export type PieceLine = Pick<Piece, 'id' | 'slug' | 'room' | 'name' | 'priceBirr' | 'offerPercent' | 'featured' | 'status'> & {
  cover?: Photo
  /** Texts written in one language only. */
  halfTranslated: boolean
}

export type Me = { email: string; /** The test login of this computer. */ local: boolean }

export type Overview = { newOrders: number; published: number; drafts: number; storedBytes: number; mostStored: number }

/**
 * Why the server refused, so the page can say it in the visitor's language.
 * `many`: too many photos. `missing`: a photo or film is no longer stored. `changed`: somebody else saved the piece in between.
 */
export type Refusal = 'name' | 'room' | 'photos' | 'price' | 'offer' | 'text' | 'film' | 'file' | 'large' | 'full' | 'gone' | 'many' | 'missing' | 'changed'
