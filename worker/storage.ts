// All reading and writing of stored photos goes through this file, so another storage could take its place.
import type { Env } from './index'

/** The real type of a photo, read from its first bytes. The name and type the browser gives are not trusted. */
export function photoType(bytes: Uint8Array): { type: string; ending: string } | null {
  const starts = (at: number, ...values: number[]) => values.every((value, index) => bytes[at + index] === value)
  if (starts(0, 0xff, 0xd8, 0xff)) return { type: 'image/jpeg', ending: 'jpg' }
  if (starts(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { type: 'image/png', ending: 'png' }
  if (starts(0, 0x52, 0x49, 0x46, 0x46) && starts(8, 0x57, 0x45, 0x42, 0x50)) return { type: 'image/webp', ending: 'webp' }
  return null
}

/** Uploads stop here, below the 10 GB that are free. */
export const MOST_STORED = 9_000_000_000

/** All photos and films together, also the photos of orders. */
export const storedBytes = async (env: Env) =>
  (await env.DB.prepare('SELECT (SELECT coalesce(sum(bytes), 0) FROM files) + (SELECT coalesce(sum(photo_bytes), 0) FROM inquiries) AS bytes').first<number>('bytes')) ?? 0

export const hasRoom = async (env: Env, bytes: number) => (await storedBytes(env)) + bytes <= MOST_STORED

/** Photos of customers get only a part, so nobody can fill the shop's storage through the order form. */
const MOST_ORDER_PHOTOS = 1_000_000_000
export const hasRoomForOrder = async (env: Env, bytes: number) =>
  Number(await env.DB.prepare('SELECT coalesce(sum(photo_bytes), 0) AS bytes FROM inquiries').first('bytes')) + bytes <= MOST_ORDER_PHOTOS && hasRoom(env, bytes)

/** Files never change after they are stored, so browsers may keep them for a year. */
const FOR_EVER = 'public, max-age=31536000, immutable'

export async function keepPhoto(env: Env, bytes: Uint8Array, { type, ending }: { type: string; ending: string }) {
  const key = `photos/${crypto.randomUUID()}.${ending}`
  await env.FILES.put(key, bytes, { httpMetadata: { contentType: type, cacheControl: FOR_EVER } })
  return key
}

export async function keepFilm(env: Env, film: ReadableStream) {
  const key = `films/${crypto.randomUUID()}.mp4`
  await env.FILES.put(key, film, { httpMetadata: { contentType: 'video/mp4', cacheControl: FOR_EVER } })
  return key
}

/** Looks at the first bytes of a stored film. "qt" is a film of an iPhone that most other phones cannot play. */
export async function isMp4(env: Env, key: string) {
  const start = await env.FILES.get(key, { range: { offset: 0, length: 12 } })
  const text = start ? new TextDecoder('latin1').decode(await start.arrayBuffer()) : ''
  return text.slice(4, 8) === 'ftyp' && !text.startsWith('qt', 8)
}

/** Keeps the photo of an order in the private storage. No address leads to it; only the admin can open it. */
export async function keepOrderPhoto(env: Env, bytes: Uint8Array, { type, ending }: { type: string; ending: string }) {
  const key = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ending}`
  await env.ORDER_PHOTOS.put(key, bytes, { httpMetadata: { contentType: type } })
  return key
}

export const dropOrderPhoto = (env: Env, key: string) => env.ORDER_PHOTOS.delete(key)
