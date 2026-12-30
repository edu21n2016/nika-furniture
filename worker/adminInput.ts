// Small checks for what the admin pages send. Nothing from the browser is trusted.
import type { Context } from 'hono'
import type { Me, Refusal } from '../src/admin/types'
import type { Env } from './index'

export type Setup = { Bindings: Env; Variables: { me: Me } }

export const no = (c: Context<Setup>, error: Refusal, status: 400 | 404 | 409 | 413 | 503 | 507 = 400) => c.json({ error }, status)

/** What was sent, or nothing when it is not an object. */
export async function sent(c: Context<Setup>): Promise<Record<string, unknown>> {
  const input: unknown = await c.req.json().catch(() => null)
  return typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
}

export const wholeIn = (value: unknown, from: number, to: number): value is number => Number.isInteger(value) && (value as number) >= from && (value as number) <= to
export const isId = (value: unknown): value is number => wholeIn(value, 1, 1e12)
export const isStatus = (value: unknown): value is 'draft' | 'published' => value === 'draft' || value === 'published'
/** The number a new piece or video gets on the phone. */
export const clientIdOf = (value: unknown) => (typeof value === 'string' && /^[0-9a-f-]{36}$/.test(value) ? value : null)

/** The columns of texts in two languages, or null when one is too long or no text. */
export function textColumns(input: Record<string, unknown>, most: Record<string, number>): Record<string, string> | null {
  const columns: Record<string, string> = {}
  for (const [field, length] of Object.entries(most)) {
    const text = input[field] as { en?: unknown; am?: unknown } | undefined
    for (const lang of ['en', 'am'] as const) {
      const value = text?.[lang] ?? ''
      if (typeof value !== 'string' || value.length > length) return null
      columns[`${field}_${lang}`] = value.trim()
    }
  }
  return columns
}

export const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"

/** Whether all of them are stored photos. */
export const arePhotos = async (env: Env, ids: unknown[]) =>
  ids.every(isId) && (await env.DB.prepare("SELECT count(*) AS count FROM files WHERE type = 'photo' AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).first<number>('count')) === new Set(ids).size

/** For the end of an UPDATE: nobody changed these columns since `old` was read. `first` is the number of its first `?`. */
export const unchanged = (columns: string[], first: number) => columns.map((column, index) => `${column} IS ?${first + index}`).join(' AND ')
