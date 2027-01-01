// Checks of the admin: who gets in, furniture, photos and films. Run with: npm test
// Starts the Worker twice with an empty database of its own: once with the real login (pretend keys), once without any login set up.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
if (!existsSync(join(root, 'dist'))) throw new Error('The website is not built yet. Run first: npm run build')
const wrangler = join(root, 'node_modules/.bin/wrangler')
const PORT = 8790
const base = `http://127.0.0.1:${PORT}`
const place = mkdtempSync(join(tmpdir(), 'anika-admin-'))
const noVars = join(place, 'empty.vars')
const env = { ...process.env, CI: '1' }
const sql = (command) => JSON.parse(execFileSync(wrangler, ['d1', 'execute', 'anika', '--local', '--json', '--persist-to', place, '--command', command], { cwd: root, env, stdio: 'pipe' }))

const real = await generateKeyPair('RS256')
const other = await generateKeyPair('RS256')
const keyServer = createServer(async (_request, response) => response.setHeader('Content-Type', 'application/json').end(JSON.stringify({ keys: [{ ...(await exportJWK(real.publicKey)), kid: 'k1', alg: 'RS256' }] })))
const token = ({ key = real.privateKey, iss = 'https://anika-test.cloudflareaccess.com', aud = 'the-admin', exp = '5m', claims = { email: 'owner@example.com' } } = {}) =>
  new SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key)

// Stands in for the AI that translates, so the tests use nothing of the real account.
const ai = { got: [], answer: 'ጥቁር ወንበር', finish: 'stop', status: 200 }
const aiServer = createServer((request, response) => {
  let body = ''
  request.on('data', (part) => (body += part))
  request.on('end', () => {
    ai.got.push({ path: request.url, key: request.headers.authorization, body: JSON.parse(body) })
    response.writeHead(ai.status, { 'Content-Type': 'application/json' }).end(JSON.stringify({ result: { choices: [{ message: { content: ai.answer }, finish_reason: ai.finish }] } }))
  })
})

const servers = []
async function start(port, vars) {
  // A server left over from a stopped run would answer with old data.
  if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) throw new Error(`Port ${port} is in use. Stop the program there first.`)
  // The empty file keeps your own .dev.vars out of the tests.
  const args = ['dev', '--port', String(port), '--inspector-port', String(port + 100), '--persist-to', place, '--test-scheduled', '--env-file', noVars, ...vars.flatMap((item) => ['--var', item])]
  const server = spawn(wrangler, args, { cwd: root, env, stdio: 'pipe', detached: true })
  servers.push(server)
  let log = ''
  server.stdout.on('data', (part) => (log += part))
  server.stderr.on('data', (part) => (log += part))
  for (let i = 0; i < 100; i += 1) {
    if (await fetch(`http://127.0.0.1:${port}/api/rooms`).then((r) => r.ok, () => false)) return
    await new Promise((done) => setTimeout(done, 250))
  }
  throw new Error(`the Worker did not start:\n${log}`)
}

let good
before(async () => {
  writeFileSync(noVars, '')
  await new Promise((done) => keyServer.listen(8789, '127.0.0.1', done))
  await new Promise((done) => aiServer.listen(8788, '127.0.0.1', done))
  execFileSync('node', [join(root, 'scripts/seed-local.mjs'), place], { cwd: root, env, stdio: 'pipe' })
  // The sample number (000000) is not real, and the admin rightly refuses it.
  sql("UPDATE settings SET phone = '0911 000 000', phone_tel = '+251911000000', whatsapp = '251911000000'")
  await start(PORT, ['ACCESS_TEAM:anika-test', 'ACCESS_AUD:the-admin', 'ACCESS_CERTS:http://127.0.0.1:8789/certs', 'LOCAL_ADMIN:must-not-work@example.com', 'AI_ACCOUNT:shop', 'AI_TOKEN:key', 'AI_API:http://127.0.0.1:8788'])
  good = await token()
})
after(() => {
  for (const server of servers) process.kill(-server.pid)
  keyServer.close()
  aiServer.close()
  rmSync(place, { recursive: true, force: true })
})

const call = async (method, path, body, { jwt = good, headers = {} } = {}) => {
  const isForm = body instanceof FormData || body instanceof Blob
  const response = await fetch(`${base}/api/admin${path}`, {
    method,
    headers: { ...(jwt && { 'Cf-Access-Jwt-Assertion': jwt }), ...(method !== 'GET' && { 'Sec-Fetch-Site': 'same-origin' }), ...(body && !isForm && { 'Content-Type': 'application/json' }), ...headers },
    body: body && !isForm ? JSON.stringify(body) : body,
  })
  return { status: response.status, body: await response.json(), headers: response.headers }
}
const get = async (path) => (await fetch(`${base}/api${path}`)).json()
const image = () => new Blob([readFileSync(join(root, 'public/media/work/bed-side-sm.webp'))])
const upload = async (large = image(), small = image(), width = 1200, height = 896, plain = false, light = false) => {
  const form = new FormData()
  form.append('large', large)
  form.append('small', small)
  form.append('width', width)
  form.append('height', height)
  if (plain) form.append('plain', '1')
  if (light) form.append('light', '1')
  return call('POST', '/photos', form)
}
const both = (en, am = '') => ({ en, am })
const piece = (more = {}) => ({
  room: 'kitchen', name: both('Round Table', 'ክብ ጠረጴዛ'), summary: both(''), description: both(''), material: both(''), dimensions: both(''), finish: both(''), delivery: both(''), guarantee: both(''), priceFrom: false,
  otherNames: '', priceBirr: null, offerPercent: null, tag: null, featured: false, madeToOrder: false, photoIds: [], filmId: null, status: 'draft', ...more,
})

