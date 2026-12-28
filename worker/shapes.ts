// Turns database rows into the shapes the site uses.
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
  }
}
