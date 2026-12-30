// Fills the database on this computer with the sample furniture of src/data/mock.ts.
// Run with: npm run db:local   It never touches the online database, and rows that exist are kept.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
/** Folder of another local database, used by the tests. */
const place = process.argv[2] ? ['--persist-to', process.argv[2]] : []

const entry = `export * as mock from './data/mock'; export { site } from './config/site';`
const { outputFiles } = await build({ stdin: { contents: entry, resolveDir: join(root, 'src'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false })
const { mock, site } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

/** Ready-made SQL, so it is not quoted like a text. */
class Sql { constructor(text) { this.text = text } }
const value = (item) => {
  if (item === undefined || item === null) return 'NULL'
  if (item instanceof Sql) return item.text
  if (typeof item === 'boolean') return item ? '1' : '0'
  if (typeof item === 'number') return String(item)
  return `'${item.replaceAll("'", "''")}'`
}
const lines = []
const insert = (table, row) => lines.push(`INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(value).join(', ')}) ON CONFLICT DO NOTHING;`)
const both = (name, text) => ({ [`${name}_en`]: text.en, [`${name}_am`]: text.am })
const idOf = (table, column, text) => (text ? new Sql(`(SELECT id FROM ${table} WHERE ${column} = ${value(text)})`) : null)

const photo = (item) => {
  if (!item) return null
  insert('files', { key: item.src, key_sm: item.srcSm, type: 'photo', width: item.width, height: item.height, plain: item.plain ?? false })
  return idOf('files', 'key', item.src)
}
const film = (src, width, height) => {
  if (!src) return null
  insert('files', { key: src, type: 'film', width, height })
  return idOf('files', 'key', src)
}

// Films first: only the videos know the size of a film, and a file is written once.
mock.videos.forEach((item) => film(item.src, item.width, item.height))
mock.rooms.forEach((room, sort) =>
  insert('rooms', { slug: room.slug, ...both('name', room.name), ...both('tagline', room.tagline), cover_id: photo(room.cover), top_id: photo(room.top?.photo), top_focus: room.top?.focus, tv_id: photo(room.tv), sort }),
)
mock.products.forEach((item, sort) => {
  insert('products', {
    slug: item.slug,
    room_id: idOf('rooms', 'slug', item.room),
    ...both('name', item.name),
    ...both('summary', item.summary),
    ...both('description', item.description),
    ...both('material', item.material),
    ...both('dimensions', item.dimensions),
    ...both('finish', item.finish),
    other_names: item.otherNames ?? '',
    price_birr: item.priceBirr,
    offer_percent: item.offer?.percent,
    tag: item.tag,
    featured: Boolean(item.featured),
    home_place: item.featured ? mock.products.filter((other) => other.featured).indexOf(item) : null,
    made_to_order: Boolean(item.madeToOrder),
    film_id: film(item.video?.src),
    status: 'published',
    shown_at: '2026-01-01T00:00:00Z',
    sort,
  })
  item.photos.forEach((entry, place) => insert('product_photos', { product_id: idOf('products', 'slug', item.slug), file_id: photo(entry), sort: place }))
})
mock.videos.forEach((item, sort) =>
  insert('videos', {
    id: item.id,
    ...both('title', item.title),
    ...both('caption', item.caption),
    kind: item.kind,
    film_id: film(item.src, item.width, item.height),
    poster_id: photo(item.poster),
    duration: item.duration,
    product_id: idOf('products', 'slug', item.productSlug),
    status: 'published',
    shown_at: '2026-01-01T00:00:00Z',
    sort,
  }),
)
mock.heroSlides.forEach((item, sort) => insert('hero_slides', { id: item.id, photo_id: photo(item.photo), ...both('title', item.title), ...both('lead', item.lead), sort }))
insert('settings', {
  id: 1,
  phone: site.phone.display,
  phone_tel: site.phone.tel,
  whatsapp: site.whatsapp,
  telegram: site.telegram,
  email: site.email,
  ...site.socials,
  ...both('address', site.address),
  map_query: site.mapQuery,
  ...both('hours', site.hours),
  open_days: site.openTimes.days.join(','),
  open_from: site.openTimes.from,
  open_to: site.openTimes.to,
  ...both('open_label', site.openTimes.fromLabel),
})

const file = join(process.argv[2] ?? join(root, '.wrangler'), 'seed.sql')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, lines.join('\n'))
const wrangler = (...args) => execFileSync(join(root, 'node_modules/.bin/wrangler'), args, { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CI: '1' } })
wrangler('d1', 'migrations', 'apply', 'anika', '--local', ...place)
wrangler('d1', 'execute', 'anika', '--local', '--yes', '--file', file, ...place)
console.log(`✓ local database ready: ${mock.products.length} pieces, ${mock.rooms.length} rooms, ${mock.videos.length} videos`)
