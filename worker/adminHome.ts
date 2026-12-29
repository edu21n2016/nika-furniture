// The photos of the home page. Their number is fixed: the shop changes what is in a place, never how many places there are.
import { Hono } from 'hono'
import type { HomePage, HomeSlide } from '../src/admin/types'
import { HOME_PLACES, HOME_ROOMS } from '../src/lib/homePlaces'
import { arePhotos, isId, no, NOW, sent, textColumns, unchanged, type Setup } from './adminInput'
import { ON_HOME } from './homePlaces'
import type { Env } from './index'
import { photoOf, storedPhoto, textOf, type Row } from './shapes'
import { file, forget, HAS_PIECES } from './site'

export const home = new Hono<Setup>()

const SLIDES = `SELECT s.*, ${file('photo')} FROM hero_slides s JOIN files photo ON photo.id = s.photo_id`
const slideOf = (env: Env, row: Row): HomeSlide => ({ id: row.id, title: textOf(row, 'title'), lead: textOf(row, 'lead'), photo: storedPhoto(env, row, 'photo')! })

home.get('/', async (c) => {
  const [pieces, rooms, slides] = (
    await c.env.DB.batch<Row>([
      c.env.DB.prepare(
        `SELECT p.id, p.name_en, p.name_am, ${file('cover')} FROM products p JOIN files cover ON cover.id = (SELECT file_id FROM product_photos WHERE product_id = p.id ORDER BY sort LIMIT 1)
         WHERE p.id IN (${ON_HOME}) ORDER BY p.featured DESC, p.home_place, p.sort, p.id DESC`,
      ),
      c.env.DB.prepare(`SELECT r.*, ${file('cover')} FROM rooms r JOIN files cover ON cover.id = r.cover_id WHERE ${HAS_PIECES} ORDER BY r.sort, r.id LIMIT ${HOME_ROOMS}`),
      c.env.DB.prepare(`${SLIDES} ORDER BY s.sort`),
    ])
  ).map(({ results }) => results)
  return c.json({
    pieces: pieces.map((row) => ({ id: row.id, name: textOf(row, 'name'), cover: photoOf(c.env, row, 'cover')! })),
    rooms: rooms.map((row) => ({ id: row.id, name: textOf(row, 'name'), cover: photoOf(c.env, row, 'cover')! })),
    slides: slides.map((row) => slideOf(c.env, row)),
  } satisfies HomePage)
})

/** The pieces on the home page, the main one first. The others stay in the Showroom. `seen` is the list that was on the screen before. */
home.put('/pieces', async (c) => {
  const { ids, seen } = await sent(c)
  if (!Array.isArray(ids) || !ids.every(isId) || ids.length > HOME_PLACES || new Set(ids).size !== ids.length) return no(c, 'text')
  const { DB } = c.env
  const list = JSON.stringify(ids)
  const known = await DB.prepare("SELECT count(*) AS count FROM products WHERE status = 'published' AND id IN (SELECT value FROM json_each(?))").bind(list).first<number>('count')
  if (known !== ids.length) return no(c, 'gone', 404)
  // One statement looks and writes, so of two people who save at the same moment only one gets through. Hidden pieces keep their wish to be on the home page.
  const { meta } = await DB.prepare(
    `UPDATE products SET updated_at = CASE WHEN featured = (id IN (SELECT value FROM json_each(?1))) THEN updated_at ELSE ${NOW} END,
       featured = id IN (SELECT value FROM json_each(?1)), home_place = (SELECT key FROM json_each(?1) WHERE value = products.id)
     WHERE status = 'published' AND (featured = 1 OR id IN (SELECT value FROM json_each(?1))) AND (SELECT json_group_array(id) FROM (${ON_HOME})) = ?2`,
  )
    .bind(list, JSON.stringify(seen ?? null))
    .run()
  if (!meta.changes) return no(c, 'changed', 409)
  await forget(c)
  return c.json({ ok: true })
})

/** `seen`: the slide as it was opened, in JSON. When it is different by now, somebody else changed it. */
home.put('/slides/:id', async (c) => {
  const input = await sent(c)
  const texts = textColumns(input, { title: 80, lead: 160 })
  if (!texts) return no(c, 'text')
  if (!texts.title_en && !texts.title_am) return no(c, 'name')
  if (!(await arePhotos(c.env, [input.photoId]))) return no(c, 'missing')
  const old = await c.env.DB.prepare(`${SLIDES} WHERE s.id = ?`).bind(c.req.param('id')).first<Row>()
  if (!old) return no(c, 'gone', 404)
  if (input.seen !== JSON.stringify(slideOf(c.env, old))) return no(c, 'changed', 409)
  // It looks once more while writing, for two people who save at the same moment.
  const columns = ['title_en', 'title_am', 'lead_en', 'lead_am', 'photo_id']
  const { meta } = await c.env.DB.prepare(`UPDATE hero_slides SET title_en = ?1, title_am = ?2, lead_en = ?3, lead_am = ?4, photo_id = ?5 WHERE id = ?6 AND ${unchanged(columns, 7)}`)
    .bind(texts.title_en, texts.title_am, texts.lead_en, texts.lead_am, input.photoId, c.req.param('id'), ...columns.map((column) => old[column]))
    .run()
  if (!meta.changes) return no(c, 'changed', 409)
  await forget(c)
  return c.json({ ok: true })
})