test('only a true and fresh login gets in', async () => {
  const wrong = {
    'no token': null,
    'nonsense': 'abc.def.ghi',
    'signed by somebody else': await token({ key: other.privateKey }),
    'another team': await token({ iss: 'https://evil.cloudflareaccess.com' }),
    'another application': await token({ aud: 'something-else' }),
    'too old': await token({ exp: '-1m' }),
    'without email': await token({ claims: {} }),
  }
  const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${good.split('.')[1]}.`
  for (const [what, jwt] of [...Object.entries(wrong), ['not signed', unsigned]]) {
    for (const [method, path] of [['GET', '/me'], ['GET', '/products'], ['GET', '/overview'], ['POST', '/products'], ['DELETE', '/products/1'], ['POST', '/photos'], ['GET', '/videos'], ['POST', '/videos'], ['PUT', '/videos/order'], ['GET', '/orders'], ['GET', '/orders/1/photo'], ['GET', '/orders/1'], ['GET', '/orders/news'], ['GET', '/orders?q=a'], ['PUT', '/orders/1'], ['DELETE', '/orders/1'], ['GET', '/home'], ['PUT', '/home/pieces'], ['GET', '/rooms'], ['POST', '/rooms'], ['PUT', '/rooms/1'], ['PUT', '/rooms/order'], ['DELETE', '/rooms/1'], ['GET', '/settings'], ['PUT', '/settings'], ['POST', '/translate'], ['GET', '/nothing']]) {
      assert.equal((await call(method, path, method === 'POST' ? {} : undefined, { jwt })).status, 401, `${what}: ${method} ${path}`)
    }
  }
  const me = await call('GET', '/me')
  assert.deepEqual(me.body, { email: 'owner@example.com', local: false })
  assert.equal(me.headers.get('cache-control'), 'no-store')
})

test('another website cannot change anything, even with a login', async () => {
  for (const headers of [{ 'Sec-Fetch-Site': 'cross-site' }, { 'Sec-Fetch-Site': 'same-site' }, { 'Sec-Fetch-Site': '' }]) assert.equal((await call('POST', '/products', piece(), { headers })).status, 403)
})

test('without a login set up nobody gets in, also not on another address', async () => {
  await start(PORT + 2, [])
  for (const jwt of [null, good]) {
    const response = await fetch(`http://127.0.0.1:${PORT + 2}/api/admin/products`, { headers: jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {} })
    assert.equal(response.status, 401)
  }
})

test('a piece from draft to the site, changed, hidden and deleted', async () => {
  await get('/products') // now kept by the server
  const photos = [(await upload()).body, (await upload()).body, (await upload()).body]
  const made = await call('POST', '/products', piece({ photoIds: photos.map(({ id }) => id), priceBirr: 45000, priceFrom: true, delivery: both('3 weeks'), offerPercent: 10, otherNames: 'desk', madeToOrder: true }))
  assert.equal(made.status, 201)
  assert.equal(made.body.slug, 'round-table')
  assert.deepEqual(made.body.photos, photos)
  assert.equal((await fetch(`${base}/api/products/round-table`)).status, 404)

  const { id } = made.body
  assert.equal((await call('PUT', `/products/${id}/status`, { status: 'published' })).status, 200)
  const [first] = await get('/products')
  assert.equal(first.slug, 'round-table') // new pieces come first, and at once
  assert.deepEqual(first.offer, { percent: 10 })
  assert.equal(first.otherNames, 'desk')
  assert.deepEqual([first.priceFrom, first.delivery, 'guarantee' in first], [true, both('3 weeks'), false]) // empty facts stay away
  assert.equal(first.photos.length, 3)
  const shown = await fetch(base + first.photos[0].src)
  assert.equal(shown.headers.get('content-type'), 'image/webp')
  assert.match(shown.headers.get('cache-control'), /immutable/)

  const { updatedAt } = (await call('GET', `/products/${id}`)).body
  const changed = await call('PUT', `/products/${id}`, piece({ updatedAt, name: both('Oval Table'), room: 'bedroom', photoIds: [photos[2].id, photos[0].id], status: 'published' }))
  assert.equal(changed.body.slug, 'round-table') // the address stays
  assert.deepEqual(changed.body.photos.map((photo) => photo.id), [photos[2].id, photos[0].id])
  assert.deepEqual([changed.body.priceBirr, changed.body.priceFrom, changed.body.delivery], [null, false, both('')])
  assert.equal((await get('/products/round-table')).name.en, 'Oval Table')
  const line = (await call('GET', '/products')).body.find((item) => item.id === id)
  assert.equal(line.halfTranslated, true)
  assert.equal(line.cover.src, photos[2].src)

  await call('PUT', `/products/${id}/status`, { status: 'draft' })
  assert.equal((await fetch(`${base}/api/products/round-table`)).status, 404)
  assert.equal((await call('DELETE', `/products/${id}`)).status, 200)
  assert.equal((await call('GET', `/products/${id}`)).status, 404)
  assert.equal((await call('DELETE', `/products/${id}`)).status, 404)
})

test('addresses of new pieces', async () => {
  const slugs = []
  for (const name of [both('Café Chair! No. 1'), both('Cafe chair no 1'), both('', 'የአማርኛ ብቻ'), both('---')]) slugs.push((await call('POST', '/products', piece({ name }))).body.slug)
  assert.match(slugs[0], /^cafe?-?.*chair-no-1$/)
  assert.equal(new Set(slugs).size, 4)
  assert.match(slugs[2], /^piece-[0-9a-f]{8}$/)
  assert.match(slugs[3], /^piece-/)
})

test('a new piece never takes the number or the orders of a deleted one', async () => {
  const name = both('Garden Bench')
  const old = (await call('POST', '/products', piece({ name }))).body
  sql(`INSERT INTO inquiries (name, phone, lang, message, product) VALUES ('Abebe', '0911000000', 'en', 'This one', '${old.slug}')`)
  await call('DELETE', `/products/${old.id}`)
  const fresh = (await call('POST', '/products', piece({ name }))).body
  assert.notEqual(fresh.slug, old.slug)
  // From a list that was opened before.
  assert.equal((await call('PUT', `/products/${old.id}/status`, { status: 'draft' })).status, 404)
  assert.equal((await call('DELETE', `/products/${old.id}`)).status, 404)
  assert.equal((await call('GET', `/products/${fresh.id}`)).status, 200)
  await call('DELETE', `/products/${fresh.id}`)
  sql("DELETE FROM inquiries WHERE message = 'This one'")
})

