import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Rutas SPA: Vite sirve index.html para rutas desconocidas en dev y preview.
// Sin CDN, sin fuentes remotas, sin peticiones externas.
export default defineConfig({
  plugins: [react()],
  base: '/',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
})
