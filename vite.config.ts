import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Shared links show a photo only with its full address: ours from wrangler.jsonc, or the one Vercel gives.
const { VERCEL_PROJECT_PRODUCTION_URL: onVercel } = process.env
process.env.VITE_SITE_URL ??= onVercel ? `https://${onVercel}` : (/"SITE_URL": "([^"]+)"/.exec(readFileSync('wrangler.jsonc', 'utf8'))?.[1] ?? '')

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // sw.ts is the helper that sends waiting orders. The browser needs it at a fixed address.
      input: { index: 'index.html', sw: 'src/sw.ts' },
      output: { entryFileNames: ({ name }) => (name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') },
    },
  },
  // The Worker with the database, started with `npm run dev:api`.
  server: {
    // Private files that the browser must never get, also not on this computer: settings, copies of the database, the database itself.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '.dev.vars*', '**/backups/**', '**/.wrangler/**'] },
    proxy: { '^/(api|files)/': { target: 'http://127.0.0.1:8787' } },
  },
})
