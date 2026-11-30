import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Em desenvolvimento, chamadas para /api vão para o backend local.
    proxy: { '/api': 'http://localhost:3000' },
  },
})