test('a long name works, also twice', async () => {
  const name = both('Handmade Solid Walnut Dining Table with Eight Leather Chairs '.repeat(2).slice(0, 120))
  const [one, two] = [await call('POST', '/products', piece({ name })), await call('POST', '/products', piece({ name }))]
  assert.deepEqual([one.status, two.status], [201, 201])
  assert.equal(two.body.slug, `${one.body.slug}-2`)
})

test('a piece sent again after a lost answer is made once, with the newest text', async () => {
  const clientId = crypto.randomUUID()
  const one = await call('POST', '/products', piece({ name: both('Once'), clientId }))
  const two = await call('POST', '/products', piece({ name: both('Once'), summary: both('More text'), clientId }))
  assert.equal(two.body.id, one.body.id)
  assert.equal(two.body.summary.en, 'More text')
  assert.equal((await call('GET', '/products')).body.filter((item) => item.name.en === 'Once').length, 1)
})

test('the second of two people does not wipe the work of the first', async () => {
  const photo = (await upload()).body
  const { body: opened } = await call('POST', '/products', piece({ name: both('Shared'), photoIds: [photo.id] }))
  const first = await call('PUT', `/products/${opened.id}`, piece({ name: both('Shared'), photoIds: [photo.id], priceBirr: 50000, updatedAt: opened.updatedAt }))
  assert.equal(first.status, 200)
  for (const updatedAt of [opened.updatedAt, undefined]) {
    const second = await call('PUT', `/products/${opened.id}`, piece({ name: both('Shared'), updatedAt }))
    assert.deepEqual([second.status, second.body.error], [409, 'changed'])
  }
  assert.deepEqual((await call('GET', `/products/${opened.id}`)).body, first.body) // price and photo are still there
  assert.equal((await call('PUT', `/products/${opened.id}`, piece({ name: both('Shared'), updatedAt: first.body.updatedAt }))).body.photos.length, 0)
})

test('wrong pieces are refused with the reason, and nothing changes', async () => {
  const count = async () => (await call('GET', '/products')).body.length
  const before = await count()
  const [{ body: photo }, { body: film }] = [await upload(), await call('POST', '/films?width=540&height=960', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))]
  const wrong = [
    ['name', { name: both(' ') }], ['name', { name: undefined }], ['room', { room: 'no-such-room' }], ['room', { room: { x: 1 } }], ['text', { name: both('a'.repeat(121)) }], ['text', { name: both(5) }],
    ['text', { status: 'online' }], ['text', { tag: 'sale' }], ['price', { priceBirr: -5 }], ['price', { priceBirr: 10.5 }], ['price', { priceBirr: '100' }], ['offer', { offerPercent: 100 }],
    ['photos', { status: 'published' }], ['missing', { photoIds: [999999] }], ['photos', { photoIds: [photo.id, photo.id] }], ['missing', { photoIds: [film.id] }], ['many', { photoIds: Array.from({ length: 25 }, (_, index) => index + 1) }], ['photos', { photoIds: ['1; DROP TABLE products'] }],
    ['missing', { filmId: photo.id }], ['missing', { filmId: 999999 }],
  ]
  for (const [reason, change] of wrong) {
    const answer = await call('POST', '/products', piece(change))
    assert.deepEqual([answer.status, answer.body.error], [400, reason], JSON.stringify(change))
  }
  assert.equal((await call('POST', '/products', 'text')).status, 400)
  assert.equal(await count(), before)
  const id = (await call('GET', '/products')).body.at(-1).id
  const old = (await call('GET', `/products/${id}`)).body
  assert.equal((await call('PUT', `/products/${id}`, piece({ status: 'published' }))).status, 400)
  assert.deepEqual((await call('GET', `/products/${id}`)).body, old)
})

test('the order of the pieces', async () => {
  const ids = (await call('GET', '/products')).body.map((item) => item.id).reverse()
  assert.equal((await call('PUT', '/products/order', { ids })).status, 200)
  assert.deepEqual((await call('GET', '/products')).body.map((item) => item.id), ids)
  assert.equal((await call('PUT', '/products/order', { ids: ['x'] })).status, 400)
})

test('only real photos and films are stored', async () => {
  const page = new Blob(['<script>alert(1)</script>'], { type: 'image/webp' })
  assert.equal((await upload(page)).status, 400)
  assert.equal((await upload(image(), page)).status, 400)
  assert.equal((await upload(image(), image(), 0)).status, 400)
  assert.equal((await upload(new Blob([await image().arrayBuffer(), new Uint8Array(4e6)]))).status, 413)
  assert.equal((await call('POST', '/films', page)).body.error, 'file')
  assert.equal((await call('POST', '/films', new Blob(['\0\0\0\x14ftypqt  \0\0\0\0']))).body.error, 'file')
  assert.equal((await fetch(`${base}/files/photos/none.webp`)).status, 404)
})

test('films can be played in parts', async () => {
  const bytes = readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))
  const { status, body } = await call('POST', '/films?width=540&height=960', new Blob([bytes]))
  assert.equal(status, 201)
  const part = async (range) => {
    const response = await fetch(base + body.src, { headers: { Range: range } })
    return [response.status, response.headers.get('content-range'), Buffer.from(await response.arrayBuffer())]
  }
  const size = bytes.length
  assert.deepEqual(await part('bytes=0-1'), [206, `bytes 0-1/${size}`, bytes.subarray(0, 2)])
  assert.deepEqual(await part(`bytes=${size - 5}-`), [206, `bytes ${size - 5}-${size - 1}/${size}`, bytes.subarray(-5)])
  assert.deepEqual(await part('bytes=-7'), [206, `bytes ${size - 7}-${size - 1}/${size}`, bytes.subarray(-7)])
})

const clip = (more = {}) => ({ title: both('New film', 'አዲስ ፊልም'), caption: both(''), kind: 'workshop', filmId: null, posterId: null, tiktokUrl: '', duration: '', productId: null, status: 'draft', ...more })

