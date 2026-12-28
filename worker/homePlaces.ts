import { HOME_PLACES } from '../src/lib/homePlaces'
import type { Env } from './index'

const SHOWN = "featured = 1 AND status = 'published'"

/**
 * Puts the home page right after a piece changed. A piece that is new there gets the first place, and the last one
 * makes room for it: it leaves the home page only and stays in the Showroom.
 */
export const settleHome = ({ DB }: Env) =>
  DB.batch([
    DB.prepare(`UPDATE products SET home_place = NULL WHERE home_place IS NOT NULL AND NOT (${SHOWN})`),
    DB.prepare(`UPDATE products SET home_place = (SELECT coalesce(min(home_place), 0) - 1 FROM products) WHERE home_place IS NULL AND ${SHOWN}`),
    DB.prepare(`UPDATE products SET featured = 0, home_place = NULL WHERE ${SHOWN} AND id NOT IN (SELECT id FROM products WHERE ${SHOWN} ORDER BY home_place, sort, id DESC LIMIT ${HOME_PLACES})`),
  ])
