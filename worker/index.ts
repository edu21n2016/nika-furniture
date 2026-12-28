import { Hono } from 'hono'
import { tellShop } from './notify'
import { orders } from './orders'
import { site } from './site'

export type Env = {
  DB: D1Database
  /** Address in front of every file in the shop's storage. */
  FILES_URL: string
  /** Address of the website, for links in messages. */
  SITE_URL: string
  /** Photos that customers send with an order. Private. */
  ORDER_PHOTOS: R2Bucket
  /** Counts the orders one visitor sends in a minute. */
  ORDER_LIMIT: RateLimit
  /** Secrets, set with `wrangler secret put` online and in .dev.vars on this computer. */
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_CHAT_ID?: string
  /** Another address for Telegram, used by the tests. */
  TELEGRAM_API?: string
}

const app = new Hono<{ Bindings: Env }>().basePath('/api')

// The pages themselves get theirs from public/_headers.
app.use(async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.header('Strict-Transport-Security', 'max-age=31536000')
})

app.route('/', site)
app.route('/', orders)

app.notFound((c) => c.json({ error: 'not found' }, 404))
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: 'server error' }, 500)
})

export default {
  fetch: app.fetch,
  /** The timer in wrangler.jsonc: tells the shop about orders when Telegram did not answer before. */
  scheduled: (_event, env, context) => context.waitUntil(tellShop(env)),
} satisfies ExportedHandler<Env>