test('a video from draft to the site, changed, hidden and deleted', async () => {
  const old = await get('/videos')
  const film = (await call('POST', '/films?width=540&height=960', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))).body
  const poster = (await upload()).body
  const product = (await call('GET', '/products')).body.find((item) => item.status === 'published')
  const clientId = crypto.randomUUID()
  const input = clip({ filmId: film.id, posterId: poster.id, duration: '0:08', productId: product.id, clientId })
  const made = await call('POST', '/videos', input)
  assert.equal(made.status, 201)
  await call('POST', '/videos', input) // the first answer was lost
  assert.equal((await call('GET', '/videos')).body.length, old.length + 1)
  assert.equal((await get('/videos')).length, old.length)

  const { id } = made.body
  assert.equal((await call('PUT', `/videos/${id}/status`, { status: 'published' })).status, 200)
  const now = await get('/videos')
  assert.equal(now.length, old.length + 1) // the older ones stay
  assert.deepEqual([now[0].id, now[0].src, now[0].width, now[0].height, now[0].productSlug, now[0].duration], [id, film.src, 540, 960, product.slug, '0:08'])

  assert.equal((await call('PUT', `/videos/${id}`, clip({ updatedAt: made.body.updatedAt }))).body.error, 'changed')
  const { updatedAt } = (await call('GET', `/videos/${id}`)).body
  const changed = await call('PUT', `/videos/${id}`, clip({ status: 'published', tiktokUrl: 'https://vm.tiktok.com/ZMabc/?_r=1&u=2', posterId: poster.id, updatedAt }))
  assert.equal(changed.body.tiktokUrl, 'https://vm.tiktok.com/ZMabc/')
  const [linked] = await get('/videos')
  assert.deepEqual([linked.src, linked.tiktokUrl, linked.width], [undefined, 'https://vm.tiktok.com/ZMabc/', 1200])

  const ids = (await call('GET', '/videos')).body.map((video) => video.id).reverse()
  assert.equal((await call('PUT', '/videos/order', { ids })).status, 200)
  assert.deepEqual((await get('/videos')).map((video) => video.id), ids)
  await call('PUT', `/videos/${id}/status`, { status: 'draft' })
  assert.equal((await get('/videos')).length, old.length)
  assert.equal((await call('DELETE', `/videos/${id}`)).status, 200)
  assert.equal((await call('GET', `/videos/${id}`)).status, 404)
  assert.equal((await call('PUT', `/videos/${id}`, clip({ updatedAt }))).status, 404)
})

test('a video shown for the first time comes first, also in the list of its kind', async () => {
  const [old, newer] = [(await call('POST', '/videos', clip({ title: both('Old clip'), tiktokUrl: 'https://vm.tiktok.com/one/' }))).body, (await call('POST', '/videos', clip({ title: both('Newer clip'), tiktokUrl: 'https://vm.tiktok.com/two/', status: 'published' }))).body]
  const first = async (path) => (await get(path))[0].id
  assert.deepEqual([await first('/videos'), await first('/videos?kind=workshop')], [newer.id, newer.id]) // now kept by the server
  await call('PUT', `/videos/${old.id}/status`, { status: 'published' })
  assert.deepEqual([await first('/videos'), await first('/videos?kind=workshop')], [old.id, old.id])
  await call('PUT', `/videos/${newer.id}/status`, { status: 'draft' })
  await call('PUT', `/videos/${newer.id}/status`, { status: 'published' })
  assert.equal(await first('/videos'), old.id)
  for (const { id } of [old, newer]) await call('DELETE', `/videos/${id}`)
})

test('wrong videos are refused with the reason', async () => {
  const photo = (await upload()).body
  const links = ['http://www.tiktok.com/@a/video/1', 'https://tiktok.com.evil.com/x', 'https://eviltiktok.com/x', 'https://www.tiktok.com@evil.com/x', 'javascript:alert(1)', 'https://www.tiktok.com/', 5]
  const wrong = [
    ['name', { title: both('') }], ['text', { title: both('a'.repeat(121)) }], ['text', { kind: 'party' }], ['text', { duration: '<b>' }], ['text', { status: 'online' }],
    ['source', { status: 'published' }], ['missing', { filmId: photo.id }], ['missing', { posterId: 999999 }], ['missing', { filmId: 'x' }],
    ...links.map((tiktokUrl) => ['link', { tiktokUrl }]),
  ]
  for (const [reason, change] of wrong) {
    const answer = await call('POST', '/videos', clip(change))
    assert.deepEqual([answer.status, answer.body.error], [400, reason], JSON.stringify(change))
  }
  assert.equal((await call('POST', '/videos', clip({ productId: 999999, title: both('Piece is gone') }))).body.productId, null)
})

