// Quick checks without a server: the pieces on the home page, new orders in an open list, and a migration on old data.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const entry = `export { homePieces } from './src/lib/homePlaces'; export { withNew } from './src/admin/newOrders'; export { timeInWords } from './src/lib/openHours'; export { addressLine, mapEmbed, mapLink } from './src/lib/contact'`
const { outputFiles } = await build({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false })
const { homePieces, withNew, timeInWords, addressLine, mapEmbed, mapLink } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

test('the home page takes the chosen pieces in their places, then the newest others', () => {
  const all = [{ slug: 'new' }, { slug: 'b', featured: true, homePlace: 1 }, { slug: 'old' }, { slug: 'a', featured: true, homePlace: -2 }, { slug: 'older' }, { slug: 'oldest' }]
  assert.deepEqual(homePieces(all).map(({ slug }) => slug), ['a', 'b', 'new', 'old', 'older'])
  assert.deepEqual(homePieces([]), [])
})

test('new orders join the open list without a gap', () => {
  const page = (from, to, more = false) => ({ orders: Array.from({ length: from - to + 1 }, (_, index) => ({ id: from - index })), more, counts: { new: from } })
  const ids = ({ orders }) => orders.map(({ id }) => id)
  assert.deepEqual(ids(withNew(page(3, 1), page(5, 1))), [5, 4, 3, 2, 1])
  assert.equal(withNew(page(3, 1), page(5, 1)).counts.new, 5)
  assert.deepEqual(ids(withNew({ orders: [], more: false, counts: {} }, page(1, 1))), [1])
  // 25 came in at once: the first page reaches down to 9, so the list starts again and "Show more" brings the rest.
  const again = withNew(page(3, 1), page(28, 9, true))
  assert.deepEqual([ids(again).at(-1), again.more], [9, true])
})

test('times on the Ethiopian clock', () => {
  for (const [time, words] of [[8.5, 'ከጠዋቱ 2:30'], [13, 'ከቀኑ 7:00'], [18, 'ከምሽቱ 12:00'], [0.25, 'ከሌሊቱ 6:15']]) assert.equal(timeInWords(time).am, words)
})

test('the address leaves empty parts out, and the map goes to the exact place', () => {
  const shop = { address: { area: { en: 'Area', am: 'አካባቢ' }, landmark: { en: '', am: '' }, city: { en: 'City', am: '' } }, mapQuery: '' }
  assert.deepEqual([addressLine(shop, 'en'), addressLine(shop, 'am')], ['Area, City', 'አካባቢ፣ City'])
  assert.match(mapLink(shop), /query=Area%2C%20City$/)
  assert.ok(!mapEmbed(shop).includes('z='))
  assert.match(mapEmbed({ ...shop, mapQuery: '9.01, 38.76' }), /q=9\.01%2C%2038\.76&z=17&/)
})

test('migration 0008 keeps every order and gives old home pieces their places', () => {
  const folder = join(root, 'migrations')
  const files = readdirSync(folder).sort()
  const run = (name) => db.exec(readFileSync(join(folder, name), 'utf8'))
  const db = new DatabaseSync(':memory:')
  files.filter((name) => name < '0008').forEach(run)
  db.exec(`INSERT INTO files (id, key, type) VALUES (1, 'x', 'photo');
    INSERT INTO rooms (id, slug, name_en, name_am, cover_id) VALUES (1, 'r', 'R', '', 1);
    INSERT INTO products (id, slug, room_id, name_en, name_am, featured, status, sort) VALUES (1, 'a', 1, 'A', '', 1, 'published', 2), (2, 'b', 1, 'B', '', 1, 'published', 1), (3, 'c', 1, 'C', '', 1, 'draft', 0);
    INSERT INTO inquiries (id, name, phone, lang, note, photo_key) VALUES (3, 'Three', '1', 'am', 'my note', 'k'), (7, 'Seven', '2', 'en', '', NULL);`)
  const orders = () => db.prepare('SELECT * FROM inquiries ORDER BY id').all()
  const indexes = () => db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'inquiries' AND sql IS NOT NULL ORDER BY name").all()
  const [before, had] = [orders(), indexes()]
  files.filter((name) => name >= '0008').forEach(run)
  // Later migrations added columns; an old order is never spam.
  assert.deepEqual(orders().map((row) => ({ ...row })), before.map((row) => ({ ...row, spam: 0, checked: 1, item: '' })))
  assert.deepEqual(indexes(), had)
  assert.deepEqual(db.prepare('SELECT slug, home_place, shown_at IS NOT NULL AS shown FROM products ORDER BY id').all().map((row) => ({ ...row })), [{ slug: 'a', home_place: 1, shown: 1 }, { slug: 'b', home_place: 0, shown: 1 }, { slug: 'c', home_place: null, shown: 0 }])
  db.exec("DELETE FROM inquiries WHERE id = 7; INSERT INTO inquiries (name, phone, lang) VALUES ('Eight', '3', 'en')")
  assert.equal(orders().at(-1).id, 8)
})
