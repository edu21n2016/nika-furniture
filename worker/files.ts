// The shop's photos and films. Online they come straight from the storage (FILES_URL); on this computer from here.
import { Hono } from 'hono'
import type { Env } from './index'

export const files = new Hono<{ Bindings: Env }>()

files.get('/files/:key{.+}', async (c) => {
  // Films are asked for in parts, so people can jump inside them. iPhones do not play a film without this.
  const file = await c.env.FILES.get(c.req.param('key'), { range: c.req.raw.headers, onlyIf: c.req.raw.headers }).catch(() => null)
  if (!file) return c.json({ error: 'not found' }, 404)
  const headers = new Headers({ ETag: file.httpEtag, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' })
  file.writeHttpMetadata(headers)
  if (!('body' in file)) return new Response(null, { status: 304, headers })
  const range = file.range as { offset?: number; length?: number; suffix?: number } | undefined
  if (c.req.header('Range') && range) {
    const start = range.offset ?? (range.suffix ? Math.max(0, file.size - range.suffix) : 0)
    const length = range.length ?? file.size - start
    headers.set('Content-Range', `bytes ${start}-${start + length - 1}/${file.size}`)
    headers.set('Content-Length', String(length))
    return new Response(file.body, { status: 206, headers })
  }
  headers.set('Content-Length', String(file.size))
  return new Response(file.body, { headers })
})