test('an order from the website is read, marked and deleted', async () => {
  const send = async (fields, photo) => {
    const form = new FormData()
    for (const [name, value] of Object.entries({ lang: 'am', ...fields })) form.append(name, value)
    if (photo) form.append('photo', photo)
    assert.equal((await fetch(`${base}/api/inquiries`, { method: 'POST', body: form, headers: { 'Sec-Fetch-Site': 'same-origin' } })).status, 201)
  }
  const [product] = await get('/products')
  await send({ name: 'አበበ', phone: '0911 22 33 44', room: 'kitchen', productSlug: product.slug, size: '200 cm', message: '<b>Hello</b>\nTwo lines' }, image())
  await send({ name: 'Sara', phone: '+251 912 000 000', item: 'Wardrobe', message: 'Only words' })
  const { body } = await call('GET', '/orders')
  assert.deepEqual(body.counts, { new: 2, contacted: 0, closed: 0, spam: 0 })
  const [second, first] = body.orders
  assert.deepEqual([second.name, second.room, second.piece, second.hasPhoto], ['Sara', null, null, false])
  assert.deepEqual([first.name, first.phone, first.size, first.message, first.lang, first.status], ['አበበ', '0911 22 33 44', '200 cm', '<b>Hello</b>\r\nTwo lines', 'am', 'new'])
  assert.deepEqual([first.piece, first.room.en], [{ slug: product.slug, name: product.name }, 'Kitchens'])
  const photo = await fetch(`${base}/api/admin/orders/${first.id}/photo`, { headers: { 'Cf-Access-Jwt-Assertion': good } })
  assert.deepEqual([photo.status, photo.headers.get('content-type'), photo.headers.get('cache-control')], [200, 'image/webp', 'no-store'])
  assert.equal((await photo.arrayBuffer()).byteLength, (await image().arrayBuffer()).byteLength)
  assert.equal((await fetch(`${base}/api/admin/orders/${first.id}/photo`)).status, 401)
  assert.equal((await call('GET', `/orders/${second.id}/photo`)).status, 404)

  assert.equal((await call('PUT', `/orders/${first.id}`, { status: 'contacted' })).status, 200)
  assert.equal((await call('PUT', `/orders/${first.id}`, { note: ' Comes on Monday ', seenNote: '' })).status, 200)
  assert.equal((await call('PUT', `/orders/${first.id}`, { note: 'Comes on Monday', seenNote: '' })).status, 200) // the first answer was lost
  // Somebody else wrote from the old, empty note: refused, and the first note stays.
  assert.deepEqual([(await call('PUT', `/orders/${first.id}`, { note: 'Other', seenNote: '' })).body.error, (await call('GET', `/orders/${first.id}`)).body.note], ['changed', 'Comes on Monday'])
  assert.equal((await call('GET', '/orders/news')).body.count, 1)
  assert.equal((await call('GET', '/orders/news')).body.latest, second.id)
  const found = async (q) => (await call('GET', `/orders?q=${encodeURIComponent(q)}`)).body.orders.map(({ name }) => name)
  for (const q of ['0911223344', '+251 911 22', '911-22', 'አበ', 'two LINES']) assert.deepEqual(await found(q), ['አበበ'], q)
  assert.equal(second.item, 'Wardrobe')
  for (const q of ['sara', 'wardrobe']) assert.deepEqual(await found(q), ['Sara'], q)
  assert.equal((await call('GET', '/orders?q=sara&status=contacted')).body.orders.length, 0)
  const overview = (await call('GET', '/overview')).body
  assert.deepEqual([overview.newOrders, overview.latest.map(({ id }) => id)], [1, [second.id]])
  for (const q of ['%', '_', "' OR 1=1 --", 'nobody']) assert.deepEqual(await found(q), [], q)
  for (const wrong of [{ status: 'lost' }, { note: 5, seenNote: '' }, { note: 'a'.repeat(1001), seenNote: '' }, { note: 'no seenNote' }]) assert.equal((await call('PUT', `/orders/${first.id}`, wrong)).status, 400)
  const contacted = (await call('GET', '/orders?status=contacted')).body
  assert.deepEqual([contacted.orders.length, contacted.orders[0].note, contacted.orders[0].status], [1, 'Comes on Monday', 'contacted'])
  assert.equal((await call('GET', `/orders?before=${second.id}`)).body.orders[0].id, first.id)

  for (const { id } of body.orders) assert.equal((await call('DELETE', `/orders/${id}`)).status, 200)
  assert.equal((await call('GET', `/orders/${first.id}/photo`)).status, 404)
  assert.equal((await call('PUT', `/orders/${first.id}`, { status: 'new' })).status, 404)
  // The number of a deleted order is not used again.
  await send({ name: 'Later', phone: '0911 00 00 00', message: 'x' })
  const [later] = (await call('GET', '/orders')).body.orders
  assert.ok(later.id > second.id)
  await call('DELETE', `/orders/${later.id}`)
})

test('orders that look like spam have their own group, and come back with one tap', async () => {
  sql("INSERT INTO inquiries (name, phone, lang, message, told_at, spam) VALUES ('Robot', '0911000000', 'en', 'Cheap pills', 'x', 1), ('Hana', '0911000001', 'am', 'A bed', 'x', 0)")
  const list = async (query = '') => (await call('GET', `/orders${query}`)).body
  const names = async (query) => (await list(query)).orders.map(({ name }) => name)
  assert.deepEqual([await names(), await names('?status=new'), await names('?status=spam')], [['Hana'], ['Hana'], ['Robot']])
  assert.deepEqual(await names('?q=pills'), ['Robot']) // somebody who looks for an order finds it
  assert.deepEqual((await list()).counts, { new: 1, contacted: 0, closed: 0, spam: 1 })
  const [robot] = (await list('?status=spam')).orders
  assert.deepEqual([(await call('GET', '/orders/news')).body.count, (await call('GET', '/overview')).body.newOrders], [1, 1])
  assert.equal((await call('PUT', `/orders/${robot.id}`, { spam: 'no' })).status, 400)
  assert.equal((await call('PUT', `/orders/${robot.id}`, { spam: false })).status, 200)
  assert.deepEqual(await names(), ['Hana', 'Robot'])
  assert.equal((await call('PUT', `/orders/${robot.id}`, { spam: true })).status, 200)
  assert.equal((await call('PUT', `/orders/${robot.id}`, { status: 'closed' })).status, 200)
  assert.deepEqual((await list()).counts, { new: 1, contacted: 0, closed: 0, spam: 1 })
  sql("DELETE FROM inquiries WHERE name IN ('Robot', 'Hana')")
})

test('long order lists come a page at a time', async () => {
  sql(`INSERT INTO inquiries (name, phone, lang, message, told_at) VALUES ${Array.from({ length: 45 }, (_, index) => `('Page ${index}', '0911000000', 'en', 'x', 'before')`).join(', ')}`)
  const seen = []
  let page
  do {
    page = (await call('GET', `/orders${seen.length ? `?before=${seen.at(-1)}` : ''}`)).body
    seen.push(...page.orders.map(({ id }) => id))
  } while (page.more)
  assert.equal(seen.length, 45)
  assert.equal(new Set(seen).size, 45)
  sql("DELETE FROM inquiries WHERE name LIKE 'Page %'")
})

