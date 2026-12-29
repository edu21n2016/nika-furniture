// The categories of the Showroom (rooms in the database). The shop adds, changes, orders and deletes them itself.
import { Hono } from 'hono'
import type { HomeRoom, RoomLine } from '../src/admin/types'
import { HOME_ROOMS } from '../src/lib/homePlaces'
import { arePhotos, isId, no, sent, textColumns, unchanged, type Setup } from './adminInput'
import type { Env } from './index'
import { newSlug, photoOf, storedPhoto, textOf, type Row } from './shapes'
import { file, forget, HAS_PIECES } from './site'

export const rooms = new Hono<Setup>()

/** More would make the menu and the Showroom hard to read. */
const MOST_ROOMS = 12

const ROOMS = `SELECT r.*, ${file('cover')}, ${file('top')}, ${file('tv')} FROM rooms r JOIN files cover ON cover.id = r.cover_id LEFT JOIN files top ON top.id = r.top_id LEFT JOIN files tv ON tv.id = r.tv_id`
const roomOf = (env: Env, row: Row): HomeRoom => ({ id: row.id, name: textOf(row, 'name'), tagline: textOf(row, 'tagline'), cover: storedPhoto(env, row, 'cover')!, top: storedPhoto(env, row, 'top'), tv: storedPhoto(env, row, 'tv') })
const readRoom = (env: Env, id: number) => env.DB.prepare(`${ROOMS} WHERE r.id = ?`).bind(id).first<Row>()

rooms.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT r.*, ${file('cover')}, (SELECT count(*) FROM products WHERE room_id = r.id) AS pieces, ${HAS_PIECES} AS shown
     FROM rooms r JOIN files cover ON cover.id = r.cover_id ORDER BY r.sort, r.id`,
  ).all<Row>()
  let places = HOME_ROOMS
  return c.json(
    results.map((row): RoomLine => ({
      id: row.id,
      slug: row.slug,
      name: textOf(row, 'name'),
      tagline: textOf(row, 'tagline'),
      cover: photoOf(c.env, row, 'cover')!,
      pieces: row.pieces,
      shown: Boolean(row.shown),
      onHome: Boolean(row.shown) && places-- > 0,
    })),
  )
})

rooms.get('/:id{[0-9]+}', async (c) => {
  const row = await readRoom(c.env, Number(c.req.param('id')))
  return row ? c.json(roomOf(c.env, row)) : no(c, 'gone', 404)
})

/** The columns of a category from what the admin sent, or the reason why it is not right. */
async function checkRoom(env: Env, input: Record<string, unknown>) {
  const texts = textColumns(input, { name: 60, tagline: 160 })
  if (!texts) return 'text'
  if (!texts.name_en && !texts.name_am) return 'name'
  const { coverId = null, topId = null, tvId = null } = input
  if (coverId === null) return 'cover'
  if (!(await arePhotos(env, [coverId, topId, tvId].filter((photo) => photo !== null)))) return 'missing'
  return { ...texts, cover_id: coverId as number, top_id: topId as number | null, tv_id: tvId as number | null }
}

/** Another category with this name, in either language. Also stops a second one when the phone sends the same again. */
const SAME = `EXISTS (SELECT 1 FROM rooms WHERE id <> ?1 AND ((?2 <> '' AND lower(name_en) = lower(?2)) OR (?3 <> '' AND name_am = ?3)))`

rooms.post('/', async (c) => {
  const checked = await checkRoom(c.env, await sent(c))
  if (typeof checked === 'string') return no(c, checked)
  const { DB } = c.env
  const { name_en, name_am, tagline_en, tagline_am, cover_id, top_id, tv_id } = checked as typeof checked & Record<string, string>
  const slug = await newSlug(c.env, 'rooms', name_en)
  // One statement looks and writes, so two phones at the same moment cannot make it twice. A new category comes last.
  const { meta } = await DB.prepare(
    `INSERT INTO rooms (slug, name_en, name_am, tagline_en, tagline_am, cover_id, top_id, tv_id, sort)
     SELECT ?4, ?2, ?3, ?5, ?6, ?7, ?8, ?9, (SELECT coalesce(max(sort), 0) + 1 FROM rooms) WHERE NOT ${SAME} AND (SELECT count(*) FROM rooms) < ${MOST_ROOMS}`,
  )
    .bind(0, name_en, name_am, slug, tagline_en, tagline_am, cover_id, top_id, tv_id)
    .run()
  if (!meta.changes) return no(c, (await DB.prepare(`SELECT ${SAME} AS same`).bind(0, name_en, name_am).first('same')) ? 'same' : 'rooms', 409)
  await forget(c)
  return c.json({ id: meta.last_row_id, slug }, 201)
})

/** All categories in their new order. The first ones with furniture stand on the TV of the home page. */
rooms.put('/order', async (c) => {
  const { ids } = await sent(c)
  if (!Array.isArray(ids) || !ids.every(isId)) return no(c, 'text')
  await c.env.DB.prepare('UPDATE rooms SET sort = place.key FROM json_each(?) AS place WHERE rooms.id = place.value').bind(JSON.stringify(ids)).run()
  await forget(c)
  return c.json({ ok: true })
})

/** `seen`: the category as it was opened, in JSON. When it is different by now, somebody else changed it. The address never changes, so shared links keep working. */
rooms.put('/:id{[0-9]+}', async (c) => {
  const id = Number(c.req.param('id'))
  const input = await sent(c)
  const checked = await checkRoom(c.env, input)
  if (typeof checked === 'string') return no(c, checked)
  const old = await readRoom(c.env, id)
  if (!old) return no(c, 'gone', 404)
  if (input.seen !== JSON.stringify(roomOf(c.env, old))) return no(c, 'changed', 409)
  const { name_en, name_am, tagline_en, tagline_am, cover_id, top_id, tv_id } = checked as typeof checked & Record<string, string>
  const columns = ['name_en', 'name_am', 'tagline_en', 'tagline_am', 'cover_id', 'top_id', 'tv_id']
  // The part to keep in view belongs to the old photo. It looks once more while writing, for two people who save at the same moment.
  const { meta } = await c.env.DB.prepare(
    `UPDATE rooms SET name_en = ?2, name_am = ?3, tagline_en = ?4, tagline_am = ?5, cover_id = ?6, top_focus = CASE WHEN top_id IS ?7 THEN top_focus END, top_id = ?7, tv_id = ?8 WHERE id = ?1 AND NOT ${SAME} AND ${unchanged(columns, 9)}`,
  )
    .bind(id, name_en, name_am, tagline_en, tagline_am, cover_id, top_id, tv_id, ...columns.map((column) => old[column]))
    .run()
  if (!meta.changes) return no(c, (await c.env.DB.prepare(`SELECT ${SAME} AS same`).bind(id, name_en, name_am).first('same')) ? 'same' : 'changed', 409)
  await forget(c)
  return c.json({ ok: true })
})

/** Only an empty category can go, so furniture is never lost with it. Hidden pieces count too. */
rooms.delete('/:id{[0-9]+}', async (c) => {
  const id = Number(c.req.param('id'))
  const { meta } = await c.env.DB.prepare('DELETE FROM rooms WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM products WHERE room_id = ?1)').bind(id).run()
  if (!meta.changes) return (await readRoom(c.env, id)) ? no(c, 'used', 409) : no(c, 'gone', 404)
  await forget(c)
  return c.json({ ok: true })
})
