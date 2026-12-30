// The first fill of the online database, practiced on a database on this computer.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const place = mkdtempSync(join(tmpdir(), 'anika-first-'))
after(() => rmSync(place, { recursive: true, force: true }))
const fill = (...args) => spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'fill-online.mjs'), ...args], { encoding: 'utf8' })

test('an empty database is filled once, never twice', () => {
  const first = fill('--try', '--folder', place)
  assert.equal(first.status, 0, first.stderr)
  assert.match(first.stdout, /14 pieces, 5 rooms, 14 videos/)
  const second = fill('--try', '--folder', place)
  assert.equal(second.status, 1)
  assert.match(second.stderr, /already has content/)
})

test('without an online database it stops', () => {
  // Never the real wrangler.jsonc: with the id of the online database in it, this test would fill that one.
  const config = join(place, 'wrangler.jsonc')
  writeFileSync(config, '{ "database_id": "00000000-0000-0000-0000-000000000000" }')
  const { status, stderr } = fill('--real', '--config', config)
  assert.equal(status, 1)
  assert.match(stderr, /no online database yet/)
})

test('without --try or --real it does nothing', () => {
  // As with `npm run db:online --try`, where npm keeps the word for itself.
  const config = join(place, 'wrangler.jsonc')
  writeFileSync(config, '{ "database_id": "made-up" }')
  const { status, stdout, stderr } = fill('--config', config)
  assert.equal(status, 1)
  assert.match(stderr, /Say which one/)
  assert.equal(stdout, '')
})