test('the home page always has five pieces: a new one comes first and the last one leaves', async () => {
  const onHome = async () => (await call('GET', '/home')).body.pieces.map(({ id }) => id)
  const seenByVisitors = async () => (await get('/products')).filter((item) => item.featured).sort((a, b) => (a.homePlace ?? 0) - (b.homePlace ?? 0)).slice(0, 5).map((item) => item.slug)
  const slugOf = async (id) => (await call('GET', `/products/${id}`)).body.slug
  const before = await onHome()
  assert.equal(before.length, 5)
  const last = (await call('GET', `/products/${before[4]}`)).body
  const photo = (await upload()).body
  const made = (await call('POST', '/products', piece({ name: both('For home'), photoIds: [photo.id], featured: true, status: 'published' }))).body
  assert.deepEqual(await onHome(), [made.id, ...before.slice(0, 4)])
  // The last one really left, and a form of it that was open before does not bring it back.
  assert.equal((await call('GET', `/products/${before[4]}`)).body.featured, false)
  assert.equal((await call('PUT', `/products/${last.id}`, { ...last, photoIds: last.photos.map(({ id }) => id), filmId: last.film?.id ?? null })).body.error, 'changed')
  assert.equal((await fetch(`${base}/api/products/${await slugOf(before[4])}`)).status, 200) // still in the Showroom
  assert.equal((await seenByVisitors())[0], made.slug)

  const order = [before[1], before[4], made.id, before[0], before[2]]
  assert.deepEqual([(await call('PUT', '/home/pieces', { ids: order, seen: before })).body.error, (await call('PUT', '/home/pieces', { ids: order })).body.error], ['changed', 'changed'])
  assert.equal((await call('PUT', '/home/pieces', { ids: order, seen: await onHome() })).status, 200)
  assert.deepEqual(await onHome(), order)
  assert.deepEqual(await seenByVisitors(), await Promise.all(order.map(slugOf)))
  for (const ids of [[1, 1], ['x'], [1, 2, 3, 4, 5, 6], 'x']) assert.equal((await call('PUT', '/home/pieces', { ids })).status, 400)
  assert.equal((await call('PUT', '/home/pieces', { ids: [999999], seen: order })).status, 404)
  const hidden = (await call('POST', '/products', piece({ name: both('Hidden'), photoIds: [photo.id] }))).body
  assert.equal((await call('PUT', '/home/pieces', { ids: [hidden.id], seen: order })).status, 404)
  await call('DELETE', `/products/${hidden.id}`)
  // Two people save at the same moment: only one is told that it worked.
  for (let round = 0; round < 6; round += 1) {
    const seen = await onHome()
    const wishes = [[seen[1], seen[0], ...seen.slice(2)], [seen[2], seen[1], seen[0], ...seen.slice(3)]]
    const answers = await Promise.all(wishes.map((ids) => call('PUT', '/home/pieces', { ids, seen })))
    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409])
    assert.deepEqual(await onHome(), wishes[answers.findIndex(({ status }) => status === 200)])
  }
  assert.equal((await call('PUT', '/home/pieces', { ids: order, seen: await onHome() })).status, 200)
  // A form of the piece that left was opened before. Saving it must not bring the piece back without asking.
  const leaver = (await call('GET', `/products/${before[2]}`)).body
  assert.equal(leaver.featured, true)
  const swapped = [before[3], ...order.slice(0, 4)]
  assert.equal((await call('PUT', '/home/pieces', { ids: swapped, seen: order })).status, 200)
  assert.equal((await call('PUT', `/products/${leaver.id}`, { ...leaver, photoIds: leaver.photos.map(({ id }) => id), filmId: leaver.film?.id ?? null })).body.error, 'changed')
  // Hidden: it leaves, and another piece fills the place. Shown again: it comes back to the front.
  await call('PUT', `/products/${made.id}/status`, { status: 'draft' })
  assert.equal((await onHome()).length, 5)
  assert.ok(!(await onHome()).includes(made.id))
  const newest = (await get('/products')).find((item) => !item.featured)
  assert.equal(await slugOf((await onHome()).at(-1)), newest.slug)
  await call('PUT', `/products/${made.id}/status`, { status: 'published' })
  assert.equal((await onHome())[0], made.id)
  await call('DELETE', `/products/${made.id}`)
})

test('a piece shown for the first time comes first; hiding and showing it later does not move it', async () => {
  const photo = (await upload()).body
  const old = (await call('POST', '/products', piece({ name: both('Waited'), photoIds: [photo.id] }))).body
  const newer = (await call('POST', '/products', piece({ name: both('Newer'), photoIds: [photo.id], status: 'published' }))).body
  await call('PUT', `/products/${old.id}/status`, { status: 'published' })
  assert.deepEqual((await get('/products')).slice(0, 2).map(({ slug }) => slug), [old.slug, newer.slug])
  await call('PUT', `/products/${newer.id}/status`, { status: 'draft' })
  await call('PUT', `/products/${newer.id}/status`, { status: 'published' })
  assert.deepEqual((await get('/products')).slice(0, 2).map(({ slug }) => slug), [old.slug, newer.slug])
  for (const { id } of [old, newer]) await call('DELETE', `/products/${id}`)
})

test('photos and words of the slideshow', async () => {
  const { slides } = (await call('GET', '/home')).body
  const photo = (await upload()).body
  await get('/hero')
  assert.equal((await call('PUT', `/home/slides/${slides[0].id}`, { title: both('New title'), lead: both(''), photoId: photo.id, seen: JSON.stringify(slides[0]) })).status, 200)
  assert.equal((await call('PUT', `/home/slides/${slides[0].id}`, { title: both('Late'), lead: both(''), photoId: photo.id, seen: JSON.stringify(slides[0]) })).body.error, 'changed')
  assert.deepEqual([(await get('/hero'))[0].title.en, (await get('/hero'))[0].photo.src], ['New title', photo.src])
  assert.equal((await call('PUT', '/home/slides/none', { title: both('x'), lead: both(''), photoId: photo.id })).status, 404)
})

