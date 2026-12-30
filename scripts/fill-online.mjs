// Fills the online database for the first time. Run it once, before the website opens.
//   npm run db:online -- --try   practice: the same steps in a throwaway database on this computer
//   npm run db:online -- --real  the online database
// It stops when the database already has content, so it never mixes with what the shop added.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { firstContent, mock, root, site } from './first-content.mjs'

// The tests give their own folder for the practice database, and their own wrangler.jsonc.
const { values } = parseArgs({ options: { try: { type: 'boolean' }, real: { type: 'boolean' }, folder: { type: 'string' }, config: { type: 'string', default: join(root, 'wrangler.jsonc') } } })
const temp = mkdtempSync(join(tmpdir(), 'anika-fill-'))
const target = values.try ? ['--local', '--persist-to', values.folder ?? temp] : ['--remote']

const wrangler = (...args) => execFileSync(join(root, 'node_modules/.bin/wrangler'), ['d1', ...args, ...target, '--config', values.config], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, CI: '1', WRANGLER_HIDE_BANNER: 'true' } })
const ask = (sql) => JSON.parse(wrangler('execute', 'anika', '--json', '--command', sql))[0].results[0]

function fill() {
  // Never online by mistake: npm swallows an option when the -- before it is forgotten.
  if (Boolean(values.try) === Boolean(values.real)) throw new Error('Say which one. To practice: npm run db:online -- --try   For the online database: npm run db:online -- --real')
  if (!values.try && readFileSync(values.config, 'utf8').includes('"database_id": "00000000-0000-0000-0000-000000000000"'))
    throw new Error('There is no online database yet. Create it on Cloudflare and put its id in wrangler.jsonc. To practice: npm run db:online -- --try')

  // These photos and films are served by the website itself, so they must be in public/.
  const files = [...new Set(firstContent.match(/'\/media\/[^']+'/g))].map((key) => key.slice(1, -1))
  const missing = files.filter((key) => !existsSync(join(root, 'public', key)))
  if (missing.length) throw new Error(`These files are missing in public/: ${missing.join(', ')}`)

  const filled = () => ask('SELECT (SELECT count(*) FROM rooms) + (SELECT count(*) FROM products) + (SELECT count(*) FROM videos) + (SELECT count(*) FROM settings) AS n').n
  // Looked at first, so a database in use is not touched at all.
  if (ask("SELECT count(*) AS n FROM sqlite_master WHERE name = 'settings'").n && filled()) throw new Error('The database already has content. Nothing was changed.')

  console.log('1. Making the tables')
  wrangler('migrations', 'apply', 'anika')

  console.log('2. Putting in the furniture')
  const file = join(temp, 'first.sql')
  writeFileSync(file, firstContent)
  wrangler('execute', 'anika', '--yes', '--file', file)

  console.log('3. Checking')
  const got = ask(`SELECT (SELECT count(*) FROM products WHERE status = 'published' AND shown_at IS NOT NULL) AS pieces, (SELECT count(*) FROM rooms) AS rooms,
    (SELECT count(*) FROM videos WHERE status = 'published' AND shown_at IS NOT NULL) AS videos, (SELECT count(*) FROM hero_slides) AS slides,
    (SELECT count(*) FROM product_photos) AS photos, (SELECT count(*) FROM settings) AS settings`)
  const want = { pieces: mock.products.length, rooms: mock.rooms.length, videos: mock.videos.length, slides: mock.heroSlides.length, photos: mock.products.flatMap((item) => item.photos).length, settings: 1 }
  for (const [name, count] of Object.entries(want)) if (got[name] !== count) throw new Error(`Expected ${count} ${name}, but the database has ${got[name]}.`)

  console.log(`✓ ${values.try ? 'Practice worked. Nothing went online' : 'The online database is ready'}: ${got.pieces} pieces, ${got.rooms} rooms, ${got.videos} videos, ${got.slides} home photos`)
  if (/^0*$/.test(site.phone.display)) console.log(`! The phone number is still ${site.phone.display}. Put the real one in src/config/site.ts before the first fill, or in the admin after it.`)
}

try {
  fill()
} catch (error) {
  console.error(`✗ ${error.message}`)
  process.exitCode = 1
} finally {
  rmSync(temp, { recursive: true, force: true })
}
