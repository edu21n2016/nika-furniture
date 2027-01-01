// Orders from the Contact page. Visitors can only send one; nothing here reads them.
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { isPhone } from '../src/lib/phone'
import type { Env } from './index'
import { tellFull, tellShop } from './notify'
import { fromOurSite } from './origin'
import { isPerson, looksLikeSpam } from './spam'
import { dropOrderPhoto, hasRoomForOrder, keepOrderPhoto, photoType } from './storage'
import { scramble, visitorOf } from './visitor'

/** The browser makes photos smaller before sending; this is only the outer limit. */
const MOST_BYTES = 2.5 * 1024 * 1024
/** More orders than this in one day is an attack, not business. */
const MOST_A_DAY = 200
/** Orders without the robot check have their own, smaller limit, so robots cannot close the form for everybody else. */
const MOST_UNCHECKED_A_DAY = 60
/** Many phones can share one address, so this is more than one person needs. */
const MOST_A_DAY_EACH = 20
const DAYS_30 = 30 * 24 * 60 * 60 * 1000

export const orders = new Hono<{ Bindings: Env }>()

/** When the customer wrote the order, if their phone gives a believable time. */
function writtenAt(text: string) {
  const time = Date.parse(text)
  return time > Date.now() - DAYS_30 && time <= Date.now() ? new Date(time).toISOString() : null
}

orders.post(
  '/inquiries',
  async (c, next) => {
    if (fromOurSite(c.req.raw.headers) === false) return c.json({ error: 'not allowed' }, 403)
    const { success } = await c.env.ORDER_LIMIT.limit({ key: visitorOf(c.req.header('CF-Connecting-IP')) })
    if (!success) return c.json({ error: 'too many' }, 429)
    return next()
  },
  bodyLimit({ maxSize: MOST_BYTES, onError: (c) => c.json({ error: 'too large' }, 413) }),
  async (c) => {
    const { DB } = c.env
    const form = await c.req.raw.formData().catch(() => null)
    if (!form) return c.json({ error: 'not a form' }, 400)
    // A field people cannot see. Only a robot fills it in, and it is told that all went well.
    if (form.get('leave_empty')) return c.json({ ok: true }, 201)

    const text = (field: string) => {
      const value = form.get(field)
      return typeof value === 'string' ? value.trim() : ''
    }
    const name = text('name')
    const phone = text('phone')
    const item = text('item')
    const size = text('size')
    const message = text('message')
    const wrong =
      (!name || name.length > 80) ? 'name'
      : !isPhone(phone) ? 'phone'
      : item.length > 120 ? 'item'
      : size.length > 120 ? 'size'
      : message.length > 2000 ? 'message'
      : null
    if (wrong) return c.json({ error: wrong }, 400)

    // The same order can come twice when the visitor's line broke before our answer arrived.
    const clientId = /^[0-9a-f]{32}$/.test(text('client_id')) ? text('client_id') : null
    const day = new Date().toISOString().slice(0, 10)
    const visitor = await scramble(visitorOf(c.req.header('CF-Connecting-IP')), day)

    const found = await DB.batch<{ value: string | number }>([
      DB.prepare('SELECT slug AS value FROM rooms WHERE slug = ?').bind(text('room')),
      DB.prepare("SELECT slug AS value FROM products WHERE slug = ? AND status = 'published'").bind(text('productSlug')),
      DB.prepare('SELECT id AS value FROM inquiries WHERE client_id = ?').bind(clientId),
      DB.prepare('SELECT count(*) AS value FROM inquiries WHERE created_at >= ? AND checked = 1').bind(day),
      DB.prepare('SELECT count(*) AS value FROM inquiries WHERE created_at >= ? AND checked = 0').bind(day),
      DB.prepare("SELECT count(*) AS value FROM inquiries WHERE created_at >= ? AND message = ? AND length(message) > 15").bind(day, message),
      DB.prepare('SELECT count AS value FROM order_counts WHERE day = ? AND visitor = ?').bind(day, visitor),
    ])
    const [room, product, known, today, unchecked, repeats, mine] = found.map(({ results }) => results[0]?.value ?? null)
    if (known) return c.json({ ok: true }, 201)
    if (Number(mine) >= MOST_A_DAY_EACH) return c.json({ error: 'too many' }, 429)
    const person = await isPerson(c.env, text('check'), c.req.header('CF-Connecting-IP'))
    const checked = person !== false
    if (checked ? Number(today) >= MOST_A_DAY : Number(unchecked) >= MOST_UNCHECKED_A_DAY) return c.json({ error: 'too many' }, 429)
    const spam = looksLikeSpam({ name, message: `${item}\n${message}` }, person, Number(repeats), c.env.SITE_URL)

    const file = form.get('photo')
    const photo = file && typeof file !== 'string' && file.size ? new Uint8Array(await file.arrayBuffer()) : null
    const kind = photo && photoType(photo)
    if (photo && !kind) return c.json({ error: 'photo' }, 400)
    // What the customer chose may be hidden or deleted by now, when the order waited on their phone. The shop still gets it, with the name from the address.
    const gone = [!product && text('productSlug'), !room && text('room')].filter((slug): slug is string => Boolean(slug) && /^[a-z0-9-]{1,80}$/.test(slug || ''))
    if (!message && !item && !room && !product && !photo && !gone.length) return c.json({ error: 'message' }, 400)

    // The order matters more than its photo: when the photo cannot be stored, the shop still gets the rest.
    let photoKey: string | null = null
    const notes = gone.length ? [`ደንበኛው የጠየቀው፦ ${gone.join(', ')} (አሁን በድረ-ገጹ ላይ የለም)። Asked for: ${gone.join(', ')} (not on the website now).`] : []
    if (photo && kind) {
      try {
        if (await hasRoomForOrder(c.env, photo.length)) photoKey = await keepOrderPhoto(c.env, photo, kind)
      } catch (error) {
        console.error('order photo was not stored', error)
      }
      if (!photoKey) notes.push('ደንበኛው ፎቶ ልኮ ነበር፤ ግን አልተቀመጠም። The customer sent a photo, but it could not be saved.')
    }

    let isNew: boolean
    try {
      const saved = await DB.prepare(
        `INSERT INTO inquiries (name, phone, room, product, item, size, message, photo_key, photo_bytes, lang, note, client_id, written_at, checked, spam, told_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (client_id) DO NOTHING RETURNING id`,
      )
        .bind(name, phone, room, product, item, size || null, message, photoKey, photoKey ? photo!.length : 0, text('lang') === 'am' ? 'am' : 'en', notes.join('\n'), clientId, writtenAt(text('written_at')), Number(checked), Number(spam), spam ? 'spam, not told' : null)
        .first()
      isNew = saved !== null
    } catch (error) {
      if (photoKey) await dropOrderPhoto(c.env, photoKey)
      throw error
    }
    if (!isNew) {
      if (photoKey) await dropOrderPhoto(c.env, photoKey)
      return c.json({ ok: true }, 201)
    }

    c.executionCtx.waitUntil(
      Promise.all([
        DB.batch([
          DB.prepare('INSERT INTO order_counts (day, visitor) VALUES (?, ?) ON CONFLICT DO UPDATE SET count = count + 1').bind(day, visitor),
          DB.prepare('DELETE FROM order_counts WHERE day < ?').bind(day),
        ]),
        tellShop(c.env),
        checked && Number(today) + 1 === MOST_A_DAY && tellFull(c.env, MOST_A_DAY),
      ]),
    )
    return c.json({ ok: true }, 201)
  },
)
