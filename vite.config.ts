import { readFileSync } from 'node:fs'
import { build as bundle } from 'esbuild'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { am } from './src/i18n/am'
import { en } from './src/i18n/en'

// Shared links show a photo only with its full address: ours from wrangler.jsonc, or the one Vercel gives.
const settings = readFileSync('wrangler.jsonc', 'utf8')
const { VERCEL_PROJECT_PRODUCTION_URL: onVercel } = process.env
process.env.VITE_SITE_URL ??= onVercel ? `https://${onVercel}` : (/"SITE_URL": "([^"]+)"/.exec(settings)?.[1] ?? '')
// The public key of the robot check on the order form.
process.env.VITE_TURNSTILE_KEY ??= /"TURNSTILE_KEY": "([^"]*)"/.exec(settings)?.[1] ?? ''

/** The addresses of each page that is downloaded only when it is opened (App.tsx). */
const PAGES: Record<string, string> = { Showroom: '^/showroom/?$', Product: '^/showroom/.', Videos: '^/videos', About: '^/about', Contact: '^/contact' }

/**
 * Fills index.html: the words of the first look in both languages, and the files of each page, so a slow
 * phone asks for them at once and not only after the main code has arrived.
 */
const firstLook = (): Plugin => ({
  name: 'first-look',
  /** For search engines and AI helpers. A page address outside these files would answer with the website itself, which they cannot read. */
  generateBundle() {
    const site = process.env.VITE_SITE_URL ?? ''
    const pages = { '': en.meta.home, showroom: en.meta.showroom, videos: en.meta.videos, about: en.meta.about, contact: en.meta.contact }
    const urls = Object.keys(pages).map((page) => `${site}/${page}`)
    const file = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
    file('robots.txt', `User-agent: *\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${site}/sitemap.xml\n`)
    file('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`)
    file('llms.txt', `# ANIKA Furniture & Wood Work\n\n> ${en.meta.description}\n\nThe website is in English and Amharic (add ?lang=am to an address).\n\n## Pages\n\n${Object.values(pages).map((name, index) => `- [${name}](${urls[index]})`).join('\n')}\n`)
  },
  transformIndexHtml: {
    order: 'post',
    async handler(html, { bundle: files = {} }) {
      const font = Object.keys(files).find((name) => /archivo-.*woff2$/.test(name))
      if (font) html = html.replace('</title>', `</title>\n    <link rel="preload" as="font" type="font/woff2" href="/${font}" crossorigin />`)
      const { outputFiles } = await bundle({ entryPoints: ['src/intro.ts'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020', charset: 'utf8', define: { TAGLINE: JSON.stringify({ en: en.intro.tagline, am: am.intro.tagline }) } })
      const opening = outputFiles[0].text
      const word = (from: object, path: string) => {
        const text = path.split('.').reduce<unknown>((part, key) => (part as Record<string, unknown>)?.[key], from)
        if (typeof text !== 'string') throw new Error(`index.html asks for "${path}", which is not in src/i18n`)
        return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
      }
      const chunks = Object.values(files).filter((file) => file.type === 'chunk')
      const main = chunks.find((chunk) => chunk.name === 'index' && chunk.isEntry)
      const withImports = (name: string, found = new Set<string>()) => {
        if (name === main?.fileName || found.has(name)) return found
        found.add(name)
        chunks.find((chunk) => chunk.fileName === name)?.imports.forEach((other) => withImports(other, found))
        return found
      }
      const pageFiles = Object.entries(PAGES).flatMap(([page, address]) => {
        const chunk = chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith(`/src/pages/${page}.tsx`))
        return chunk ? [[address, [...withImports(chunk.fileName)].map((name) => `/${name}`)]] : []
      })
      // Without a database the furniture is a file too.
      const sample = process.env.VITE_SAMPLE === 'yes' && chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith('/src/data/mock.ts'))
      if (sample) pageFiles.push(['^/(?!admin)', [`/${sample.fileName}`]])
      return html.replace(/>\{\{([\w.]+)\}\}</g, (_, path) => ` data-am="${word(am, path)}">${word(en, path)}<`).replace("'%PAGE_FILES%'", JSON.stringify(pageFiles)).replace('/*OPENING*/', () => opening.trim())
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
