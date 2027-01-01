// The orders that visitors send from the Contact page. Only read here, behind the login (admin.ts).
import { Hono } from 'hono'
import type { Order, OrderGroup, OrderNews, OrderPage, OrderStatus } from '../src/admin/types'
import { no, sent, type Setup } from './adminInput'
import { textOf, type Row } from './shapes'
import { dropOrderPhoto } from './storage'

export const adminOrders = new Hono<Setup>()

const PAGE = 20
const isOrderStatus = (value: unknown): value is OrderStatus => value === 'new' || value === 'contacted' || value === 'closed'

const SELECT = `SELECT i.*, r.name_en AS room_en, r.name_am AS room_am, p.name_en AS piece_en, p.name_am AS piece_am, p.status AS piece_status
  FROM inquiries i LEFT JOIN rooms r ON r.slug = i.room LEFT JOIN products p ON p.slug = i.product`

const orderOf = (row: Row): Order => ({
  id: row.id,
  name: row.name,
  phone: row.phone,
  // A room or piece that was deleted keeps its short name.
  room: row.room && (row.room_en !== null ? textOf(row, 'room') : { en: row.room, am: '' }),
  piece: row.product && { slug: row.piece_status === 'published' ? row.product : null, name: row.piece_en !== null ? textOf(row, 'piece') : { en: row.product, am: '' } },
  item: row.item,
  size: row.size ?? '',
  message: row.message,
  hasPhoto: Boolean(row.photo_key),
  lang: row.lang,
  status: row.status,
  spam: Boolean(row.spam),
  note: row.note,
  writtenAt: row.written_at ?? row.created_at,
})

/** The newest first, one page at a time. `before` is the last order of the page before. Spam has its own group, but a search through all orders finds it too. */
adminOrders.get('/', async (c) => {
  const status = c.req.query('status')
  const before = Number(c.req.query('before')) || Number.MAX_SAFE_INTEGER
  const only = isOrderStatus(status) ? status : null
  // Part of a name or message, or some numbers of the phone, however they were typed.
  const words = (c.req.query('q') ?? '').trim().toLowerCase().slice(0, 60)
  const digits = words.replace(/\D/g, '').replace(/^(251|0)/, '')
  const isNumber = digits.length >= 3 && /^[+\d\s()-]+$/.test(words)
  const PLAIN_PHONE = "replace(replace(replace(replace(replace(i.phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', '')"
  const find = !words ? '' : isNumber ? `AND instr(${PLAIN_PHONE}, ?) > 0` : 'AND (instr(lower(i.name), ?) > 0 OR instr(lower(i.message), ?) > 0 OR instr(lower(i.item), ?) > 0)'
  const group = status === 'spam' ? 'AND i.spam = 1' : only ? 'AND i.spam = 0 AND i.status = ?' : words ? '' : 'AND i.spam = 0'
  const values = [...(only ? [only] : []), ...(!words ? [] : isNumber ? [digits] : [words, words, words])]
  const [orders, counts] = await c.env.DB.batch<Row>([
    c.env.DB.prepare(
      `${SELECT} WHERE i.id < ? ${group} ${find} ORDER BY i.id DESC LIMIT ${PAGE + 1}`,
    ).bind(before, ...values),
    c.env.DB.prepare("SELECT iif(spam, 'spam', status) AS status, count(*) AS count FROM inquiries GROUP BY 1"),
  ])
  const count = (wanted: OrderGroup) => Number(counts.results.find((row) => row.status === wanted)?.count ?? 0)
  return c.json({
    orders: orders.results.slice(0, PAGE).map(orderOf),
    more: orders.results.length > PAGE,
    counts: { new: count('new'), contacted: count('contacted'), closed: count('closed'), spam: count('spam') },
  } satisfies OrderPage)
})

/** Asked every minute by an open admin, so it reads as little as possible. */
adminOrders.get('/news', async (c) => {
  const row = await c.env.DB.prepare("SELECT (SELECT count(*) FROM inquiries WHERE status = 'new' AND spam = 0) AS count, (SELECT max(id) FROM inquiries WHERE spam = 0) AS latest").first<Row>()
  return c.json({ count: row!.count, latest: row!.latest ?? 0 } satisfies OrderNews)
})

adminOrders.get('/:id{[0-9]+}', async (c) => {
  const row = await c.env.DB.prepare(`${SELECT} WHERE i.id = ?`).bind(Number(c.req.param('id'))).first<Row>()
  return row ? c.json(orderOf(row)) : no(c, 'gone', 404)
})

/** The private photo of an order. There is no other way to it. */
adminOrders.get('/:id{[0-9]+}/photo', async (c) => {
  const key = await c.env.DB.prepare('SELECT photo_key FROM inquiries WHERE id = ?').bind(Number(c.req.param('id'))).first<string>('photo_key')
  const photo = key && (await c.env.ORDER_PHOTOS.get(key))
  if (!photo) return no(c, 'gone', 404)
  const type = photo.httpMetadata?.contentType ?? ''
  // Only ever shown as a picture, whatever is in the file.
  return c.body(photo.body, 200, { 'Content-Type': ['image/webp', 'image/jpeg', 'image/png'].includes(type) ? type : 'application/octet-stream' })
})

/** With a new note comes `seenNote`, the one that was on the screen, so two people do not wipe each other's words. The same note sent again after a lost answer is fine. */
adminOrders.put('/:id{[0-9]+}', async (c) => {
  const id = Number(c.req.param('id'))
  const { status, note, seenNote, spam } = await sent(c)
  if (status !== undefined && !isOrderStatus(status)) return no(c, 'text')
  if (spam !== undefined && typeof spam !== 'boolean') return no(c, 'text')
  if (note !== undefined && (typeof note !== 'string' || note.length > 1000 || typeof seenNote !== 'string')) return no(c, 'text')
  const { meta } = await c.env.DB.prepare('UPDATE inquiries SET status = coalesce(?1, status), note = coalesce(?2, note), spam = coalesce(?5, spam) WHERE id = ?3 AND (?2 IS NULL OR note = ?4 OR note = ?2)')
    .bind(status ?? null, note?.trim() ?? null, id, (seenNote as string | undefined) ?? null, spam === undefined ? null : Number(spam))
    .run()
  if (meta.changes) return c.json({ ok: true })
  const there = await c.env.DB.prepare('SELECT id FROM inquiries WHERE id = ?').bind(id).first()
  return there ? no(c, 'changed', 409) : no(c, 'gone', 404)
})

/** For ever, with its photo. */
adminOrders.delete('/:id{[0-9]+}', async (c) => {
  const id = Number(c.req.param('id'))
  const row = await c.env.DB.prepare('SELECT photo_key FROM inquiries WHERE id = ?').bind(id).first<{ photo_key: string | null }>()
  if (!row) return no(c, 'gone', 404)
  // The photo first: when that fails, the order is still there and can be deleted again.
  if (row.photo_key) await dropOrderPhoto(c.env, row.photo_key)
  await c.env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run()
  return c.json({ ok: true })
})
