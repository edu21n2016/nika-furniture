// Checks of the orders that wait on the visitor's phone (src/data/outbox.ts), with a pretend phone and internet.
import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const file = join(dirname(fileURLToPath(import.meta.url)), '../src/data/outbox.ts')
const { outputFiles } = await build({ entryPoints: [file], bundle: true, format: 'esm', platform: 'node', write: false })
const { sendOrder, sendWaiting, waitingOrders, refusedOrders, forgetOrders, forgetRefused, onOrderNews } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

// Browser locks: one after the other.
let last = Promise.resolve()
const phone = { onLine: true, locks: { request: (_name, work) => (last = last.then(work, work)) } }
Object.defineProperty(globalThis, 'navigator', { value: phone, configurable: true })
// Older phones do not have it; nothing may depend on it.
AbortSignal.timeout = undefined

let sent = []
/** The answer of the pretend server: a status number, or `offline`. */
let internet = 201
globalThis.fetch = async (_url, { body }) => {
  sent.push(Object.fromEntries(body))
  const answer = typeof internet === 'function' ? await internet() : internet
  if (answer === 'offline') throw new TypeError('Failed to fetch')
  return new Response('{}', { status: answer })
}
const order = { name: 'Abebe', phone: '0911223344', message: 'A table', lang: 'am' }

beforeEach(async () => {
  await forgetOrders()
  sent = []
  internet = 201
  phone.onLine = true
})

test('with internet the order goes out and nothing stays on the phone', async () => {
  let kept = 0
  assert.equal(await sendOrder(order, () => (kept += 1)), 'sent')
  assert.equal(kept, 1)
  assert.equal(sent.length, 1)
  assert.match(sent[0].client_id, /^[0-9a-f]{32}$/)
  assert.equal((await waitingOrders()).length, 0)
})

test('without internet it waits, and later goes out once with the same number', async () => {
  internet = 'offline'
  assert.equal(await sendOrder(order), 'waiting')
  assert.equal(await sendWaiting(), 1)
  internet = 201
  assert.deepEqual(await Promise.all([sendWaiting(), sendWaiting()]), [0, 0])
  assert.equal(sent.length, 3)
  assert.equal(new Set(sent.map((item) => item.client_id)).size, 1)
})

test('any answer that is not about the order keeps it, and the round stops there', async () => {
  phone.onLine = false
  await sendOrder(order)
  await sendOrder(order)
  phone.onLine = true
  for (internet of [403, 404, 429, 503]) {
    sent = []
    assert.equal(await sendWaiting(), 2)
    assert.equal(sent.length, 1)
  }
})

test('a refused order stays until the visitor has seen it, and is not sent again', async () => {
  phone.onLine = false
  await sendOrder(order)
  phone.onLine = true
  const news = new Promise((done) => {
    const stop = onOrderNews((item) => {
      stop()
      done(item)
    })
  })
  internet = 400
  assert.equal(await sendWaiting(), 0)
  assert.equal(await news, 'refused')
  assert.equal((await refusedOrders()).length, 1)
  assert.equal(await sendWaiting(), 0)
  assert.equal(sent.length, 1)
  await forgetRefused()
  assert.equal((await refusedOrders()).length, 0)
})

test('when the server has a problem at the first try, the visitor is told at once', async () => {
  internet = 500
  assert.equal(await sendOrder(order), 'failed')
  assert.equal((await waitingOrders()).length, 0)
})

test('a new order is safe on the phone while an old one is still going out', async () => {
  phone.onLine = false
  await sendOrder(order)
  phone.onLine = true
  let answer
  internet = () => new Promise((done) => (answer = done))
  const old = sendWaiting()
  while (!answer) await new Promise((done) => setTimeout(done, 5))
  const fresh = sendOrder({ ...order, message: 'A chair' })
  await new Promise((done) => setTimeout(done, 30))
  assert.equal((await waitingOrders()).length, 2)
  internet = 201
  answer(201)
  await old
  assert.equal(await fresh, 'sent')
  assert.equal(sent.length, 2)
})

test('pressing send again after a failure uses the same number, a changed order gets a new one', async () => {
  internet = 503
  assert.equal(await sendOrder(order), 'failed')
  assert.equal(await sendOrder({ ...order }), 'failed')
  internet = 201
  assert.equal(await sendOrder({ ...order, message: 'Two tables' }), 'sent')
  assert.equal(await sendOrder(order), 'sent')
  const ids = sent.map((item) => item.client_id)
  assert.equal(ids[0], ids[1])
  assert.equal(new Set(ids).size, 3)
})

test('the answer of the robot check goes along, but is not kept with a waiting order', async () => {
  assert.equal(await sendOrder(order, undefined, async () => 'person'), 'sent')
  assert.equal(sent[0].check, 'person')
  internet = 'offline'
  assert.equal(await sendOrder(order, undefined, async () => 'person'), 'waiting')
  assert.equal((await waitingOrders())[0].check, undefined)
  internet = 201
  sent = []
  assert.equal(await sendWaiting(), 0)
  assert.equal(sent[0].check, undefined)
})
