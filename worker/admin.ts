// What the shop does in the admin. Every route here is behind onlyAdmin (auth.ts).
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import type { Me, Overview, Piece, PieceLine, Refusal, StoredFilm, StoredPhoto } from '../src/admin/types'
import type { Localized } from '../src/data/types'
import { onlyAdmin } from './auth'
import type { Env } from './index'
import { filmOf, photoOf, textOf, type Row } from './shapes'
import { file, forget } from './site'
import { hasRoom, isMp4, keepFilm, keepPhoto, MOST_STORED, photoType, storedBytes } from './storage'

type Setup = { Bindings: Env; Variables: { me: Me } }

const MOST_PHOTO = 3 * 1024 * 1024
const MOST_FILM = 50 * 1024 * 1024
const MOST_PHOTOS = 24

export const admin = new Hono<Setup>()
admin.use(onlyAdmin)

const no = (c: Context<Setup>, error: Refusal, status: 400 | 404 | 409 | 413 | 507 = 400) => c.json({ error }, status)

admin.get('/me', (c) => c.json(c.get('me')))

admin.get('/overview', async (c) => {
  const counts = await c.env.DB.prepare(
    `SELECT (SELECT count(*) FROM inquiries WHERE status = 'new') AS newOrders,
            (SELECT count(*) FROM products WHERE status = 'published') AS published,
            (SELECT count(*) FROM products WHERE status = 'draft') AS drafts`,
  ).first<Pick<Overview, 'newOrders' | 'published' | 'drafts'>>()
  return c.json({ ...counts!, storedBytes: await storedBytes(c.env), mostStored: MOST_STORED } satisfies Overview)
})

// ── Furniture ──

const TEXTS = ['name', 'summary', 'description', 'material', 'dimensions', 'finish'] as const

admin.get('/products', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT p.*, r.slug AS room, ${file('cover')} FROM products p JOIN rooms r ON r.id = p.room_id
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
      offerPercent: row.offer_percent,
      featured: Boolean(row.featured),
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
  const [name, summary, description, material, dimensions, finish] = TEXTS.map((text) => textOf(row, text))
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
    otherNames: row.other_names,
    priceBirr: row.price_birr,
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

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const wholeIn = (value: unknown, from: number, to: number): value is number => Number.isInteger(value) && (value as number) >= from && (value as number) <= to

/** The columns of a piece from what the admin sent, or the reason why it is not right. Nothing from the browser is trusted. */
async function checkPiece(env: Env, input: unknown): Promise<{ columns: Record<string, string | number | null>; photoIds: number[] } | Refusal> {
  if (!isObject(input)) return 'text'
  const columns: Record<string, string | number | null> = {}
  for (const field of TEXTS) {
    const text = input[field] as Partial<Localized> | undefined
    for (const lang of ['en', 'am'] as const) {
      const value = text?.[lang] ?? ''
      if (typeof value !== 'string' || value.length > (field === 'description' ? 3000 : field === 'name' ? 120 : 300)) return 'text'
      columns[`${field}_${lang}`] = value.trim()
    }
  }
  if (!columns.name_en && !columns.name_am) return 'name'

  const { otherNames = '', priceBirr = null, offerPercent = null, tag = null, filmId = null, photoIds = [], status } = input
  if (typeof otherNames !== 'string' || otherNames.length > 300) return 'text'
  if (priceBirr !== null && !wholeIn(priceBirr, 1, 100_000_000)) return 'price'
  if (offerPercent !== null && !wholeIn(offerPercent, 1, 90)) return 'offer'
  if (tag !== null && tag !== 'new' && tag !== 'limited') return 'text'
  if (status !== 'draft' && status !== 'published') return 'text'
  if (Array.isArray(photoIds) && photoIds.length > MOST_PHOTOS) return 'many'
  if (!Array.isArray(photoIds) || new Set(photoIds).size !== photoIds.length || !photoIds.every((id) => wholeIn(id, 1, 1e12))) return 'photos'
  if (status === 'published' && !photoIds.length) return 'photos'
  if (filmId !== null && !wholeIn(filmId, 1, 1e12)) return 'film'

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
    offer_percent: offerPercent,
    tag,
    featured: Number(Boolean(input.featured)),
    made_to_order: Number(Boolean(input.madeToOrder)),
    film_id: filmId,
    status,
  })
  return { columns, photoIds: photoIds as number[] }
}

