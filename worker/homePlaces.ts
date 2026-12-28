import { HOME_PLACES } from '../src/lib/homePlaces'
import { NOW } from './adminInput'
import type { Env } from './index'

const SHOWN = "featured = 1 AND status = 'published'"

/** The pieces that stand on the home page. When the shop chose fewer than there are places, the newest others fill them (Home.tsx does the same). */
export const ON_HOME = `SELECT id FROM products WHERE status = 'published' AND EXISTS (SELECT 1 FROM product_photos WHERE product_id = products.id)
  ORDER BY featured DESC, home_place, sort, id DESC LIMIT ${HOME_PLACES}`

export const homeIds = async ({ DB }: Env) => (await DB.prepare(ON_HOME).all<{ id: number }>()).results.map(({ id }) => id)

/**
 * Puts the lists right after a piece changed. A piece that visitors see for the first time comes first in the Showroom.
 * A piece that is new on the home page gets the first place there, and the last one makes room for it: it leaves the
 * home page only. Its time of change moves too, so a form that was opened before does not bring it back.
 */
export const settle = ({ DB }: Env) =>
  DB.batch([
    DB.prepare(`UPDATE products SET sort = (SELECT min(sort) - 1 FROM products), shown_at = ${NOW} WHERE status = 'published' AND shown_at IS NULL`),
    DB.prepare(`UPDATE products SET home_place = NULL WHERE home_place IS NOT NULL AND NOT (${SHOWN})`),
    DB.prepare(`UPDATE products SET home_place = (SELECT coalesce(min(home_place), 0) - 1 FROM products) WHERE home_place IS NULL AND ${SHOWN}`),
    DB.prepare(`UPDATE products SET featured = 0, home_place = NULL, updated_at = ${NOW} WHERE ${SHOWN} AND id NOT IN (SELECT id FROM products WHERE ${SHOWN} ORDER BY home_place, sort, id DESC LIMIT ${HOME_PLACES})`),
  ])
