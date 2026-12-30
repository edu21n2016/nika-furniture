// Saves a copy of the database in backups/. Older copies stay.
// Run with: npm run backup              the online database
//           npm run backup -- --local   the one on this computer
// A copy holds names and phone numbers of customers: keep it private. backups/ never goes into git.
import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
// The tests use their own wrangler.jsonc and folder.
const { values } = parseArgs({ options: { local: { type: 'boolean' }, config: { type: 'string', default: join(root, 'wrangler.jsonc') }, folder: { type: 'string', default: join(root, 'backups') } } })

// `npm run backup --local`, without the extra --: npm keeps the word for itself.
if (process.env.npm_config_local) values.local = true

if (!values.local && readFileSync(values.config, 'utf8').includes('"database_id": "00000000-0000-0000-0000-000000000000"')) {
  console.error('There is no online database yet. For the one on this computer: npm run backup -- --local')
  process.exit(1)
}

mkdirSync(values.folder, { recursive: true, mode: 0o700 })
const time = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
const file = join(values.folder, `anika-${values.local ? 'local' : 'online'}-${time}.sql`)

try {
  execFileSync(join(root, 'node_modules/.bin/wrangler'), ['d1', 'export', 'anika', values.local ? '--local' : '--remote', '--skip-confirmation', '--output', file, '--config', values.config], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
  chmodSync(file, 0o600)
  // A copy that cannot be read back is no copy: put it into an empty database and count.
  const copy = new DatabaseSync(':memory:')
  copy.exec(`BEGIN; ${readFileSync(file, 'utf8')}; COMMIT;`)
  if (copy.prepare('PRAGMA foreign_key_check').all().length) throw new Error('some rows point to rows that are missing')
  const count = (table) => copy.prepare(`SELECT count(*) AS n FROM ${table}`).get().n
  if (!count('settings')) throw new Error('it is empty')
  console.log(`✓ ${file}\n  ${count('products')} pieces, ${count('videos')} videos, ${count('inquiries')} orders, ${count('files')} photos and films (only their names; the files themselves stay in the storage)`)
} catch (error) {
  rmSync(file, { force: true })
  console.error(`✗ No copy was saved: ${error.message}`)
  process.exit(1)
}
