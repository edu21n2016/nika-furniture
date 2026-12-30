// Fills the database on this computer with the first furniture of src/data/mock.ts.
// Run with: npm run db:local   It never touches the online database, and rows that exist are kept.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { firstContent, mock, root } from './first-content.mjs'

/** Folder of another local database, used by the tests. */
const place = process.argv[2] ? ['--persist-to', process.argv[2]] : []

const file = join(process.argv[2] ?? join(root, '.wrangler'), 'seed.sql')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, firstContent)
const wrangler = (...args) => execFileSync(join(root, 'node_modules/.bin/wrangler'), args, { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CI: '1' } })
wrangler('d1', 'migrations', 'apply', 'anika', '--local', ...place)
wrangler('d1', 'execute', 'anika', '--local', '--yes', '--file', file, ...place)
console.log(`✓ local database ready: ${mock.products.length} pieces, ${mock.rooms.length} rooms, ${mock.videos.length} videos`)
