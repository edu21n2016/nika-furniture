// Lets the local server translate with the Cloudflare login of this computer (`npx wrangler login`).
// The login itself stays in this program: the local server gets only an address with a secret word, and that address can do nothing but translate.
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { promisify } from 'node:util'

/** The model that the server uses. Nothing else is let through. */
const MODEL = readFileSync(new URL('../worker/translate.ts', import.meta.url), 'utf8').match(/MODEL = '([^']+)'/)[1]

const run = promisify(execFile)

/** The settings for the local server, or none when nobody is logged in. The admin then works without translation. */
export async function localAi(wrangler) {
  const ask = async (...args) => (await run(wrangler, args, { env: { ...process.env, CI: '1', WRANGLER_HIDE_BANNER: 'true' }, timeout: 20_000 })).stdout
  let token
  let until = 0
  const login = async () => {
    // Wrangler renews its login by itself; asked again now and then.
    if (Date.now() > until) {
      token = (await ask('auth', 'token')).trim().split('\n').at(-1).trim()
      until = Date.now() + 10 * 60_000
    }
    return token
  }
  const account = await ask('whoami').then((text) => text.match(/\b[0-9a-f]{32}\b/)?.[0], () => undefined)
  if (!account) return { vars: [], stop: () => undefined }

  const secret = randomUUID()
  const path = `/accounts/${account}/ai/run/${MODEL}`
  const server = createServer(async (request, response) => {
    if (request.method !== 'POST' || request.url !== `/${secret}${path}`) return response.writeHead(404).end()
    if (!(Number(request.headers['content-length']) <= 50_000)) return response.writeHead(413).end()
    try {
      const parts = []
      for await (const part of request) parts.push(part)
      const answer = await fetch(`https://api.cloudflare.com/client/v4${path}`, { method: 'POST', headers: { Authorization: `Bearer ${await login()}`, 'Content-Type': 'application/json' }, body: Buffer.concat(parts) })
      response.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(await answer.text())
    } catch {
      response.writeHead(502).end('{}')
    }
    return undefined
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  const vars = [`AI_ACCOUNT:${account}`, 'AI_TOKEN:local', `AI_API:http://127.0.0.1:${server.address().port}/${secret}`]
  return { vars: vars.flatMap((item) => ['--var', item]), stop: () => server.close() }
}