test('photo and words of a category', async () => {
  const photo = (await upload(undefined, undefined, undefined, undefined, true)).body
  assert.equal(photo.plain, true)
  const usual = (await upload()).body
  assert.deepEqual([usual.plain, usual.light], [undefined, undefined])
  assert.equal((await upload(image(), image(), 1200, 896, false, true)).body.light, true)
  const film = (await call('POST', '/films', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))).body
  const [line] = (await call('GET', '/rooms')).body
  const old = (await call('GET', `/rooms/${line.id}`)).body
  await get('/rooms')
  const room = { name: both('Dining rooms', 'ምግብ ቤት'), tagline: both('Sit down'), coverId: photo.id, topId: old.top?.id ?? null, tvId: photo.id, seen: JSON.stringify(old) }
  assert.equal((await call('PUT', `/rooms/${line.id}`, room)).status, 200)
  assert.equal((await call('PUT', `/rooms/${line.id}`, room)).body.error, 'changed') // from the old page
  const [shown] = await get('/rooms')
  assert.deepEqual([shown.slug, shown.name.en, shown.cover.src], [line.slug, 'Dining rooms', photo.src])
  assert.deepEqual([shown.tv.src, shown.tv.plain], [photo.src, true])
  assert.equal((await call('GET', `/rooms/${line.id}`)).body.tv.id, photo.id)
  const now = JSON.stringify((await call('GET', `/rooms/${line.id}`)).body)
  const [, second] = (await call('GET', '/rooms')).body
  for (const [reason, change] of [['name', { name: both('') }], ['missing', { coverId: film.id }], ['missing', { topId: 999999 }], ['missing', { tvId: film.id }], ['cover', { coverId: null }], ['same', { name: both(second.name.en.toUpperCase()) }]]) {
    assert.equal((await call('PUT', `/rooms/${line.id}`, { ...room, ...change, seen: now })).body.error, reason, reason)
  }
  assert.equal((await call('PUT', '/rooms/999999', room)).status, 404)
  assert.equal((await call('PUT', `/rooms/${line.id}`, { ...room, tvId: null, seen: now })).status, 200)
  assert.equal((await get('/rooms'))[0].tv, undefined)
})

test('a new category: hidden until it has furniture, in the order of the shop, and deleted only when empty', async () => {
  const photo = (await upload()).body
  const lines = async () => (await call('GET', '/rooms')).body
  const slugs = async () => (await get('/rooms')).map(({ slug }) => slug)
  const before = await lines()
  const shownBefore = await slugs()
  const input = { name: both('Shop shelves', 'የሱቅ መደርደሪያ'), tagline: both(''), coverId: photo.id, topId: null }
  assert.equal((await call('POST', '/rooms', { ...input, coverId: null })).body.error, 'cover')
  const made = await call('POST', '/rooms', input)
  assert.deepEqual([made.status, made.body.slug], [201, 'shop-shelves'])
  assert.equal((await call('POST', '/rooms', input)).body.error, 'same')
  assert.equal((await call('POST', '/rooms', { ...input, name: both('', 'የሱቅ መደርደሪያ') })).body.error, 'same')
  assert.deepEqual((await lines()).at(-1), { ...(await lines()).at(-1), slug: 'shop-shelves', pieces: 0, shown: false, onHome: false })
  assert.deepEqual(await slugs(), shownBefore)

  const { id } = (await call('POST', '/products', piece({ room: 'shop-shelves', photoIds: [photo.id], status: 'published' }))).body
  assert.deepEqual(await slugs(), [...shownBefore, 'shop-shelves'])
  // First in the order: it takes the first place on the TV, and the fourth one leaves it.
  await call('PUT', '/rooms/order', { ids: [made.body.id, ...before.map((room) => room.id)] })
  const home = (await call('GET', '/home')).body.rooms
  assert.deepEqual([home.length, home[0].id, (await slugs())[0]], [4, made.body.id, 'shop-shelves'])
  assert.deepEqual((await lines()).filter(({ onHome }) => onHome).map((room) => room.id), home.map((room) => room.id))

  assert.equal((await call('DELETE', `/rooms/${made.body.id}`)).body.error, 'used')
  await call('PUT', `/products/${id}/status`, { status: 'draft' })
  assert.deepEqual(await slugs(), shownBefore)
  assert.equal((await call('DELETE', `/rooms/${made.body.id}`)).body.error, 'used') // a hidden piece counts too
  await call('DELETE', `/products/${id}`)
  assert.equal((await call('DELETE', `/rooms/${made.body.id}`)).status, 200)
  assert.equal((await call('DELETE', `/rooms/${made.body.id}`)).status, 404)
  assert.deepEqual((await lines()).map((room) => room.id), before.map((room) => room.id))
})

test('twelve categories at most', async () => {
  const photo = (await upload()).body
  const made = []
  for (let count = (await call('GET', '/rooms')).body.length; count < 12; count += 1) {
    const { status, body } = await call('POST', '/rooms', { name: both(`Extra ${count}`), tagline: both(''), coverId: photo.id, topId: null })
    assert.equal(status, 201)
    made.push(body.id)
  }
  assert.equal((await call('POST', '/rooms', { name: both('One too many'), tagline: both(''), coverId: photo.id, topId: null })).body.error, 'rooms')
  for (const id of made) assert.equal((await call('DELETE', `/rooms/${id}`)).status, 200)
})

