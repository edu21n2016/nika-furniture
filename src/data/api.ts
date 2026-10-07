// All data the pages show goes through these functions.
//
// Without VITE_API_URL they return the placeholder content in mock.ts.
// With VITE_API_URL=https://api.example.com they call the Python backend:
//
//   GET  /hero                → HeroSlide[]
//   GET  /rooms               → Room[]
//   GET  /products?room=slug  → Product[]
//   GET  /products/{slug}     → Product   (404 when missing)
//   GET  /videos?kind=kind    → Video[]
//   POST /inquiries           ← Inquiry   (201 on success)
import * as mock from './mock'
import type { HeroSlide, Inquiry, Product, Room, Video, VideoKind } from './types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

export const hasBackend = Boolean(API_URL)

// GET responses are kept for the visit, so the header, footer and page asking for the
// same rooms list share one request. Failed requests are dropped so they can retry.
const cache = new Map<string, Promise<unknown>>()

function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (init?.method && init.method !== 'GET') return send<T>(path, init)
  if (!cache.has(path)) cache.set(path, send<T>(path).catch((error) => {
    cache.delete(path)
    throw error
  }))
  return cache.get(path) as Promise<T>
}

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
  })
  if (!response.ok) throw new ApiError(response.status, `${init?.method ?? 'GET'} ${path} failed (${response.status})`)
  return response.status === 204 ? (undefined as T) : response.json()
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export function getHeroSlides(): Promise<HeroSlide[]> {
  return API_URL ? request('/hero') : Promise.resolve(mock.heroSlides)
}

export function getRooms(): Promise<Room[]> {
  return API_URL ? request('/rooms') : Promise.resolve(mock.rooms)
}

export function getProducts(room?: string): Promise<Product[]> {
  if (API_URL) return request(`/products${room ? `?room=${encodeURIComponent(room)}` : ''}`)
  return Promise.resolve(room ? mock.products.filter((product) => product.room === room) : mock.products)
}

/** Resolves to null when the product does not exist. */
export async function getProduct(slug: string): Promise<Product | null> {
  if (!API_URL) return mock.products.find((product) => product.slug === slug) ?? null
  try {
    return await request<Product>(`/products/${encodeURIComponent(slug)}`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export function getVideos(kind?: VideoKind): Promise<Video[]> {
  if (API_URL) return request(`/videos${kind ? `?kind=${kind}` : ''}`)
  return Promise.resolve(kind ? mock.videos.filter((video) => video.kind === kind) : mock.videos)
}

/** Only call when hasBackend is true; without a backend the form hands off to a chat app instead. */
export function submitInquiry(inquiry: Inquiry): Promise<void> {
  return request('/inquiries', { method: 'POST', body: JSON.stringify(inquiry) })
}
