// Checks of the admin: who gets in, furniture, photos and films. Run with: npm test
// Starts the Worker twice with an empty database of its own: once with the real login (pretend keys), once without any login set up.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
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

const servers = []
async function start(port, vars) {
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
  execFileSync('node', [join(root, 'scripts/seed-local.mjs'), place], { cwd: root, env, stdio: 'pipe' })
  await start(PORT, ['ACCESS_TEAM:anika-test', 'ACCESS_AUD:the-admin', 'ACCESS_CERTS:http://127.0.0.1:8789/certs', 'LOCAL_ADMIN:must-not-work@example.com'])
  good = await token()
})
after(() => {
  for (const server of servers) process.kill(-server.pid)
  keyServer.close()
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
const image = () => new Blob([readFileSync(join(root, 'public/media/walnut-bed-sm.webp'))])
const upload = async (large = image(), small = image(), width = 1200, height = 896) => {
  const form = new FormData()
  form.append('large', large)
  form.append('small', small)
  form.append('width', width)
  form.append('height', height)
  return call('POST', '/photos', form)
}
const both = (en, am = '') => ({ en, am })
const piece = (more = {}) => ({
  room: 'dining', name: both('Round Table', 'ክብ ጠረጴዛ'), summary: both(''), description: both(''), material: both(''), dimensions: both(''), finish: both(''),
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
    for (const [method, path] of [['GET', '/me'], ['GET', '/products'], ['GET', '/overview'], ['POST', '/products'], ['DELETE', '/products/1'], ['POST', '/photos'], ['GET', '/videos'], ['POST', '/videos'], ['PUT', '/videos/order'], ['GET', '/nothing']]) {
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
  const made = await call('POST', '/products', piece({ photoIds: photos.map(({ id }) => id), priceBirr: 45000, offerPercent: 10, otherNames: 'desk', madeToOrder: true }))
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
  assert.equal(first.photos.length, 3)
  const shown = await fetch(base + first.photos[0].src)
  assert.equal(shown.headers.get('content-type'), 'image/webp')
  assert.match(shown.headers.get('cache-control'), /immutable/)

  const { updatedAt } = (await call('GET', `/products/${id}`)).body
  const changed = await call('PUT', `/products/${id}`, piece({ updatedAt, name: both('Oval Table'), room: 'bedroom', photoIds: [photos[2].id, photos[0].id], status: 'published' }))
  assert.equal(changed.body.slug, 'round-table') // the address stays
  assert.deepEqual(changed.body.photos.map((photo) => photo.id), [photos[2].id, photos[0].id])
  assert.equal(changed.body.priceBirr, null)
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
    ['name', { name: both(' ') }], ['name', { name: undefined }], ['room', { room: 'kitchen' }], ['room', { room: { x: 1 } }], ['text', { name: both('a'.repeat(121)) }], ['text', { name: both(5) }],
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

test('a full storage takes nothing more', async () => {
  sql("INSERT INTO files (key, type, bytes) VALUES ('huge', 'film', 9000000000)")
  assert.equal((await upload()).body.error, 'full')
  assert.equal((await call('POST', '/films', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))).status, 507)
  const { body } = await call('GET', '/overview')
  assert.ok(body.storedBytes >= 9e9 && body.mostStored === 9e9 && body.published === 8)
  sql("DELETE FROM files WHERE key = 'huge'")
})

test('the nightly cleaning takes only old files that nothing uses', async () => {
  const [used, old, fresh] = [(await upload()).body, (await upload()).body, (await upload()).body]
  const film = (await call('POST', '/films', new Blob([readFileSync(join(root, 'public/media/video/mini-sofa.mp4'))]))).body
  await call('POST', '/products', piece({ photoIds: [used.id], filmId: film.id }))
  sql(`UPDATE files SET created_at = '2020-01-01T00:00:00Z' WHERE id IN (${used.id}, ${old.id}, ${film.id}) OR key LIKE '/%'`)
  const samples = () => sql("SELECT count(*) AS n FROM files WHERE key LIKE '/%'")[0].results[0].n
  const before = samples()
  await fetch(`${base}/cdn-cgi/handler/scheduled?cron=${encodeURIComponent('30 23 * * *')}`)
  const status = async (photo) => [(await fetch(base + photo.src)).status, (await fetch(base + photo.srcSm)).status]
  assert.deepEqual(await status(used), [200, 200])
  assert.equal((await fetch(base + film.src)).status, 200)
  assert.deepEqual(await status(old), [404, 404])
  assert.deepEqual(await status(fresh), [200, 200])
  assert.equal(samples(), before)
})
