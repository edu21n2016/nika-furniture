// npm run dev: the website, the admin, the server and the local database together, on http://localhost:5173
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localAi } from './local-ai.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const bin = (name) => join(root, 'node_modules/.bin', name)
const API = 'http://127.0.0.1:8787/api/settings'
/** 200, 404 while the database is still empty, or 0 when nothing runs there. */
const answers = () => fetch(API).then((answer) => (answer.ok || answer.status === 404 ? answer.status : 0), () => 0)
const fillDatabase = () => spawnSync('node', [join(root, 'scripts/seed-local.mjs')], { cwd: root, stdio: 'inherit' })

if (process.argv.some((word) => word.startsWith('--host'))) {
  console.error('The admin has no login on this computer, so it must not be open to the Wi-Fi. To see the website on a phone, with the first furniture: npm run dev:sample -- --host')
  process.exit(1)
}

let server
let ai
// A server that already runs in another terminal is used as it is.
if (!(await answers())) {
  // Only the first time: later it would bring back first pieces that were deleted in the admin.
  if (!existsSync(join(root, '.wrangler/state/v3/d1'))) fillDatabase()
  // New tables that came with an update. Tables that exist stay as they are.
  else spawnSync(bin('wrangler'), ['d1', 'migrations', 'apply', 'anika', '--local'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CI: '1' } })
  // The server wants this folder, also before the first `npm run build`.
  mkdirSync(join(root, 'dist'), { recursive: true })
  console.log('Starting the server and the database…')
  ai = await localAi(bin('wrangler'))
  if (!ai.vars.length) console.log('The admin cannot translate: this computer is not logged in to Cloudflare (npx wrangler login), or has no internet.')
  server = spawn(bin('wrangler'), ['dev', '--port', '8787', ...ai.vars], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
  for (let i = 0; i < 80 && server.exitCode === null && !(await answers()); i += 1) await new Promise((done) => setTimeout(done, 250))
  // Stopped in the middle of the first time: there are tables, but no furniture.
  if ((await answers()) === 404) fillDatabase()
  if (!(await answers())) console.error('✗ The server did not answer. To see why, run: npm run dev:api')
}

console.log('Website: http://localhost:5173   Admin: http://localhost:5173/admin   Stop: Ctrl + C')
const site = spawn(bin('vite'), process.argv.slice(2), { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_API_URL: '/api' } })
const stop = () => {
  site.kill()
  server?.kill()
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
site.on('exit', (code) => {
  server?.kill()
  ai?.stop()
  process.exitCode = code ?? 0
})