/** The address of a new piece: its English name, or a short code when there is only an Amharic one. It never changes, so shared links keep working. */
// The database compares patterns of at most 50 bytes, so the name is cut well before that.
async function newSlug(env: Env, name: string) {
  const plain = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 45).replace(/-+$/, '')
  if (!plain) return `piece-${crypto.randomUUID().slice(0, 8)}`
  const { results } = await env.DB.prepare('SELECT slug FROM products WHERE slug = ? OR slug LIKE ?').bind(plain, `${plain}-%`).all<{ slug: string }>()
  const taken = new Set(results.map(({ slug }) => slug))
  if (!taken.has(plain)) return plain
  let number = 2
  while (taken.has(`${plain}-${number}`)) number += 1
  return `${plain}-${number}`
}

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"

type Checked = Exclude<Awaited<ReturnType<typeof checkPiece>>, string>

/** Writes a changed piece. With `seen`, only when nobody changed it since then; the answer tells whether it was written. */
async function updatePiece({ DB }: Env, id: number, { columns, photoIds }: Checked, seen?: string) {
  const names = Object.keys(columns)
  const still = `EXISTS (SELECT 1 FROM products WHERE id = ?1 AND updated_at = coalesce(?2, updated_at))`
  // All three look at the same moment, so the piece itself is written last.
  const answers = await DB.batch([
    DB.prepare(`DELETE FROM product_photos WHERE product_id = ?1 AND ${still}`).bind(id, seen ?? null),
    DB.prepare(`INSERT INTO product_photos (product_id, file_id, sort) SELECT ?1, value, key FROM json_each(?3) WHERE ${still}`).bind(id, seen ?? null, JSON.stringify(photoIds)),
    DB.prepare(`UPDATE products SET ${names.map((name, index) => `${name} = ?${index + 3}`).join(', ')}, updated_at = ${NOW} WHERE id = ?1 AND updated_at = coalesce(?2, updated_at)`).bind(id, seen ?? null, ...Object.values(columns)),
  ])
  return answers[2].meta.changes > 0
}

async function addPiece(env: Env, { columns, photoIds }: Checked, clientId: string | null) {
  const { DB } = env
  const slug = await newSlug(env, String(columns.name_en))
  const names = Object.keys(columns)
  // A new piece comes first in the list.
  await DB.batch([
    DB.prepare(`INSERT INTO products (slug, client_id, ${names.join(', ')}, sort) SELECT ?, ?, ${names.map(() => '?').join(', ')}, coalesce(min(sort), 0) - 1 FROM products`).bind(slug, clientId, ...Object.values(columns)),
    DB.prepare('INSERT INTO product_photos (product_id, file_id, sort) SELECT (SELECT id FROM products WHERE slug = ?), value, key FROM json_each(?)').bind(slug, JSON.stringify(photoIds)),
  ])
  return DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first<number>('id')
}

admin.post('/products', async (c) => {
  const input = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const checked = await checkPiece(c.env, input)
  if (typeof checked === 'string') return no(c, checked)
  const clientId = typeof input.clientId === 'string' && /^[0-9a-f-]{36}$/.test(input.clientId) ? (input.clientId as string) : null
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
  const input = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const checked = await checkPiece(c.env, input)
  if (typeof checked === 'string') return no(c, checked)
  // Without this, the last of two people to save would wipe the work of the other.
  if (typeof input.updatedAt !== 'string' || !(await updatePiece(c.env, id, checked, input.updatedAt))) return no(c, 'changed', 409)
  await forget(c, slug)
  return c.json(await readPiece(c.env, id))
})

admin.put('/products/:id{[0-9]+}/status', async (c) => {
  const id = Number(c.req.param('id'))
  const { status } = await c.req.json<{ status?: string }>().catch(() => ({ status: undefined }))
  if (status !== 'draft' && status !== 'published') return no(c, 'text')
  const piece = await c.env.DB.prepare('SELECT slug, EXISTS (SELECT 1 FROM product_photos WHERE product_id = products.id) AS photos FROM products WHERE id = ?').bind(id).first<Row>()
  if (!piece) return no(c, 'gone', 404)
  if (status === 'published' && !piece.photos) return no(c, 'photos')
  await c.env.DB.prepare(`UPDATE products SET status = ?, updated_at = ${NOW} WHERE id = ?`).bind(status, id).run()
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
  const { ids } = await c.req.json<{ ids?: unknown }>().catch(() => ({ ids: undefined }))
  if (!Array.isArray(ids) || !ids.every((id) => wholeIn(id, 1, 1e12))) return no(c, 'text')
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
    `INSERT INTO files (key, key_sm, type, width, height, bytes) VALUES (?, ?, 'photo', ?, ?, ?)
     RETURNING id, key AS photo_key, key_sm AS photo_key_sm, width AS photo_width, height AS photo_height`,
  )
    .bind(key, keySm, width, height, bytes)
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
