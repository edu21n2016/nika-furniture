import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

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
  server: { proxy: { '^/(api|files)/': { target: 'http://127.0.0.1:8787' } } },
})
