// All data the pages show goes through these functions.
//
// They call the Worker in worker/, which reads the database:
//
//   GET  /hero                → HeroSlide[]
//   GET  /rooms               → Room[]
//   GET  /products?room=slug  → Product[]
//   GET  /products/{slug}     → Product   (404 when missing)
//   GET  /videos?kind=kind    → Video[]
//   GET  /settings            → SiteSettings
//
// Orders are sent by outbox.ts, which keeps them when the internet fails.
//
// `npm run dev:sample` shows the sample content of mock.ts instead. A built site does so only
// with VITE_SAMPLE=yes, which vercel.json sets because Vercel has no database.
import type { HeroSlide, Product, Room, SiteSettings, Video, VideoKind } from './types'

const withoutWorker = import.meta.env.DEV || import.meta.env.VITE_SAMPLE === 'yes'
const API_URL = withoutWorker ? (import.meta.env.VITE_API_URL as string | undefined) : '/api'
/** Loaded only when it is used, so visitors never download it. */
const sample = () => import('./mock')

export const hasBackend = Boolean(API_URL)

// GET responses are kept until useApi.ts looks for news, so the header, footer and page asking for the
// same rooms list share one request. Failed requests are dropped so they can retry.
const cache = new Map<string, Promise<unknown>>()

function request<T>(path: string): Promise<T> {
  if (!cache.has(path)) cache.set(path, send<T>(path).catch((error) => {
    cache.delete(path)
    throw error
  }))
  return cache.get(path) as Promise<T>
}

/** The next question goes to the server again. */
export const forgetAnswers = () => cache.clear()

async function send<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`)
  if (!response.ok) throw new ApiError(response.status, `GET ${path} failed (${response.status})`)
  return response.json()
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  return API_URL ? request('/hero') : (await sample()).heroSlides
}

export async function getRooms(): Promise<Room[]> {
  return API_URL ? request('/rooms') : (await sample()).rooms
}

export async function getProducts(room?: string): Promise<Product[]> {
  if (API_URL) return request(`/products${room ? `?room=${encodeURIComponent(room)}` : ''}`)
  const { products } = await sample()
  return room ? products.filter((product) => product.room === room) : products
}

/** Resolves to null when the product does not exist. */
export async function getProduct(slug: string): Promise<Product | null> {
  if (!API_URL) return (await sample()).products.find((product) => product.slug === slug) ?? null
  try {
    return await request<Product>(`/products/${encodeURIComponent(slug)}`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export async function getVideos(kind?: VideoKind): Promise<Video[]> {
  if (API_URL) return request(`/videos${kind ? `?kind=${kind}` : ''}`)
  const { videos } = await sample()
  return kind ? videos.filter((video) => video.kind === kind) : videos
}

/** Null when there is no database; the site then uses config/site.ts. */
export async function getSettings(): Promise<SiteSettings | null> {
  return API_URL ? request('/settings') : null
}
