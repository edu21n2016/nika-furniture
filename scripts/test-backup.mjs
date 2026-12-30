// Makes a copy of a filled database and puts it back into an empty one.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const place = mkdtempSync(join(tmpdir(), 'anika-backup-'))
const env = { ...process.env, CI: '1' }
after(() => rmSync(place, { recursive: true, force: true }))

const config = join(place, 'wrangler.jsonc')
// Without the id of the online database, so the tests can never reach it.
writeFileSync(config, readFileSync(join(root, 'wrangler.jsonc'), 'utf8').replace(/"database_id": "[^"]+"/, '"database_id": "00000000-0000-0000-0000-000000000000"'))
const folder = join(place, 'backups')
/** Where wrangler keeps the database that belongs to this configuration. */
const state = join(place, '.wrangler/state')
const sql = (persist, ...args) => JSON.parse(execFileSync(join(root, 'node_modules/.bin/wrangler'), ['d1', 'execute', 'anika', '--local', '--json', '--yes', '--persist-to', persist, ...args], { cwd: root, env, stdio: 'pipe' }))
const backup = (...args) => spawnSync('node', [join(root, 'scripts/backup.mjs'), '--config', config, '--folder', folder, ...args], { cwd: root, env, encoding: 'utf8' })

test('a copy can be put back, with orders and Amharic', () => {
  execFileSync('node', [join(root, 'scripts/seed-local.mjs'), state], { cwd: root, env, stdio: 'pipe' })
  sql(state, '--command', "INSERT INTO inquiries (name, phone, lang, message) VALUES ('አበበ', '0911000000', 'am', 'It''s; for\nmy home')")

  const { status, stdout, stderr } = backup('--local')
  assert.equal(status, 0, stderr)
  assert.match(stdout, /14 pieces, 14 videos, 1 orders/)
  const [file] = readdirSync(folder)
  assert.equal(statSync(join(folder, file)).mode & 0o777, 0o600)

  const fresh = join(place, 'fresh')
  sql(fresh, '--file', join(folder, file))
  const all = 'SELECT name, phone, message FROM inquiries; SELECT * FROM products ORDER BY id; SELECT * FROM product_photos ORDER BY product_id, sort; SELECT * FROM settings'
  const rows = (persist) => sql(persist, '--command', all).map(({ results }) => results)
  assert.deepEqual(rows(fresh), rows(state))
})

test('without an online database it says so and saves nothing', () => {
  const before = existsSync(folder) ? readdirSync(folder).length : 0
  const { status, stderr } = backup()
  assert.equal(status, 1)
  assert.match(stderr, /no online database yet/)
  assert.equal(existsSync(folder) ? readdirSync(folder).length : 0, before)
})
