import { Hono } from 'hono'
import { admin } from './admin'
import { cleanFiles } from './cleaning'
import { files } from './files'
import { tellShop } from './notify'
import { orders } from './orders'
import { preview } from './preview'
import { site } from './site'

export type Env = {
  DB: D1Database
  /** The built website (dist/). */
  ASSETS: Fetcher
  /** Address in front of every file in the shop's storage. */
  FILES_URL: string
  /** Address of the website, for links in messages. */
  SITE_URL: string
  /** The shop's photos and films. Public. */
  FILES: R2Bucket
  /** Photos that customers send with an order. Private. */
  ORDER_PHOTOS: R2Bucket
  /** Counts the orders one visitor sends in a minute. */
  ORDER_LIMIT: RateLimit
  /** Secrets, set with `wrangler secret put` online and in .dev.vars on this computer. */
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_CHAT_ID?: string
  /** The secret of Cloudflare Turnstile, the robot check of the order form. Its public key is TURNSTILE_KEY in wrangler.jsonc. Without both, there is no check. */
  TURNSTILE_SECRET?: string
  /** Cloudflare Access, the login of the admin: the team name and the tag of the application. Without them nobody gets in. */
  ACCESS_TEAM?: string
  ACCESS_AUD?: string
  /** Only in .dev.vars: lets you into the admin on this computer. */
  LOCAL_ADMIN?: string
  /** The AI that translates in the admin: the number of the Cloudflare account, and a key that may only use Workers AI. */
  AI_ACCOUNT?: string
  AI_TOKEN?: string
  /** Another address for the AI, used by `npm run dev` and the tests. */
  AI_API?: string
  /** Other addresses for Telegram, the robot check and the login keys, used by the tests. */
  TURNSTILE_API?: string
  TELEGRAM_API?: string
  ACCESS_CERTS?: string
}

/** The same as in wrangler.jsonc. */
const NIGHT = '30 23 * * *'

const root = new Hono<{ Bindings: Env }>()
const app = root.basePath('/api')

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
app.route('/admin', admin)
root.route('/', files)
root.route('/', preview)

root.notFound((c) => c.json({ error: 'not found' }, 404))
root.onError((error, c) => {
  console.error(error)
  return c.json({ error: 'server error' }, 500)
})

export default {
  fetch: root.fetch,
  /** The timers in wrangler.jsonc. Every 15 minutes: tell the shop about orders when Telegram did not answer before. At night: throw away unused files. */
  scheduled: (event, env, context) => context.waitUntil(event.cron === NIGHT ? cleanFiles(env) : tellShop(env)),
} satisfies ExportedHandler<Env>
