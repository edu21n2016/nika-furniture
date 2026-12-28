// API checks: npm run test:api
// Starts the Worker on its own port with its own empty database, so your local data is not touched.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const wrangler = join(root, 'node_modules/.bin/wrangler')
const PORT = 8799
const api = `http://127.0.0.1:${PORT}/api`
const place = mkdtempSync(join(tmpdir(), 'anika-api-'))
const env = { ...process.env, CI: '1' }
const sql = (command) => execFileSync(wrangler, ['d1', 'execute', 'anika', '--local', '--persist-to', place, '--command', command], { cwd: root, env, stdio: 'pipe' })
const get = async (path) => {
  const response = await fetch(api + path)
  return { status: response.status, body: await response.json(), headers: response.headers }
}
let server
let mock
let site

before(async () => {
  const entry = `export * as mock from './data/mock'; export { site } from './config/site';`
  const { outputFiles } = await build({ stdin: { contents: entry, resolveDir: join(root, 'src'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false })
  ;({ mock, site } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`))
  execFileSync('node', [join(root, 'scripts/seed-local.mjs'), place], { cwd: root, env, stdio: 'pipe' })
  sql(`INSERT INTO products (slug, room_id, name_en, status) VALUES ('secret-draft', 1, 'Secret', 'draft');
    INSERT INTO product_photos (product_id, file_id) SELECT id, 1 FROM products WHERE slug = 'secret-draft';
    INSERT INTO videos (id, title_en, kind, status) VALUES ('secret-film', 'Secret', 'workshop', 'draft');
    INSERT INTO videos (id, title_en, kind, status, product_id, tiktok_url, sort) SELECT 'film-of-draft', 'Film', 'workshop', 'published', id, 'https://www.tiktok.com/@x/video/1', 99 FROM products WHERE slug = 'secret-draft';
    INSERT INTO inquiries (name, phone, lang) VALUES ('Private Person', '0911000000', 'en');`)
  server = spawn(wrangler, ['dev', '--port', String(PORT), '--persist-to', place], { cwd: root, env, stdio: 'pipe', detached: true })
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
  rmSync(place, { recursive: true, force: true })
})

test('answers are the same as the sample data', async () => {
  assert.deepEqual((await get('/rooms')).body, mock.rooms)
  assert.deepEqual((await get('/products')).body, mock.products)
  assert.deepEqual((await get('/hero')).body, mock.heroSlides)
  assert.deepEqual((await get('/videos')).body.filter((video) => video.id !== 'film-of-draft'), mock.videos)
  const { name, fullName, url, ...details } = site
  assert.deepEqual((await get('/settings')).body, details)
})

test('one piece, one room, one kind of film', async () => {
  assert.deepEqual((await get(`/products/${mock.products[0].slug}`)).body, mock.products[0])
  assert.deepEqual((await get('/products?room=dining')).body, mock.products.filter((item) => item.room === 'dining'))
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
    assert.equal(answer.status, 404, path)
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

test('answers are kept for a short time only', async () => {
  assert.match((await get('/rooms')).headers.get('cache-control'), /max-age=30/)
})
