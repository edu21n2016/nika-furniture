import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { am } from './src/i18n/am'
import { en } from './src/i18n/en'

// Shared links show a photo only with its full address: ours from wrangler.jsonc, or the one Vercel gives.
const { VERCEL_PROJECT_PRODUCTION_URL: onVercel } = process.env
process.env.VITE_SITE_URL ??= onVercel ? `https://${onVercel}` : (/"SITE_URL": "([^"]+)"/.exec(readFileSync('wrangler.jsonc', 'utf8'))?.[1] ?? '')

/** The addresses of each page that is downloaded only when it is opened (App.tsx). */
const PAGES: Record<string, string> = { Showroom: '^/showroom/?$', Product: '^/showroom/.', Videos: '^/videos', About: '^/about', Contact: '^/contact' }

/**
 * Fills index.html: the words of the first look in both languages, and the files of each page, so a slow
 * phone asks for them at once and not only after the main code has arrived.
 */
const firstLook = (): Plugin => ({
  name: 'first-look',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle = {} }) {
      const word = (from: object, path: string) => {
        const text = path.split('.').reduce<unknown>((part, key) => (part as Record<string, unknown>)?.[key], from)
        if (typeof text !== 'string') throw new Error(`index.html asks for "${path}", which is not in src/i18n`)
        return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
      }
      const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
      const main = chunks.find((chunk) => chunk.name === 'index' && chunk.isEntry)
      const withImports = (name: string, found = new Set<string>()) => {
        if (name === main?.fileName || found.has(name)) return found
        found.add(name)
        chunks.find((chunk) => chunk.fileName === name)?.imports.forEach((other) => withImports(other, found))
        return found
      }
      const files = Object.entries(PAGES).flatMap(([page, address]) => {
        const chunk = chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith(`/src/pages/${page}.tsx`))
        return chunk ? [[address, [...withImports(chunk.fileName)].map((name) => `/${name}`)]] : []
      })
      // Without a database the furniture is a file too.
      const sample = process.env.VITE_SAMPLE === 'yes' && chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith('/src/data/mock.ts'))
      if (sample) files.push(['^/(?!admin)', [`/${sample.fileName}`]])
      return html.replace(/>\{\{([\w.]+)\}\}</g, (_, path) => ` data-am="${word(am, path)}">${word(en, path)}<`).replace("'%PAGE_FILES%'", JSON.stringify(files))
    },
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), firstLook()],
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
