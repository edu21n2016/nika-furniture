// What the shop does in the admin. Every route here is behind onlyAdmin (auth.ts).
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import type { Overview, Piece, PieceLine, Refusal, StoredFilm, StoredPhoto } from '../src/admin/types'
import { clientIdOf, isId, isStatus, no, NOW, sent, textColumns, wholeIn, type Setup } from './adminInput'
import { home } from './adminHome'
import { adminOrders } from './adminOrders'
import { settings } from './adminSettings'
import { rooms } from './adminRooms'
import { videos } from './adminVideos'
import { onlyAdmin } from './auth'
import { ON_HOME, settling } from './homePlaces'
import type { Env } from './index'
import { filmOf, photoOf, textOf, type Row, newSlug } from './shapes'
import { file, forget } from './site'
import { hasRoom, isMp4, keepFilm, keepPhoto, MOST_STORED, photoType, storedBytes } from './storage'
import { translate } from './translate'

const MOST_PHOTO = 3 * 1024 * 1024
const MOST_FILM = 50 * 1024 * 1024
const MOST_PHOTOS = 24

export const admin = new Hono<Setup>()
admin.use(onlyAdmin)
admin.route('/videos', videos)
admin.route('/orders', adminOrders)
admin.route('/home', home)
admin.route('/rooms', rooms)
admin.route('/settings', settings)

admin.get('/me', (c) => c.json(c.get('me')))

admin.get('/overview', async (c) => {
  const half = (table: string, fields: readonly string[]) => `(SELECT count(*) FROM ${table} WHERE ${fields.map((field) => `(${field}_en = '') <> (${field}_am = '')`).join(' OR ')})`
  const [counts, latest] = await c.env.DB.batch<Row>([
    c.env.DB.prepare(
      `SELECT (SELECT count(*) FROM inquiries WHERE status = 'new' AND spam = 0) AS newOrders,
              (SELECT count(*) FROM products WHERE status = 'published') AS published,
              (SELECT count(*) FROM products WHERE status = 'draft') AS drafts,
              (SELECT count(*) FROM videos WHERE status = 'published') AS videos,
              ${half('products', TEXTS)} AS halfPieces, ${half('videos', ['title', 'caption'])} AS halfVideos`,
    ),
    c.env.DB.prepare("SELECT i.id, i.name, coalesce(i.written_at, i.created_at) AS written, p.name_en, p.name_am FROM inquiries i LEFT JOIN products p ON p.slug = i.product WHERE i.status = 'new' AND i.spam = 0 ORDER BY i.id DESC LIMIT 3"),
  ])
  return c.json({
    ...(counts.results[0] as Pick<Overview, 'newOrders' | 'published' | 'drafts' | 'videos' | 'halfPieces' | 'halfVideos'>),
    latest: latest.results.map((row) => ({ id: row.id, name: row.name, writtenAt: row.written, piece: row.name_en === null ? null : textOf(row, 'name') })),
    storedBytes: await storedBytes(c.env),
    mostStored: MOST_STORED,
  } satisfies Overview)
})

/** Fills in the other language. The shop reads it before it is saved; nothing is stored here. */
admin.post('/translate', bodyLimit({ maxSize: 20_000, onError: (c) => c.json({ error: 'text' satisfies Refusal }, 413) }), async (c) => {
  const { text, to } = await sent(c)
  if (typeof text !== 'string' || !text.trim() || text.length > 3000 || (to !== 'en' && to !== 'am')) return no(c, 'text')
  const translated = await translate(c.env, text.trim(), to)
  return translated ? c.json({ text: translated }) : no(c, 'translator', 503)
})

// ── Furniture ──

const TEXTS = ['name', 'summary', 'description', 'material', 'dimensions', 'finish', 'delivery', 'guarantee'] as const

