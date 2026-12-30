// Turns database rows into the shapes the site uses.
import type { StoredPhoto } from '../src/admin/types'
import type { Localized, Photo } from '../src/data/types'
import type { Env } from './index'

/** A database row. The columns are listed in migrations/. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>

export const textOf = (row: Row, field: string): Localized => ({ en: row[`${field}_en`], am: row[`${field}_am`] })

/** Keys that start with "/" are files of the website itself. */
const address = (env: Env, key: string) => (key.startsWith('/') ? key : `${env.FILES_URL}/${key}`)

export const filmOf = (env: Env, row: Row, name: string): string | undefined => (row[`${name}_key`] ? address(env, row[`${name}_key`]) : undefined)

export function photoOf(env: Env, row: Row, name: string): Photo | undefined {
  if (!row[`${name}_key`]) return undefined
  return {
    src: address(env, row[`${name}_key`]),
    ...(row[`${name}_key_sm`] && { srcSm: address(env, row[`${name}_key_sm`]) }),
    ...(row[`${name}_width`] && row[`${name}_height`] && { width: row[`${name}_width`], height: row[`${name}_height`] }),
    ...(row[`${name}_plain`] && { plain: true }),
    ...(row[`${name}_light`] && { light: true }),
  }
}

export const storedPhoto = (env: Env, row: Row, name: string): StoredPhoto | null => (row[`${name}_id`] ? { id: row[`${name}_id`], ...photoOf(env, row, name)! } : null)

/** The address of a new piece or category: its English name, or a short code when there is only an Amharic one. It never changes, so shared links keep working. */
// The database compares patterns of at most 50 bytes, so the name is cut well before that.
export async function newSlug(env: Env, table: 'products' | 'rooms', name: string) {
  const plain = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 45).replace(/-+$/, '')
  if (!plain) return `${table === 'rooms' ? 'room' : 'piece'}-${crypto.randomUUID().slice(0, 8)}`
  // An order keeps the address of its piece. After that piece is deleted, a new one must not take the order over.
  const ordered = table === 'products' ? 'UNION SELECT product FROM inquiries WHERE product = ?1 OR product LIKE ?2' : ''
  const { results } = await env.DB.prepare(`SELECT slug FROM ${table} WHERE slug = ?1 OR slug LIKE ?2 ${ordered}`).bind(plain, `${plain}-%`).all<{ slug: string }>()
  const taken = new Set(results.map(({ slug }) => slug))
  if (!taken.has(plain)) return plain
  let number = 2
  while (taken.has(`${plain}-${number}`)) number += 1
  return `${plain}-${number}`
}
