// The helper that lets the local server translate must not open the Cloudflare account to anything else.
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { localAi } from './local-ai.mjs'

const place = mkdtempSync(join(tmpdir(), 'anika-ai-'))
after(() => rmSync(place, { recursive: true, force: true }))
/** Stands in for wrangler, with a made-up login. */
const wrangler = (account) => {
  const file = join(place, `wrangler-${account.length}`)
  writeFileSync(file, `#!/bin/sh\nif [ "$1" = whoami ]; then echo "id ${account}"; else echo made-up-login; fi\n`)
  chmodSync(file, 0o755)
  return file
}

test('only the translation gets through', async () => {
  const account = 'a'.repeat(32)
  const ai = await localAi(wrangler(account))
  after(ai.stop)
  assert.doesNotMatch(ai.vars.join(' '), /made-up-login/)
  const address = ai.vars.find((item) => item.startsWith('AI_API:')).slice('AI_API:'.length)

  // Cloudflare itself is never asked here.
  const real = globalThis.fetch
  const asked = []
  globalThis.fetch = (url, options) => (String(url).startsWith('https:') ? (asked.push([url, options.headers.Authorization]), Promise.resolve(new Response('{"ok":true}'))) : real(url, options))
  after(() => (globalThis.fetch = real))

  const model = '/ai/run/@cf/google/gemma-4-26b-a4b-it'
  const send = (url, body = '{}', method = 'POST') => fetch(url, { method, ...(method === 'POST' && { body }) }).then(({ status }) => status)
  assert.equal(await send(`${address}/accounts/${account}${model}`), 200)
  assert.deepEqual(asked, [[`https://api.cloudflare.com/client/v4/accounts/${account}${model}`, 'Bearer made-up-login']])

  assert.equal(await send(`${address}/accounts/${account}${model}`, '', 'GET'), 404)
  assert.equal(await send(`${address}/accounts/${'b'.repeat(32)}${model}`), 404)
  assert.equal(await send(`${address}/accounts/${account}/ai/run/@cf/other/model`), 404)
  assert.equal(await send(`${address}/accounts/${account}/d1/database`), 404)
  assert.equal(await send(`${new URL(address).origin}/accounts/${account}${model}`), 404)
  assert.equal(await send(`${address}/accounts/${account}${model}`, 'x'.repeat(60_000)), 413)
  assert.equal(asked.length, 1)
})

test('without a login there is no translation, and nothing breaks', async () => {
  assert.deepEqual((await localAi(wrangler('none'))).vars, [])
})