admin.get('/products', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT p.*, r.slug AS room, p.id IN (${ON_HOME}) AS on_home, ${file('cover')} FROM products p JOIN rooms r ON r.id = p.room_id
     LEFT JOIN files cover ON cover.id = (SELECT file_id FROM product_photos WHERE product_id = p.id ORDER BY sort LIMIT 1)
     ORDER BY p.sort, p.id DESC`,
  ).all<Row>()
  return c.json(
    results.map((row): PieceLine => ({
      id: row.id,
      slug: row.slug,
      room: row.room,
      name: textOf(row, 'name'),
      priceBirr: row.price_birr,
      priceFrom: Boolean(row.price_from),
      offerPercent: row.offer_percent,
      onHome: Boolean(row.on_home),
      status: row.status,
      cover: photoOf(c.env, row, 'cover'),
      halfTranslated: TEXTS.some((text) => Boolean(row[`${text}_en`]) !== Boolean(row[`${text}_am`])),
    })),
  )
})

async function readPiece(env: Env, id: number): Promise<Piece | null> {
  const [[row], photos] = (
    await env.DB.batch<Row>([
      env.DB.prepare(`SELECT p.*, r.slug AS room, ${file('film')} FROM products p JOIN rooms r ON r.id = p.room_id LEFT JOIN files film ON film.id = p.film_id WHERE p.id = ?`).bind(id),
      env.DB.prepare(`SELECT photo.id, ${file('photo')} FROM product_photos pp JOIN files photo ON photo.id = pp.file_id WHERE pp.product_id = ? ORDER BY pp.sort`).bind(id),
    ])
  ).map(({ results }) => results)
  if (!row) return null
  const [name, summary, description, material, dimensions, finish, delivery, guarantee] = TEXTS.map((text) => textOf(row, text))
  return {
    id: row.id,
    slug: row.slug,
    room: row.room,
    name,
    summary,
    description,
    material,
    dimensions,
    finish,
    delivery,
    guarantee,
    otherNames: row.other_names,
    priceBirr: row.price_birr,
    priceFrom: Boolean(row.price_from),
    offerPercent: row.offer_percent,
    tag: row.tag,
    featured: Boolean(row.featured),
    madeToOrder: Boolean(row.made_to_order),
    photos: photos.map((photo): StoredPhoto => ({ id: photo.id, ...photoOf(env, photo, 'photo')! })),
    film: row.film_id ? ({ id: row.film_id, src: filmOf(env, row, 'film')! } satisfies StoredFilm) : null,
    status: row.status,
    updatedAt: row.updated_at,
  }
}

admin.get('/products/:id{[0-9]+}', async (c) => {
  const piece = await readPiece(c.env, Number(c.req.param('id')))
  return piece ? c.json(piece) : no(c, 'gone', 404)
})

/** The columns of a piece from what the admin sent, or the reason why it is not right. Nothing from the browser is trusted. */
async function checkPiece(env: Env, input: Record<string, unknown>): Promise<{ columns: Record<string, string | number | null>; photoIds: number[] } | Refusal> {
  const texts = textColumns(input, { name: 120, summary: 300, description: 3000, material: 300, dimensions: 300, finish: 300, delivery: 300, guarantee: 300 })
  if (!texts) return 'text'
  const columns: Record<string, string | number | null> = texts
  if (!columns.name_en && !columns.name_am) return 'name'

  const { otherNames = '', priceBirr = null, offerPercent = null, tag = null, filmId = null, photoIds = [], status } = input
  if (typeof otherNames !== 'string' || otherNames.length > 300) return 'text'
  if (priceBirr !== null && !wholeIn(priceBirr, 1, 100_000_000)) return 'price'
  if (offerPercent !== null && !wholeIn(offerPercent, 1, 90)) return 'offer'
  if (tag !== null && tag !== 'new' && tag !== 'limited') return 'text'
  if (!isStatus(status)) return 'text'
  if (Array.isArray(photoIds) && photoIds.length > MOST_PHOTOS) return 'many'
  if (!Array.isArray(photoIds) || new Set(photoIds).size !== photoIds.length || !photoIds.every(isId)) return 'photos'
  if (status === 'published' && !photoIds.length) return 'photos'
  if (filmId !== null && !isId(filmId)) return 'film'

  const [room, photos, film] = (
    await env.DB.batch<Row>([
      env.DB.prepare('SELECT id FROM rooms WHERE slug = ?').bind(typeof input.room === 'string' ? input.room : ''),
      env.DB.prepare("SELECT count(*) AS count FROM files WHERE type = 'photo' AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(photoIds)),
      env.DB.prepare("SELECT id FROM files WHERE type = 'film' AND id = ?").bind(filmId),
    ])
  ).map(({ results }) => results[0])
  if (!room) return 'room'
  if (photos.count !== photoIds.length) return 'missing'
  if (filmId !== null && !film) return 'missing'

  Object.assign(columns, {
    room_id: room.id,
    other_names: otherNames.trim(),
    price_birr: priceBirr,
    price_from: Number(Boolean(priceBirr && input.priceFrom)),
    offer_percent: offerPercent,
    tag,
    featured: Number(Boolean(input.featured)),
    made_to_order: Number(Boolean(input.madeToOrder)),
    film_id: filmId,
    status,
  })
  return { columns, photoIds: photoIds as number[] }
}

type Checked = Exclude<Awaited<ReturnType<typeof checkPiece>>, string>

/** Writes a changed piece. With `seen`, only when nobody changed it since then; the answer tells whether it was written. */
async function updatePiece(env: Env, id: number, { columns, photoIds }: Checked, seen?: string) {
  const { DB } = env
  const names = Object.keys(columns)
  const still = `EXISTS (SELECT 1 FROM products WHERE id = ?1 AND updated_at = coalesce(?2, updated_at))`
  // All three look at the same moment, so the piece itself is written last.
  const answers = await DB.batch([
    DB.prepare(`DELETE FROM product_photos WHERE product_id = ?1 AND ${still}`).bind(id, seen ?? null),
    DB.prepare(`INSERT INTO product_photos (product_id, file_id, sort) SELECT ?1, value, key FROM json_each(?3) WHERE ${still}`).bind(id, seen ?? null, JSON.stringify(photoIds)),
    DB.prepare(`UPDATE products SET ${names.map((name, index) => `${name} = ?${index + 3}`).join(', ')}, updated_at = ${NOW} WHERE id = ?1 AND updated_at = coalesce(?2, updated_at)`).bind(id, seen ?? null, ...Object.values(columns)),
    ...settling(env),
  ])
  return answers[2].meta.changes > 0
}

async function addPiece(env: Env, { columns, photoIds }: Checked, clientId: string | null) {
  const { DB } = env
  const slug = await newSlug(env, 'products', String(columns.name_en))
  const names = Object.keys(columns)
  // A new piece comes first in the list. Its number comes from the clock: the number of a deleted piece must never come back,
  // or somebody whose list is still open would hide or delete the new piece instead.
  await DB.batch([
    DB.prepare(`INSERT INTO products (id, slug, client_id, ${names.join(', ')}, sort) SELECT max(coalesce(max(id), 0) + 1, CAST(unixepoch('subsec') * 100 AS INTEGER)), ?, ?, ${names.map(() => '?').join(', ')}, coalesce(min(sort), 0) - 1 FROM products`).bind(slug, clientId, ...Object.values(columns)),
    DB.prepare('INSERT INTO product_photos (product_id, file_id, sort) SELECT (SELECT id FROM products WHERE slug = ?), value, key FROM json_each(?)').bind(slug, JSON.stringify(photoIds)),
    ...settling(env),
  ])
  return DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first<number>('id')
}

admin.post('/products', async (c) => {
  const input = await sent(c)
  const checked = await checkPiece(c.env, input)
  if (typeof checked === 'string') return no(c, checked)
  const clientId = clientIdOf(input.clientId)
  const save = async () => {
    // The phone did not hear our first answer and sends the piece again, perhaps with more text by now.
    const known = clientId && (await c.env.DB.prepare('SELECT id FROM products WHERE client_id = ?').bind(clientId).first<number>('id'))
    if (known) await updatePiece(c.env, known, checked)
    return known || addPiece(c.env, checked, clientId)
  }
  // Fails when another piece takes the same address at the same moment. The second time it gets the next one.
  const id = await save().catch(save)
  const piece = await readPiece(c.env, id!)
  await forget(c, piece!.slug)
  return c.json(piece, 201)
})

admin.put('/products/:id{[0-9]+}', async (c) => {
  const id = Number(c.req.param('id'))
  const slug = await c.env.DB.prepare('SELECT slug FROM products WHERE id = ?').bind(id).first<string>('slug')
  if (!slug) return no(c, 'gone', 404)
  const input = await sent(c)
  const checked = await checkPiece(c.env, input)
  if (typeof checked === 'string') return no(c, checked)
  // Without this, the last of two people to save would wipe the work of the other.
  if (typeof input.updatedAt !== 'string' || !(await updatePiece(c.env, id, checked, input.updatedAt))) return no(c, 'changed', 409)
  await forget(c, slug)
  return c.json(await readPiece(c.env, id))
})

admin.put('/products/:id{[0-9]+}/status', async (c) => {
  const id = Number(c.req.param('id'))
  const { status } = await sent(c)
  if (!isStatus(status)) return no(c, 'text')
  const piece = await c.env.DB.prepare('SELECT slug, EXISTS (SELECT 1 FROM product_photos WHERE product_id = products.id) AS photos FROM products WHERE id = ?').bind(id).first<Row>()
  if (!piece) return no(c, 'gone', 404)
  if (status === 'published' && !piece.photos) return no(c, 'photos')
  await c.env.DB.batch([c.env.DB.prepare(`UPDATE products SET status = ?, updated_at = ${NOW} WHERE id = ?`).bind(status, id), ...settling(c.env)])
  await forget(c, piece.slug)
  return c.json({ ok: true })
})

/** The photos stay in the storage until the nightly cleaning (cleaning.ts). */
admin.delete('/products/:id{[0-9]+}', async (c) => {
  const slug = await c.env.DB.prepare('DELETE FROM products WHERE id = ? RETURNING slug').bind(Number(c.req.param('id'))).first<string>('slug')
  if (!slug) return no(c, 'gone', 404)
  await forget(c, slug)
  return c.json({ ok: true })
})

/** All pieces in their new order. */
admin.put('/products/order', async (c) => {
  const { ids } = await sent(c)
  if (!Array.isArray(ids) || !ids.every(isId)) return no(c, 'text')
  await c.env.DB.prepare('UPDATE products SET sort = place.key FROM json_each(?) AS place WHERE products.id = place.value').bind(JSON.stringify(ids)).run()
  await forget(c)
  return c.json({ ok: true })
})

// ── Photos and films ──

/** A file that is not in the database would stay in the storage for ever. */
async function dropFiles(env: Env, keys: string[], error: unknown): Promise<never> {
  await env.FILES.delete(keys)
  throw error
}

/** One photo in two sizes, both already made by the browser. */
admin.post('/photos', bodyLimit({ maxSize: 2 * MOST_PHOTO, onError: (c) => c.json({ error: 'large' satisfies Refusal }, 413) }), async (c) => {
  const form = await c.req.raw.formData().catch(() => null)
  const sizes: { bytes: Uint8Array; kind: NonNullable<ReturnType<typeof photoType>> }[] = []
  for (const name of ['large', 'small']) {
    const part = form?.get(name)
    if (!part || typeof part === 'string') return no(c, 'file')
    if (part.size > MOST_PHOTO) return no(c, 'large', 413)
    const bytes = new Uint8Array(await part.arrayBuffer())
    const kind = photoType(bytes)
    if (!kind) return no(c, 'file')
    sizes.push({ bytes, kind })
  }
  const width = Number(form!.get('width'))
  const height = Number(form!.get('height'))
  if (!wholeIn(width, 1, 10_000) || !wholeIn(height, 1, 10_000)) return no(c, 'file')
  const bytes = sizes[0].bytes.length + sizes[1].bytes.length
  if (!(await hasRoom(c.env, bytes))) return no(c, 'full', 507)

  const [key, keySm] = await Promise.all(sizes.map(({ bytes: photo, kind }) => keepPhoto(c.env, photo, kind)))
  const row = await c.env.DB.prepare(
    `INSERT INTO files (key, key_sm, type, width, height, plain, light, bytes) VALUES (?, ?, 'photo', ?, ?, ?, ?, ?)
     RETURNING id, key AS photo_key, key_sm AS photo_key_sm, width AS photo_width, height AS photo_height, plain AS photo_plain, light AS photo_light`,
  )
    .bind(key, keySm, width, height, form!.get('plain') === '1' ? 1 : 0, form!.get('light') === '1' ? 1 : 0, bytes)
    .first<Row>()
    .catch((error) => dropFiles(c.env, [key, keySm], error))
  return c.json({ id: row!.id, ...photoOf(c.env, row!, 'photo')! } satisfies StoredPhoto, 201)
})

/** A film goes straight into the storage while it arrives, so its size does not matter to the server. */
admin.post('/films', async (c) => {
  const bytes = Number(c.req.header('Content-Length'))
  if (!wholeIn(bytes, 1, MOST_FILM)) return no(c, 'large', 413)
  if (!(await hasRoom(c.env, bytes))) return no(c, 'full', 507)
  const size = (name: string) => (wholeIn(Number(c.req.query(name)), 1, 10_000) ? Number(c.req.query(name)) : null)
  const key = await keepFilm(c.env, c.req.raw.body!)
  if (!(await isMp4(c.env, key))) {
    await c.env.FILES.delete(key)
    return no(c, 'file')
  }
  const row = await c.env.DB.prepare("INSERT INTO files (key, type, width, height, bytes) VALUES (?, 'film', ?, ?, ?) RETURNING id, key AS film_key").bind(key, size('width'), size('height'), bytes)
    .first<Row>()
    .catch((error) => dropFiles(c.env, [key], error))
  return c.json({ id: row!.id, src: filmOf(c.env, row!, 'film')! } satisfies StoredFilm, 201)
})
