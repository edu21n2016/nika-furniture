// The orders that visitors send from the Contact page. Only read here, behind the login (admin.ts).
import { Hono } from 'hono'
import type { Order, OrderPage, OrderStatus } from '../src/admin/types'
import { no, sent, type Setup } from './adminInput'
import { textOf, type Row } from './shapes'
import { dropOrderPhoto } from './storage'

export const adminOrders = new Hono<Setup>()

const PAGE = 20
const isOrderStatus = (value: unknown): value is OrderStatus => value === 'new' || value === 'contacted' || value === 'closed'

/** The newest first, one page at a time. `before` is the last order of the page before. */
adminOrders.get('/', async (c) => {
  const status = c.req.query('status')
  const before = Number(c.req.query('before')) || Number.MAX_SAFE_INTEGER
  const only = isOrderStatus(status) ? status : null
  const [orders, counts] = await c.env.DB.batch<Row>([
    c.env.DB.prepare(
      `SELECT i.*, r.name_en AS room_en, r.name_am AS room_am, p.name_en AS piece_en, p.name_am AS piece_am, p.status AS piece_status
       FROM inquiries i LEFT JOIN rooms r ON r.slug = i.room LEFT JOIN products p ON p.slug = i.product
       WHERE i.id < ? ${only ? 'AND i.status = ?' : ''} ORDER BY i.id DESC LIMIT ${PAGE + 1}`,
    ).bind(before, ...(only ? [only] : [])),
    c.env.DB.prepare('SELECT status, count(*) AS count FROM inquiries GROUP BY status'),
  ])
  const count = (wanted: OrderStatus) => Number(counts.results.find((row) => row.status === wanted)?.count ?? 0)
  return c.json({
    orders: orders.results.slice(0, PAGE).map(
      (row): Order => ({
        id: row.id,
        name: row.name,
        phone: row.phone,
        // A room or piece that was deleted keeps its short name.
        room: row.room && (row.room_en !== null ? textOf(row, 'room') : { en: row.room, am: '' }),
        piece: row.product && { slug: row.piece_status === 'published' ? row.product : null, name: row.piece_en !== null ? textOf(row, 'piece') : { en: row.product, am: '' } },
        size: row.size ?? '',
        message: row.message,
        hasPhoto: Boolean(row.photo_key),
        lang: row.lang,
        status: row.status,
        note: row.note,
        writtenAt: row.written_at ?? row.created_at,
      }),
    ),
    more: orders.results.length > PAGE,
    counts: { new: count('new'), contacted: count('contacted'), closed: count('closed') },
  } satisfies OrderPage)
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

adminOrders.put('/:id{[0-9]+}', async (c) => {
  const { status, note } = await sent(c)
  if (status !== undefined && !isOrderStatus(status)) return no(c, 'text')
  if (note !== undefined && (typeof note !== 'string' || note.length > 1000)) return no(c, 'text')
  const { meta } = await c.env.DB.prepare('UPDATE inquiries SET status = coalesce(?, status), note = coalesce(?, note) WHERE id = ?')
    .bind(status ?? null, note?.trim() ?? null, Number(c.req.param('id')))
    .run()
  return meta.changes ? c.json({ ok: true }) : no(c, 'gone', 404)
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
