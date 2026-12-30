// What every visitor may read: published things only, in the shapes of src/data/types.ts.
import { Hono, type Context } from 'hono'
import type { Me } from '../src/admin/types'
import type { HeroSlide, Product, Room, SiteSettings, Video } from '../src/data/types'
import type { Env } from './index'
import { filmOf, photoOf, textOf, type Row } from './shapes'

type Ctx = Context<{ Bindings: Env }>

export const site = new Hono<{ Bindings: Env }>()

/** Our server keeps an answer for a minute, so many visitors cost few database reads. The browser keeps it only a moment, so a change shows after about a minute. */
const KEEP = 'public, max-age=5, s-maxage=60'

const keptAs = (url: string, name: string) => new Request(new URL(`/api/${name}`, url))

/** `name` must hold only checked values: it decides which visitors get the same answer. */
async function kept(c: Ctx, name: string, load: () => Promise<unknown>) {
  const key = keptAs(c.req.url, name)
  const saved = await caches.default.match(key)
  if (saved) return saved
  const data = await load()
  if (data === null) return c.json({ error: 'not found' }, 404)
  const answer = Response.json(data, { headers: { 'Cache-Control': KEEP } })
  c.executionCtx.waitUntil(caches.default.put(key, answer.clone()))
  return answer
}

/** After a change in the admin: the next visitor here gets a fresh answer. Other places in the world follow within a minute. */
export async function forget(c: Context<{ Bindings: Env; Variables: { me: Me } }>, slug?: string) {
  const { results } = await c.env.DB.prepare('SELECT slug FROM rooms').all<{ slug: string }>()
  const names = ['products', 'videos', ...['workshop', 'showroom', 'delivery'].map((kind) => `videos?kind=${kind}`), 'rooms', 'hero', 'settings', ...results.map((room) => `products?room=${room.slug}`), ...(slug ? [`products/${slug}`] : [])]
  await Promise.all(names.map((name) => caches.default.delete(keptAs(c.req.url, name))))
}

/** The columns of a linked file, each starting with `as`. */
export const file = (as: string) => ['key', 'key_sm', 'width', 'height', 'plain', 'light'].map((column) => `${as}.${column} AS ${as}_${column}`).join(', ')

/** True for a room `r` with furniture that visitors can see. Without any, the room is not on the site, so nobody opens an empty page. */
export const HAS_PIECES = "EXISTS (SELECT 1 FROM products p JOIN product_photos pp ON pp.product_id = p.id WHERE p.room_id = r.id AND p.status = 'published')"

const isSlug = (text: string) => /^[a-z0-9-]{1,80}$/.test(text)

site.get('/hero', (c) =>
  kept(c, 'hero', async () => {
    const { results } = await c.env.DB.prepare(`SELECT s.*, ${file('photo')} FROM hero_slides s JOIN files photo ON photo.id = s.photo_id ORDER BY s.sort`).all<Row>()
    return results.map((row): HeroSlide => ({ id: row.id, photo: photoOf(c.env, row, 'photo')!, title: textOf(row, 'title'), lead: textOf(row, 'lead') }))
  }),
)

site.get('/rooms', (c) =>
  kept(c, 'rooms', async () => {
    const { results } = await c.env.DB.prepare(
      `SELECT r.*, ${file('cover')}, ${file('top')}, ${file('tv')} FROM rooms r JOIN files cover ON cover.id = r.cover_id LEFT JOIN files top ON top.id = r.top_id LEFT JOIN files tv ON tv.id = r.tv_id WHERE ${HAS_PIECES} ORDER BY r.sort, r.id`,
    ).all<Row>()
    return results.map((row): Room => {
      const top = photoOf(c.env, row, 'top')
      const tv = photoOf(c.env, row, 'tv')
      return {
        slug: row.slug,
        name: textOf(row, 'name'),
        tagline: textOf(row, 'tagline'),
        cover: photoOf(c.env, row, 'cover')!,
        ...(top && { top: { photo: top, ...(row.top_focus && { focus: row.top_focus }) } }),
        ...(tv && { tv }),
      }
    })
  }),
)

