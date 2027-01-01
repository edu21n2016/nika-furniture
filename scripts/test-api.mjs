// API checks: npm run test:api
// Starts the Worker on its own port with its own empty database, so your local data is not touched.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
if (!existsSync(join(root, 'dist'))) throw new Error('The website is not built yet. Run first: npm run build')
const wrangler = join(root, 'node_modules/.bin/wrangler')
const PORT = 8799
const api = `http://127.0.0.1:${PORT}/api`
const place = mkdtempSync(join(tmpdir(), 'anika-api-'))
const env = { ...process.env, CI: '1' }
const sql = (command) => JSON.parse(execFileSync(wrangler, ['d1', 'execute', 'anika', '--local', '--json', '--persist-to', place, '--command', command], { cwd: root, env, stdio: 'pipe' }))
// Stands in for Telegram and for the robot check, so nothing real is asked.
const telegram = { got: [], answer: 200 }
const telegramServer = createServer((request, response) => {
  let body = ''
  request.on('data', (part) => (body += part))
  request.on('end', () => {
    if (request.url === '/turnstile/v0/siteverify') {
      const { secret, response: answer } = JSON.parse(body)
      return response.writeHead(answer === 'broken' ? 500 : 200).end(answer === 'broken' ? 'x' : JSON.stringify({ success: secret === 'robot-secret' && answer === 'person' }))
    }
    telegram.got.push({ path: request.url, body: JSON.parse(body) })
    return response.writeHead(telegram.answer).end('{}')
  })
})
const get = async (path) => {
  const response = await fetch(api + path)
  return { status: response.status, body: await response.json(), headers: response.headers }
}
let server
let mock
let site