test('the shop details', async () => {
  const old = (await call('GET', '/settings')).body
  const save = async (shop) => call('PUT', '/settings', { ...shop, seen: JSON.stringify((await call('GET', '/settings')).body) })
  const before = await get('/settings')
  // Saving without a change must not change the site.
  assert.equal((await save(old)).status, 200)
  assert.deepEqual(await get('/settings'), before)
  const next = { ...old, phone: '0911 22 33 44', whatsapp: '0922334455', telegram: 'https://t.me/new_shop', facebook: '', tiktok: 'https://www.tiktok.com/@shop?_t=abc', area: both('Bole', 'ቦሌ'), landmark: both('Next to the school'), mapQuery: '9.01, 38.76', days: [0, 6, 1], from: 13, to: 20.5 }
  assert.equal((await save(next)).status, 200)
  assert.equal((await call('PUT', '/settings', { ...old, seen: JSON.stringify(old) })).body.error, 'changed') // somebody with an older page
  const now = await get('/settings')
  assert.deepEqual(now.phone, { display: '0911 22 33 44', tel: '+251911223344' })
  assert.deepEqual([now.whatsapp, now.telegram, now.socials.facebook, now.socials.tiktok], ['251922334455', 'new_shop', '', 'https://www.tiktok.com/@shop'])
  assert.deepEqual(now.address, { area: both('Bole', 'ቦሌ'), landmark: both('Next to the school'), city: before.address.city })
  assert.equal(now.mapQuery, '9.01, 38.76')
  assert.deepEqual(now.hours, { en: 'Monday, Saturday, Sunday, 1:00 PM – 8:30 PM', am: 'ሰኞ፣ ቅዳሜ፣ እሑድ፣ ከቀኑ 7:00 – ምሽት 2:30' })
  const wrong = [
    ['phone', { phone: '' }], ['phone', { phone: '12' }], ['whatsapp', { whatsapp: 'abc' }], ['telegram', { telegram: 'a b' }], ['email', { email: 'x@y' }], ['email', { email: 'a@b.com?bcc=evil@x.com' }],
    ['social', { tiktok: 'javascript:alert(1)' }], ['social', { instagram: 'https://evil.com/instagram.com' }], ['address', { address: both('') }], ['hours', { days: [] }], ['hours', { days: [7] }], ['hours', { from: 20, to: 8 }],
  ]
  for (const [reason, change] of wrong) assert.equal((await save({ ...next, ...change })).body.error, reason, JSON.stringify(change))
  assert.deepEqual(await get('/settings'), now)
  for (const [phone, tel] of [['+251 0911 22 33 44', '+251911223344'], ['911223344', '+251911223344'], ['251911223344', '+251911223344'], ['+1 202 555 0100', '+12025550100']]) {
    assert.equal((await save({ ...next, phone })).status, 200, phone)
    assert.equal((await get('/settings')).phone.tel, tel)
  }
  await save(old)
})

test('a full storage takes nothing more', async () => {
  sql("INSERT INTO files (key, type, bytes) VALUES ('huge', 'film', 9000000000)")
  assert.equal((await upload()).body.error, 'full')
  assert.equal((await call('POST', '/films', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))).status, 507)
  const { body } = await call('GET', '/overview')
  assert.ok(body.storedBytes >= 9e9 && body.mostStored === 9e9 && body.published === 14)
  assert.ok(Array.isArray(body.latest) && body.halfPieces > 0 && body.halfVideos >= 0)
  sql("DELETE FROM files WHERE key = 'huge'")
})

test('a text is translated, and nothing breaks when the AI does not answer', async () => {
  const ask = (body) => call('POST', '/translate', body)
  assert.deepEqual((await ask({ text: ' Black chair ', to: 'am' })).body, { text: 'ጥቁር ወንበር' })
  const { path, key, body } = ai.got.at(-1)
  assert.match(path, /^\/accounts\/shop\/ai\/run\/@cf\//)
  assert.equal(key, 'Bearer key')
  assert.deepEqual(body.messages.at(-1), { role: 'user', content: 'Black chair' })
  assert.match(body.messages[0].content, /into Amharic/)
  await ask({ text: 'ወንበር', to: 'en' })
  assert.match(ai.got.at(-1).body.messages[0].content, /into English/)

  const asked = ai.got.length
  for (const wrong of [{ text: '', to: 'am' }, { text: 'x', to: 'fr' }, { text: 5, to: 'am' }, { text: 'x'.repeat(3001), to: 'am' }, {}]) assert.equal((await ask(wrong)).status, 400)
  assert.equal((await ask({ text: 'x'.repeat(30_000), to: 'am' })).status, 413)
  assert.equal(ai.got.length, asked)

  // The free limit is used up, the answer is empty, or it was cut in the middle.
  for (const change of [{ status: 429 }, { answer: ' ' }, { finish: 'length' }]) {
    const { got, ...usual } = { ...ai }
    Object.assign(ai, change)
    const { status, body: said } = await ask({ text: 'Black chair', to: 'am' })
    assert.deepEqual([status, said.error], [503, 'translator'], JSON.stringify(change))
    Object.assign(ai, usual)
  }
})

test('the nightly cleaning takes only old files that nothing uses', async () => {
  const [used, old, fresh] = [(await upload()).body, (await upload()).body, (await upload()).body]
  const film = (await call('POST', '/films', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))).body
  await call('POST', '/products', piece({ photoIds: [used.id], filmId: film.id }))
  // One photo in every other place that can hold one.
  const places = ['rooms SET cover_id', 'rooms SET top_id', 'rooms SET tv_id', 'hero_slides SET photo_id', 'videos SET poster_id']
  const held = []
  for (let i = 0; i < places.length; i += 1) held.push((await upload()).body)
  for (const [index, place] of places.entries()) {
    const table = place.split(' ')[0]
    sql(`UPDATE ${place} = ${held[index].id} WHERE id = (SELECT min(id) FROM ${table})`)
  }
  sql(`UPDATE files SET created_at = '2020-01-01T00:00:00Z' WHERE id IN (${[used, old, film, ...held].map(({ id }) => id)}) OR key LIKE '/%'`)
  const samples = () => sql("SELECT count(*) AS n FROM files WHERE key LIKE '/%'")[0].results[0].n
  const before = samples()
  // Reading the database stops this program for a moment. It first has to notice that the server closed the old line meanwhile.
  await new Promise((done) => setTimeout(done, 20))
  await fetch(`${base}/cdn-cgi/handler/scheduled?cron=${encodeURIComponent('30 23 * * *')}`)
  const status = async (photo) => [(await fetch(base + photo.src)).status, (await fetch(base + photo.srcSm)).status]
  assert.deepEqual(await status(used), [200, 200])
  for (const [index, photo] of held.entries()) assert.deepEqual(await status(photo), [200, 200], places[index])
  assert.equal((await fetch(base + film.src)).status, 200)
  assert.deepEqual(await status(old), [404, 404])
  assert.deepEqual(await status(fresh), [200, 200])
  assert.equal(samples(), before)
})