/** Published pieces with their photos; `where` narrows the list. */
async function pieces(env: Env, where = '', ...values: string[]): Promise<Product[]> {
  const only = `WHERE p.status = 'published' ${where}`
  const [products, photos] = await env.DB.batch<Row>([
    env.DB.prepare(`SELECT p.*, r.slug AS room, ${file('film')} FROM products p JOIN rooms r ON r.id = p.room_id LEFT JOIN files film ON film.id = p.film_id ${only} ORDER BY p.sort, p.id DESC`).bind(...values),
    // The rooms are read only when they decide which pieces are wanted: every row read counts for the free limit.
    env.DB.prepare(
      `SELECT pp.product_id, ${file('photo')} FROM products p ${where.includes('r.') ? 'JOIN rooms r ON r.id = p.room_id' : ''}
       JOIN product_photos pp ON pp.product_id = p.id JOIN files photo ON photo.id = pp.file_id ${only} ORDER BY pp.sort`,
    ).bind(...values),
  ])
  const byProduct = Map.groupBy(photos.results, (row) => row.product_id)
  // A piece without a photo would leave an empty frame on every page.
  return products.results.filter((row) => byProduct.has(row.id)).map((row) => {
    const film = filmOf(env, row, 'film')
    return {
      slug: row.slug,
      name: textOf(row, 'name'),
      room: row.room,
      summary: textOf(row, 'summary'),
      description: textOf(row, 'description'),
      material: textOf(row, 'material'),
      dimensions: textOf(row, 'dimensions'),
      finish: textOf(row, 'finish'),
      photos: byProduct.get(row.id)!.map((photo) => photoOf(env, photo, 'photo')!),
      ...((row.delivery_en || row.delivery_am) && { delivery: textOf(row, 'delivery') }),
      ...((row.guarantee_en || row.guarantee_am) && { guarantee: textOf(row, 'guarantee') }),
      ...(row.other_names && { otherNames: row.other_names }),
      ...(film && { video: { src: film } }),
      ...(row.tag && { tag: row.tag }),
      ...(row.price_birr && { priceBirr: row.price_birr, ...(row.price_from && { priceFrom: true }) }),
      ...(row.featured && { featured: true }),
      ...(row.home_place !== null && { homePlace: row.home_place }),
      ...(row.offer_percent && { offer: { percent: row.offer_percent } }),
      ...(row.made_to_order && { madeToOrder: true }),
    }
  })
}

site.get('/products', (c) => {
  const room = c.req.query('room')
  if (!room) return kept(c, 'products', () => pieces(c.env))
  if (!isSlug(room)) return c.json([])
  return kept(c, `products?room=${room}`, () => pieces(c.env, 'AND r.slug = ?', room))
})

/** Also used for the link preview of the piece (preview.ts). */
export async function onePiece(c: Ctx, slug: string) {
  if (!isSlug(slug)) return c.json({ error: 'not found' }, 404)
  return kept(c, `products/${slug}`, async () => (await pieces(c.env, 'AND p.slug = ?', slug))[0] ?? null)
}

site.get('/products/:slug', (c) => onePiece(c, c.req.param('slug')))

site.get('/videos', (c) => {
  const kind = c.req.query('kind')
  if (kind && !['workshop', 'showroom', 'delivery'].includes(kind)) return c.json([])
  return kept(c, kind ? `videos?kind=${kind}` : 'videos', async () => {
    // A film of a piece that is still a draft is shown without the link to it.
    const { results } = await c.env.DB.prepare(
      `SELECT v.*, p.slug AS product, ${file('film')}, ${file('poster')} FROM videos v
       LEFT JOIN products p ON p.id = v.product_id AND p.status = 'published'
       LEFT JOIN files film ON film.id = v.film_id LEFT JOIN files poster ON poster.id = v.poster_id
       WHERE v.status = 'published' ${kind ? 'AND v.kind = ?' : ''} ORDER BY v.sort, v.created_at DESC`,
    )
      .bind(...(kind ? [kind] : []))
      .all<Row>()
    return results.map((row): Video => {
      const src = filmOf(c.env, row, 'film')
      const poster = photoOf(c.env, row, 'poster')
      return {
        id: row.id,
        title: textOf(row, 'title'),
        caption: textOf(row, 'caption'),
        kind: row.kind,
        ...(src && { src }),
        ...(row.tiktok_url && { tiktokUrl: row.tiktok_url }),
        ...(poster && { poster }),
        // A film that is only on TikTok hangs in the shape of its cover.
        ...(row.film_width && row.film_height ? { width: row.film_width, height: row.film_height } : !src && poster?.width && { width: poster.width, height: poster.height }),
        ...(row.duration && { duration: row.duration }),
        ...(row.product && { productSlug: row.product }),
      }
    })
  })
})

site.get('/settings', (c) =>
  kept(c, 'settings', async (): Promise<SiteSettings | null> => {
    const row = await c.env.DB.prepare('SELECT * FROM settings WHERE id = 1').first<Row>()
    if (!row) return null
    return {
      phone: { display: row.phone, tel: row.phone_tel },
      whatsapp: row.whatsapp,
      telegram: row.telegram,
      email: row.email,
      socials: { tiktok: row.tiktok, instagram: row.instagram, facebook: row.facebook },
      address: { area: textOf(row, 'area'), landmark: textOf(row, 'landmark'), city: textOf(row, 'address') },
      hours: textOf(row, 'hours'),
      openTimes: { days: row.open_days.split(',').filter(Boolean).map(Number), from: row.open_from, to: row.open_to, fromLabel: textOf(row, 'open_label') },
      mapQuery: row.map_query,
    }
  }),
)
