// Content checks — run with: npm run check:content
//
// Catches the mistakes that make a showroom look unfinished: missing Amharic text,
// products pointing at rooms or photos that do not exist, shop wording in a
// showroom build, and the brand name spelled two ways.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'src')
let failures = 0
const check = (name, fn) => {
  try {
    fn()
  } catch (error) {
    failures += 1
    console.error(`✗ ${name}\n  ${error.message.split('\n')[0]}`)
  }
}

// Bundle the TypeScript data + dictionaries so they can be inspected here.
const entry = `export * as mock from './data/mock'; export { en } from './i18n/en'; export { am } from './i18n/am';`
const { outputFiles } = await build({ stdin: { contents: entry, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false })
const { mock, en, am } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

// 1. Amharic dictionary mirrors English, with no empty strings.
const walk = (a, b, path = '') => {
  for (const key of Object.keys(a)) {
    const here = path ? `${path}.${key}` : key
    assert.ok(key in b, `am is missing "${here}"`)
    if (typeof a[key] === 'object') walk(a[key], b[key], here)
    else if (typeof a[key] === 'string') assert.ok(b[key].trim(), `am "${here}" is empty`)
    else assert.equal(typeof b[key], typeof a[key], `am "${here}" has the wrong type`)
  }
}
check('Amharic dictionary matches English', () => walk(en, am))

// 2. Every bilingual field in the data has both languages.
const localized = (value, path) => {
  if (value && typeof value === 'object' && 'en' in value && 'am' in value) {
    // Facts of a piece may be unknown, then in both languages.
    const unknown = /\.(material|dimensions|finish)$/.test(path) && !value.en && !value.am
    assert.ok(unknown || (value.en.trim() && value.am.trim()), `${path} is missing a language`)
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) localized(child, `${path}.${key}`)
  }
}
check('All data is bilingual', () => localized({ rooms: mock.rooms, products: mock.products, videos: mock.videos, heroSlides: mock.heroSlides }, 'data'))

// 3. References between records point at things that exist.
check('Data references are valid', () => {
  const rooms = new Set(mock.rooms.map((room) => room.slug))
  const slugs = mock.products.map((product) => product.slug)
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate product slug')
  for (const product of mock.products) {
    assert.ok(rooms.has(product.room), `${product.slug} uses unknown room "${product.room}"`)
    assert.ok(product.photos.length, `${product.slug} has no photos`)
  }
  for (const video of mock.videos) {
    if (video.productSlug) assert.ok(slugs.includes(video.productSlug), `video ${video.id} links to unknown product "${video.productSlug}"`)
  }
  for (const room of mock.rooms) assert.ok(mock.products.some((product) => product.room === room.slug), `room "${room.slug}" has no products`)
  for (const product of mock.products) {
    if (product.offer) assert.ok(product.offer.percent > 0 && product.offer.percent < 100, `${product.slug} has an invalid offer`)
  }
})

// 4. Every local photo the data uses exists in public/.
check('Photos exist', () => {
  const paths = JSON.stringify(mock).match(/"\/media\/[^"]+"/g) ?? []
  assert.ok(paths.some((path) => path.endsWith('.mp4"')), 'no demo videos referenced')
  for (const path of new Set(paths)) assert.ok(existsSync(join(root, 'public', JSON.parse(path))), `missing file public${JSON.parse(path)}`)
})

// 5. Wording: a showroom, not an online shop (prices are fine, carts are not); one brand name.
const files = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]))
const sources = [...files(src).filter((file) => /\.(ts|tsx)$/.test(file)), join(root, 'index.html')]
check('No shop wording or misspelled brand', () => {
  for (const file of sources) {
    const text = readFileSync(file, 'utf8')
    for (const term of [/buy now/i, /add to cart/i, /checkout/i]) assert.ok(!term.test(text), `${file.replace(root, '')} contains "${term.source}"`)
    assert.ok(!/(?<![A\w])NIKA\b/.test(text), `${file.replace(root, '')} spells the brand "NIKA" — use "ANIKA"`)
  }
})

if (failures) {
  console.error(`\n${failures} content check(s) failed.`)
  process.exit(1)
}
console.log(`✓ content ok — ${mock.products.length} products, ${mock.rooms.length} rooms, ${mock.videos.length} videos, EN + AM`)
