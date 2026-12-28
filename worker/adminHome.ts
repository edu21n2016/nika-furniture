// The photos of the home page. Their number is fixed: the shop changes what is in a place, never how many places there are.
import { Hono } from 'hono'
import type { HomePage, HomeRoom, HomeSlide, StoredPhoto } from '../src/admin/types'
import { HOME_PLACES } from '../src/lib/homePlaces'
import { isId, no, NOW, sent, textColumns, type Setup } from './adminInput'
import { homeIds, ON_HOME } from './homePlaces'
import type { Env } from './index'
import { photoOf, textOf, type Row } from './shapes'
import { file, forget } from './site'

export const home = new Hono<Setup>()

const stored = (env: Env, row: Row, name: string): StoredPhoto | null => (row[`${name}_id`] ? { id: row[`${name}_id`], ...photoOf(env, row, name)! } : null)

home.get('/', async (c) => {
  const [pieces, rooms, slides] = (
    await c.env.DB.batch<Row>([
      c.env.DB.prepare(
        `SELECT p.id, p.name_en, p.name_am, ${file('cover')} FROM products p JOIN files cover ON cover.id = (SELECT file_id FROM product_photos WHERE product_id = p.id ORDER BY sort LIMIT 1)
         WHERE p.id IN (${ON_HOME}) ORDER BY p.featured DESC, p.home_place, p.sort, p.id DESC`,
      ),
      c.env.DB.prepare(`SELECT r.*, ${file('cover')}, ${file('top')} FROM rooms r JOIN files cover ON cover.id = r.cover_id LEFT JOIN files top ON top.id = r.top_id ORDER BY r.sort`),
      c.env.DB.prepare(`SELECT s.*, ${file('photo')} FROM hero_slides s JOIN files photo ON photo.id = s.photo_id ORDER BY s.sort`),
    ])
  ).map(({ results }) => results)
  return c.json({
    pieces: pieces.map((row) => ({ id: row.id, name: textOf(row, 'name'), cover: photoOf(c.env, row, 'cover')! })),
    rooms: rooms.map((row): HomeRoom => ({ id: row.id, name: textOf(row, 'name'), tagline: textOf(row, 'tagline'), cover: stored(c.env, row, 'cover')!, top: stored(c.env, row, 'top') })),
    slides: slides.map((row): HomeSlide => ({ id: row.id, title: textOf(row, 'title'), lead: textOf(row, 'lead'), photo: stored(c.env, row, 'photo')! })),
  } satisfies HomePage)
})

/** The pieces on the home page, the main one first. The others stay in the Showroom. `seen` is the list that was on the screen before. */
home.put('/pieces', async (c) => {
  const { ids, seen } = await sent(c)
  if (!Array.isArray(ids) || !ids.every(isId) || ids.length > HOME_PLACES || new Set(ids).size !== ids.length) return no(c, 'text')
  if (JSON.stringify(seen) !== JSON.stringify(await homeIds(c.env))) return no(c, 'changed', 409)
  const { DB } = c.env
  const list = JSON.stringify(ids)
  const known = await DB.prepare("SELECT count(*) AS count FROM products WHERE status = 'published' AND id IN (SELECT value FROM json_each(?))").bind(list).first<number>('count')
  if (known !== ids.length) return no(c, 'gone', 404)
  await DB.batch([
    // Hidden pieces keep their wish to be on the home page.
    DB.prepare(`UPDATE products SET featured = 0, home_place = NULL, updated_at = ${NOW} WHERE featured = 1 AND status = 'published' AND id NOT IN (SELECT value FROM json_each(?))`).bind(list),
    DB.prepare(`UPDATE products SET updated_at = CASE WHEN featured = 0 THEN ${NOW} ELSE updated_at END, featured = 1, home_place = place.key FROM json_each(?) AS place WHERE products.id = place.value`).bind(list),
  ])
  await forget(c)
  return c.json({ ok: true })
})

const arePhotos = async (env: Env, ids: unknown[]) =>
  ids.every(isId) && (await env.DB.prepare("SELECT count(*) AS count FROM files WHERE type = 'photo' AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).first<number>('count')) === new Set(ids).size

home.put('/rooms/:id{[0-9]+}', async (c) => {
  const input = await sent(c)
  const texts = textColumns(input, { name: 60, tagline: 160 })
  if (!texts) return no(c, 'text')
  if (!texts.name_en && !texts.name_am) return no(c, 'name')
  const { coverId, topId = null } = input
  if (!(await arePhotos(c.env, topId === null ? [coverId] : [coverId, topId]))) return no(c, 'missing')
  // The part to keep in view belongs to the old photo.
  const { meta } = await c.env.DB.prepare(
    'UPDATE rooms SET name_en = ?1, name_am = ?2, tagline_en = ?3, tagline_am = ?4, cover_id = ?5, top_focus = CASE WHEN top_id IS ?6 THEN top_focus END, top_id = ?6 WHERE id = ?7',
  )
    .bind(texts.name_en, texts.name_am, texts.tagline_en, texts.tagline_am, coverId, topId, Number(c.req.param('id')))
    .run()
  if (!meta.changes) return no(c, 'gone', 404)
  await forget(c)
  return c.json({ ok: true })
})

home.put('/slides/:id', async (c) => {
  const input = await sent(c)
  const texts = textColumns(input, { title: 80, lead: 160 })
  if (!texts) return no(c, 'text')
  if (!texts.title_en && !texts.title_am) return no(c, 'name')
  if (!(await arePhotos(c.env, [input.photoId]))) return no(c, 'missing')
  const { meta } = await c.env.DB.prepare('UPDATE hero_slides SET title_en = ?, title_am = ?, lead_en = ?, lead_am = ?, photo_id = ? WHERE id = ?')
    .bind(texts.title_en, texts.title_am, texts.lead_en, texts.lead_am, input.photoId, c.req.param('id'))
    .run()
  if (!meta.changes) return no(c, 'gone', 404)
  await forget(c)
  return c.json({ ok: true })
})
