import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `SINGLE=1 npm run build` → one self-contained index.html (handy for quick sharing/preview)
export default defineConfig({
  plugins: [react(), tailwindcss(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  // In dev, /api/... is forwarded to the backend (npm run dev inside /backend, port 4000)
  server: { proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
})
