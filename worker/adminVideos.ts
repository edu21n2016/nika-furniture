// The videos page, filled by the shop. Behind the same login as the rest (admin.ts).
import { Hono } from 'hono'
import type { Refusal, StoredFilm, StoredPhoto, StoredVideo } from '../src/admin/types'
import { clientIdOf, isId, isStatus, no, NOW, sent, textColumns, type Setup } from './adminInput'
import type { Env } from './index'
import { filmOf, photoOf, textOf, type Row } from './shapes'
import { file, forget } from './site'

export const videos = new Hono<Setup>()

const videoOf = (env: Env, row: Row): StoredVideo => ({
  id: row.id,
  title: textOf(row, 'title'),
  caption: textOf(row, 'caption'),
  kind: row.kind,
  film: row.film_id ? ({ id: row.film_id, src: filmOf(env, row, 'film')! } satisfies StoredFilm) : null,
  tiktokUrl: row.tiktok_url ?? '',
  poster: row.poster_id ? ({ id: row.poster_id, ...photoOf(env, row, 'poster')! } satisfies StoredPhoto) : null,
  duration: row.duration ?? '',
  productId: row.product_id,
  status: row.status,
  updatedAt: row.updated_at,
})
const SELECT = `SELECT v.*, ${file('film')}, ${file('poster')} FROM videos v LEFT JOIN files film ON film.id = v.film_id LEFT JOIN files poster ON poster.id = v.poster_id`
const readVideo = async (env: Env, id: string) => {
  const row = await env.DB.prepare(`${SELECT} WHERE v.id = ?`).bind(id).first<Row>()
  return row && videoOf(env, row)
}

videos.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(`${SELECT} ORDER BY v.sort, v.created_at DESC`).all<Row>()
  return c.json(results.map((row) => videoOf(c.env, row)))
})

videos.get('/:id', async (c) => {
  const video = await readVideo(c.env, c.req.param('id'))
  return video ? c.json(video) : no(c, 'gone', 404)
})

/** The link of one film on TikTok without the tracking part, '' for none, or null when it is something else. */
function tiktokLink(value: unknown): string | null {
  if (value === undefined || value === '') return ''
  if (typeof value !== 'string' || value.length > 500 || !URL.canParse(value)) return null
  const { protocol, hostname, pathname, username, port } = new URL(value)
  const ours = protocol === 'https:' && !username && !port && (hostname === 'tiktok.com' || hostname.endsWith('.tiktok.com')) && pathname.length > 1
  return ours ? `https://${hostname}${pathname}` : null
}

async function checkVideo(env: Env, input: Record<string, unknown>): Promise<Record<string, string | number | null> | Refusal> {
  const texts = textColumns(input, { title: 120, caption: 300 })
  if (!texts) return 'text'
  if (!texts.title_en && !texts.title_am) return 'name'
  const { kind, filmId = null, posterId = null, productId = null, duration = '', status } = input
  if (kind !== 'workshop' && kind !== 'showroom' && kind !== 'delivery') return 'text'
  if (!isStatus(status) || typeof duration !== 'string' || !/^(\d{1,3}:\d\d)?$/.test(duration)) return 'text'
  const link = tiktokLink(input.tiktokUrl)
  if (link === null) return 'link'
  if (status === 'published' && filmId === null && !link) return 'source'
  if ([filmId, posterId].some((id) => id !== null && !isId(id))) return 'missing'
  if (productId !== null && !isId(productId)) return 'text'

  const found = (await env.DB.prepare(
    `SELECT EXISTS (SELECT 1 FROM files WHERE id = ?1 AND type = 'film') AS film, EXISTS (SELECT 1 FROM files WHERE id = ?2 AND type = 'photo') AS poster, (SELECT id FROM products WHERE id = ?3) AS product`,
  )
    .bind(filmId, posterId, productId)
    .first<Row>())!
  if ((filmId !== null && !found.film) || (posterId !== null && !found.poster)) return 'missing'
  // A piece deleted in the meantime only takes its link away.
  return { ...texts, kind, film_id: filmId as number | null, poster_id: posterId as number | null, tiktok_url: link || null, duration: (filmId !== null && duration) || null, product_id: found.product, status }
}

/** A video that visitors see for the first time comes first, so it hangs large at the top of the page. Written together with its change. */
const settling = ({ DB }: Env) => DB.prepare(`UPDATE videos SET sort = (SELECT min(sort) - 1 FROM videos), shown_at = ${NOW} WHERE status = 'published' AND shown_at IS NULL`)

/** With `seen`, only when nobody changed it since then. Tells whether it was written. */
async function updateVideo(env: Env, id: string, columns: Record<string, string | number | null>, seen?: string) {
  const [{ meta }] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE videos SET ${Object.keys(columns).map((name, index) => `${name} = ?${index + 3}`).join(', ')}, updated_at = ${NOW} WHERE id = ?1 AND updated_at = coalesce(?2, updated_at)`,
    ).bind(id, seen ?? null, ...Object.values(columns)),
    settling(env),
  ])
  return meta.changes > 0
}

videos.post('/', async (c) => {
  const input = await sent(c)
  const columns = await checkVideo(c.env, input)
  if (typeof columns === 'string') return no(c, columns)
  // The number comes from the phone: sent again after a lost answer, it is still one video.
  const id = clientIdOf(input.clientId) ?? crypto.randomUUID()
  if (!(await updateVideo(c.env, id, columns))) {
    const names = Object.keys(columns)
    // A new video comes first in the list.
    await c.env.DB.batch([
      c.env.DB.prepare(`INSERT INTO videos (id, ${names.join(', ')}, sort, updated_at) SELECT ?, ${names.map(() => '?').join(', ')}, coalesce(min(sort), 0) - 1, ${NOW} FROM videos`)
        .bind(id, ...Object.values(columns)),
      settling(c.env),
    ])
  }
  await forget(c)
  return c.json(await readVideo(c.env, id), 201)
})

/** All videos in their new order. */
videos.put('/order', async (c) => {
  const { ids } = await sent(c)
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string' && id.length <= 80)) return no(c, 'text')
  await c.env.DB.prepare('UPDATE videos SET sort = place.key FROM json_each(?) AS place WHERE videos.id = place.value').bind(JSON.stringify(ids)).run()
  await forget(c)
  return c.json({ ok: true })
})

videos.put('/:id', async (c) => {
  const id = c.req.param('id')
  const input = await sent(c)
  const columns = await checkVideo(c.env, input)
  if (typeof columns === 'string') return no(c, columns)
  if (typeof input.updatedAt !== 'string' || !(await updateVideo(c.env, id, columns, input.updatedAt))) {
    return (await readVideo(c.env, id)) ? no(c, 'changed', 409) : no(c, 'gone', 404)
  }
  await forget(c)
  return c.json(await readVideo(c.env, id))
})

videos.put('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status } = await sent(c)
  if (!isStatus(status)) return no(c, 'text')
  const video = await readVideo(c.env, id)
  if (!video) return no(c, 'gone', 404)
  if (status === 'published' && !video.film && !video.tiktokUrl) return no(c, 'source')
  await updateVideo(c.env, id, { status })
  await forget(c)
  return c.json({ ok: true })
})

videos.delete('/:id', async (c) => {
  const { meta } = await c.env.DB.prepare('DELETE FROM videos WHERE id = ?').bind(c.req.param('id')).run()
  if (!meta.changes) return no(c, 'gone', 404)
  await forget(c)
  return c.json({ ok: true })
})