before(async () => {
  // A server left over from a stopped run would answer with old data.
  if (await fetch(`http://127.0.0.1:${PORT}/`).then(() => true, () => false)) throw new Error(`Port ${PORT} is in use. Stop the program there first.`)
  const entry = `export * as mock from './data/mock'; export { site } from './config/site';`
  const { outputFiles } = await build({ stdin: { contents: entry, resolveDir: join(root, 'src'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false })
  ;({ mock, site } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`))
  execFileSync('node', [join(root, 'scripts/seed-local.mjs'), place], { cwd: root, env, stdio: 'pipe' })
  sql(`INSERT INTO products (slug, room_id, name_en, status) VALUES ('secret-draft', 1, 'Secret', 'draft');
    INSERT INTO product_photos (product_id, file_id) SELECT id, 1 FROM products WHERE slug = 'secret-draft';
    INSERT INTO products (slug, room_id, name_en, status) VALUES ('no-photo', 1, 'No photo', 'published');
    INSERT INTO videos (id, title_en, kind, status) VALUES ('secret-film', 'Secret', 'workshop', 'draft');
    INSERT INTO videos (id, title_en, kind, status, product_id, tiktok_url, sort) SELECT 'film-of-draft', 'Film', 'workshop', 'published', id, 'https://www.tiktok.com/@x/video/1', 99 FROM products WHERE slug = 'secret-draft';
    INSERT INTO inquiries (name, phone, lang, told_at) VALUES ('Private Person', '0911000000', 'en', 'before');`)
  await new Promise((done) => telegramServer.listen(8798, '127.0.0.1', done))
  const secrets = ['TELEGRAM_BOT_TOKEN:test-token', 'TELEGRAM_CHAT_ID:42', 'TELEGRAM_API:http://127.0.0.1:8798', 'TURNSTILE_SECRET:robot-secret', 'TURNSTILE_API:http://127.0.0.1:8798'].flatMap((item) => ['--var', item])
  // The empty file keeps your own .dev.vars out of the tests.
  writeFileSync(join(place, 'empty.vars'), '')
  server = spawn(wrangler, ['dev', '--port', String(PORT), '--persist-to', place, '--test-scheduled', '--env-file', join(place, 'empty.vars'), ...secrets], { cwd: root, env, stdio: 'pipe', detached: true })
  let log = ''
  server.stdout.on('data', (part) => (log += part))
  server.stderr.on('data', (part) => (log += part))
  for (let i = 0; i < 80; i += 1) {
    if (await fetch(`${api}/rooms`).then((r) => r.ok, () => false)) return
    await new Promise((done) => setTimeout(done, 250))
  }
  throw new Error(`the Worker did not start:\n${log}`)
})

after(() => {
  // The Worker runs in a child of wrangler, so the whole group is stopped.
  if (server) process.kill(-server.pid)
  telegramServer.close()
  rmSync(place, { recursive: true, force: true })
})

/** The database also numbers the places on the home page; the sample data goes by its order. */
const plain = (item) => {
  const { homePlace, ...rest } = item
  return rest
}

test('answers are the same as the sample data', async () => {
  assert.deepEqual((await get('/rooms')).body, mock.rooms)
  assert.deepEqual((await get('/products')).body.map(plain), mock.products)
  assert.deepEqual((await get('/hero')).body, mock.heroSlides)
  assert.deepEqual((await get('/videos')).body.filter((video) => video.id !== 'film-of-draft'), mock.videos)
  const { name, fullName, url, ...details } = site
  assert.deepEqual((await get('/settings')).body, details)
})

test('one piece, one room, one kind of film', async () => {
  assert.deepEqual(plain((await get(`/products/${mock.products[0].slug}`)).body), mock.products[0])
  assert.deepEqual((await get('/products?room=kitchen')).body.map(plain), mock.products.filter((item) => item.room === 'kitchen'))
  assert.deepEqual((await get('/videos?kind=delivery')).body, mock.videos.filter((item) => item.kind === 'delivery'))
})

test('drafts are never given out', async () => {
  assert.equal((await get('/products/secret-draft')).status, 404)
  for (const path of ['/products', '/products?room=bedroom', '/videos', '/videos?kind=workshop']) assert.doesNotMatch(JSON.stringify((await get(path)).body), /secret/i, path)
  const film = (await get('/videos')).body.find((video) => video.id === 'film-of-draft')
  assert.equal(film.productSlug, undefined)
  assert.equal(film.tiktokUrl, 'https://www.tiktok.com/@x/video/1')
})

test('orders cannot be read', async () => {
  for (const path of ['/inquiries', '/inquiries/1', '/admin/inquiries']) {
    const answer = await get(path)
    assert.equal(answer.status, path.startsWith('/admin') ? 401 : 404, path)
    assert.doesNotMatch(JSON.stringify(answer.body), /Private/)
  }
})

test('strange addresses are safe', async () => {
  assert.equal((await get('/nothing')).status, 404)
  assert.equal((await get(`/products/${encodeURIComponent("x' OR 1=1 --")}`)).status, 404)
  assert.deepEqual((await get(`/products?room=${encodeURIComponent("x' OR 1=1 --")}`)).body, [])
  assert.deepEqual((await get('/videos?kind=other')).body, [])
  assert.equal((await fetch(`${api}/products`, { method: 'POST', body: '{}' })).status, 404)
})

test('answers are kept for a short time, and carry safety headers', async () => {
  const { headers, body } = await get('/settings')
  assert.match(headers.get('cache-control'), /s-maxage=60/)
  assert.equal(headers.get('x-content-type-options'), 'nosniff')
  sql("UPDATE settings SET email = 'changed@example.com'")
  assert.equal((await get('/settings')).body.email, body.email)
  assert.match((await fetch(`http://127.0.0.1:${PORT}/contact`)).headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/files/gone.webp`)).status, 404)
})

test('a piece without a photo is not shown', async () => {
  assert.equal((await get('/products/no-photo')).status, 404)
})

test('a shared link of a piece shows its name, price and photo', async () => {
  const page = async (path) => {
    const answer = await fetch(`http://127.0.0.1:${PORT}${path}`)
    return { status: answer.status, headers: answer.headers, html: await answer.text() }
  }
  const { slug, name, summary, photos } = mock.products[1]
  sql(`UPDATE products SET price_birr = 40000, offer_percent = 10, name_am = 'ስም "<b>' WHERE slug = '${slug}'`)
  const { status, headers, html } = await page(`/showroom/${slug}`)
  assert.equal(status, 200)
  assert.match(headers.get('content-type'), /text\/html/)
  assert.match(headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal(headers.get('etag'), null)
  assert.ok(html.includes(`<meta property="og:image" content="http://localhost:8787${photos[0].srcSm}"`), html)
  assert.ok(html.includes(`<meta property="og:url" content="http://localhost:8787/showroom/${slug}"`))
  assert.match(html, /og:description" content="36,000 Birr/)
  assert.ok(html.includes(summary.en))
  assert.ok(html.includes(`<title>${name.en} · ስም "&lt;b&gt; — ANIKA</title>`), html)
  assert.match(html, /og:title" content="[^"]+ስም &quot;<b>"/)
  assert.match(html, /<div id="root">/)

  // Drafts and unknown pieces: the website opens, without a word about the piece.
  for (const path of ['/showroom/secret-draft', '/showroom/nothing', '/showroom/%E0%A4%A', '/showroom/a/b']) {
    const other = await page(path)
    assert.equal(other.status, 404, path)
    assert.match(other.html, /<div id="root">/, path)
    assert.doesNotMatch(other.html, /secret/i, path)
  }
  // The other pages have the full address of the photo too.
  for (const path of ['/', '/showroom', '/showroom/', '/showroom?room=kitchen']) {
    const other = await page(path)
    assert.equal(other.status, 200, path)
    assert.match(other.html, /og:image" content="https?:\/\/[^/"]+\/og-image\.jpg"/, path)
  }
})

// Orders. Every test sends as another visitor, because one visitor may send only 5 a minute.
let visitor = 0
const send = async (fields, { headers = {}, from = `10.0.0.${(visitor += 1)}` } = {}) => {
  const form = new FormData()
  for (const [field, value] of Object.entries(fields)) form.append(field, value)
  // Reading the database stops this program for a moment. It first has to notice that the server closed the old line meanwhile.
  await new Promise((done) => setTimeout(done, 20))
  return (await fetch(`${api}/inquiries`, { method: 'POST', body: form, headers: { 'CF-Connecting-IP': from, ...headers } })).status
}
const order = { name: 'Abebe', phone: '0911 22 33 44', message: 'A table', lang: 'am', check: 'person' }
const wait = (time) => new Promise((done) => setTimeout(done, time))
/** Telegram is told in the background, after the answer. */
const told = async (count) => {
  for (let i = 0; i < 30 && telegram.got.length < count; i += 1) await wait(100)
  await wait(300)
  assert.equal(telegram.got.length, count)
}
const rows = () => sql('SELECT * FROM inquiries ORDER BY id')[0].results
const photo = () => new Blob([readFileSync(join(root, 'public/media/mini-sofa.webp'))], { type: 'image/webp' })

test('an order is saved with its photo, and the shop is told without the customer details', async () => {
  const before = rows().length
  telegram.got.length = 0
  assert.equal(await send({ ...order, name: "O'Neil ሀበሻ", item: ' አልጋ ', size: '200 × 90 cm', productSlug: 'black-tv-unit', photo: photo(), written_at: new Date(Date.now() - 86_400_000).toISOString() }), 201)
  const saved = rows()
  assert.equal(saved.length, before + 1)
  const last = saved.at(-1)
  assert.equal(last.name, "O'Neil ሀበሻ")
  assert.equal(last.product, 'black-tv-unit')
  assert.equal(last.item, 'አልጋ')
  assert.equal(last.size, '200 × 90 cm')
  assert.equal(last.status, 'new')
  assert.equal(last.lang, 'am')
  assert.ok(last.written_at < last.created_at)
  assert.match(last.photo_key, /^\d{4}-\d\d\/[0-9a-f-]{36}\.webp$/)
  await told(1)
  assert.equal(last.photo_bytes, photo().size)
  assert.doesNotMatch(JSON.stringify(telegram.got[0].body), /Neil|0911|table/)
  // No address of the site gives the photo out.
  for (const path of [`/api/files/${last.photo_key}`, `/files/${last.photo_key}`, `/api/inquiries/${last.photo_key}`]) {
    const type = (await fetch(`http://127.0.0.1:${PORT}${path}`)).headers.get('content-type')
    assert.doesNotMatch(type ?? '', /image/, path)
  }
})

test('an order is saved even when Telegram fails, and the shop is told later', async () => {
  const before = rows().length
  telegram.got.length = 0
  telegram.answer = 500
  assert.equal(await send(order), 201)
  await told(1)
  assert.equal(rows().length, before + 1)
  assert.equal(rows().at(-1).told_at, null)
  telegram.answer = 200
  const timer = () => fetch(`http://127.0.0.1:${PORT}/cdn-cgi/handler/scheduled`)
  await timer()
  await told(2)
  assert.notEqual(rows().at(-1).told_at, null)
  await timer()
  await told(2)
})

test('when the storage is full, the order is saved without its photo and with a note', async () => {
  sql("INSERT INTO files (key, type, bytes) VALUES ('huge', 'film', 9000000000)")
  assert.equal(await send({ ...order, message: '', photo: photo() }), 201)
  sql("DELETE FROM files WHERE key = 'huge'")
  assert.equal(rows().at(-1).photo_key, null)
  assert.match(rows().at(-1).note, /could not be saved/)
})

test('photos of orders have their own limit, far below the storage of the shop', async () => {
  sql("INSERT INTO inquiries (name, phone, lang, photo_bytes, told_at) VALUES ('many photos', '0911000000', 'en', 1000000000, 'before')")
  assert.equal(await send({ ...order, photo: photo() }), 201)
  sql("DELETE FROM inquiries WHERE name = 'many photos'")
  assert.equal(rows().at(-1).photo_key, null)
  assert.match(rows().at(-1).note, /could not be saved/)
})

test('what the customer needs is enough, and a link in it is looked at too', async () => {
  assert.equal(await send({ ...order, message: '', item: 'A bed' }), 201)
  assert.equal(await send({ ...order, message: '', item: '[url=x.example]pills[/url]' }), 201)
  assert.deepEqual(rows().slice(-2).map(({ item, spam }) => [item, spam]), [['A bed', 0], ['[url=x.example]pills[/url]', 1]])
})

test('wrong orders are refused and not saved', async () => {
  const before = rows().length
  const wrong = {
    'no name': { ...order, name: ' ' },
    'long name': { ...order, name: 'a'.repeat(81) },
    'bad phone': { ...order, phone: 'call me' },
    'nothing asked': { ...order, message: '' },
    'long message': { ...order, message: 'a'.repeat(2001) },
    'long need': { ...order, item: 'a'.repeat(121) },
    'page as photo': { ...order, photo: new Blob(['<script>alert(1)</script>'], { type: 'image/webp' }) },
    'drawing with code': { ...order, photo: new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/svg+xml' }) },
  }
  for (const [what, fields] of Object.entries(wrong)) assert.equal(await send(fields), 400, what)
  assert.equal(await send({ ...order, photo: new Blob([new Uint8Array(5 * 1024 * 1024)]) }), 413)
  assert.equal(await send(order, { headers: { 'Sec-Fetch-Site': 'cross-site' } }), 403)
  assert.equal(await send(order, { headers: { Origin: 'https://other.example' } }), 403)
  // The robot is told that all went well, but nothing is kept.
  assert.equal(await send({ ...order, leave_empty: 'https://spam.example' }), 201)
  assert.equal(rows().length, before)
})

test('an order that is sent again is kept once, and the shop is told once', async () => {
  const before = rows().length
  telegram.got.length = 0
  const again = { ...order, client_id: 'ab'.repeat(16), photo: photo() }
  assert.deepEqual(await Promise.all([send(again), send(again)]), [201, 201])
  assert.equal(await send(again), 201)
  assert.equal(rows().length, before + 1)
  await told(1)
})

test('a hidden or deleted piece is not linked to an order, but the shop reads what was asked', async () => {
  assert.equal(await send({ ...order, productSlug: 'secret-draft', room: 'nowhere' }), 201)
  assert.equal(rows().at(-1).product, null)
  assert.equal(rows().at(-1).room, null)
  assert.match(rows().at(-1).note, /Asked for: secret-draft, nowhere/)
  // A waiting order without a message still says what the customer wanted.
  assert.equal(await send({ ...order, message: '', size: '200 cm', productSlug: 'deleted-piece' }), 201)
  assert.match(rows().at(-1).note, /Asked for: deleted-piece \(/)
  assert.equal(await send({ ...order, message: '', productSlug: '<b>x</b>' }), 400)
})

test('one visitor cannot send many orders in a row', async () => {
  const answers = []
  for (let i = 0; i < 8; i += 1) answers.push(await send(order, { from: '10.9.9.9' }))
  assert.ok(answers.includes(429), answers.join())
  assert.equal(await send(order), 201)
})

test('one home cannot get around the limit with many addresses', async () => {
  const answers = []
  for (let i = 1; i <= 8; i += 1) answers.push(await send(order, { from: `2001:db8:1:2:${i}::${i}` }))
  assert.ok(answers.includes(429), answers.join())
  assert.equal(await send(order, { from: '2001:db8:1:3::1' }), 201)
})

test('one visitor is stopped after 20 orders in a day, others are not', async () => {
  assert.equal(await send(order, { from: '10.7.7.7' }), 201)
  sql('UPDATE order_counts SET count = 20 WHERE rowid = (SELECT max(rowid) FROM order_counts)')
  assert.equal(await send(order, { from: '10.7.7.7' }), 429)
  assert.equal(await send(order), 201)
  assert.doesNotMatch(JSON.stringify(sql('SELECT * FROM order_counts')), /10\.7\.7\.7/)
})

test('without the robot check an order is still kept, and the shop is told', async () => {
  telegram.got.length = 0
  const { check, ...unchecked } = order
  for (const fields of [unchecked, { ...order, check: 'robot' }, { ...order, check: 'broken' }, { ...order, check: 'x'.repeat(3000) }]) {
    assert.equal(await send(fields), 201)
  }
  assert.equal(await send({ ...unchecked, message: 'Like this one https://www.pinterest.com/pin/1/ or https://pin.it/abc' }), 201)
  assert.equal(await send(order), 201)
  assert.deepEqual(rows().slice(-6).map(({ checked, spam }) => [checked, spam]), [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1, 0]])
  await wait(500)
  assert.ok(telegram.got.length)
})

test('what looks like spam is kept apart, without a message to the shop', async () => {
  await wait(500)
  telegram.got.length = 0
  const { check, ...unchecked } = order
  const spam = {
    'a link without the check': { ...unchecked, message: 'Buy now at cheap-pills.example.com/now' },
    'a link as name': { ...order, name: 'www.win-money.xyz' },
    'code for a link': { ...order, message: '<a href="x">SEO</a>' },
    'many links': { ...order, message: 'https://a.com '.repeat(6) },
  }
  for (const [what, fields] of Object.entries(spam)) {
    assert.equal(await send(fields), 201, what)
  }
  // The same words again and again, without the check.
  for (let i = 0; i < 3; i += 1) assert.equal(await send({ ...unchecked, message: 'We rank your website first' }), 201)
  // A checked person may send a link.
  assert.equal(await send({ ...order, message: 'A sofa like https://some-shop.example.com/sofa' }), 201)
  await wait(500)
  const saved = rows()
  assert.deepEqual(saved.slice(-8).map(({ spam }) => spam), [1, 1, 1, 1, 0, 0, 1, 0])
  assert.ok(saved.filter((row) => row.spam).every((row) => row.told_at === 'spam, not told'))
})

test('robots without the check cannot close the form for real customers', async () => {
  sql(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 60) INSERT INTO inquiries (name, phone, lang, checked) SELECT 'x', '0911000000', 'en', 0 FROM n`)
  const { check, ...unchecked } = order
  assert.equal(await send(unchecked), 429)
  assert.equal(await send(order), 201)
  sql("DELETE FROM inquiries WHERE name = 'x'")
})

test('a flood of orders in one day stops at the limit', async () => {
  sql(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 200) INSERT INTO inquiries (name, phone, lang) SELECT 'x', '0911000000', 'en' FROM n`)
  assert.equal(await send(order), 429)
})
