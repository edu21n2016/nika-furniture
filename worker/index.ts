import { Hono } from 'hono'
import { site } from './site'

export type Env = {
  DB: D1Database
  /** Address in front of every file in the shop's storage. */
  FILES_URL: string
}

const app = new Hono<{ Bindings: Env }>().basePath('/api')

app.route('/', site)

app.notFound((c) => c.json({ error: 'not found' }, 404))
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: 'server error' }, 500)
})

export default app
