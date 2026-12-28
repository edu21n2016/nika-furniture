import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The Worker with the database, started with `npm run dev:api`.
  server: { proxy: { '/api': 'http://127.0.0.1:8787', '/files': 'http://127.0.0.1:8787' } },
})
