import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The browser only ever talks to this dev server; /api is forwarded to the
// studio backend, so there is no CORS and the refresh cookie stays same-origin.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5300, strictPort: true, proxy: { '/api': 'http://localhost:4300' } },
})
