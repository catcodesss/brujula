import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Rutas SPA: Vite sirve index.html para rutas desconocidas en dev y preview.
// Sin CDN, sin fuentes remotas, sin peticiones externas.

const SW_TEMPLATE = resolve(import.meta.dirname, 'src/pwa/service-worker.template.js')
// Subruta de GitHub Pages (https://catcodesss.github.io/brujula/). Debe coincidir con el nombre del repositorio.
// En Vercel (variable VERCEL=1 durante el build) la app vive en la raíz del dominio.
const BASE = process.env.VERCEL ? '/' : '/brujula/'

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? listFiles(full) : [full]
  })
}

/**
 * Genera dist/sw.js al final del build. La lista de precache son los archivos reales del
 * build (shell y assets). Los ficheros de hosting (_headers, _redirects) y el propio sw.js
 * no se precachean. La versión es un hash del contenido: cambia si cambia cualquier archivo.
 */
function serviceWorkerPlugin(): Plugin {
  let outDir = resolve(import.meta.dirname, 'dist')
  return {
    name: 'brujula-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = listFiles(outDir)
        .map((full) => ({ full, rel: relative(outDir, full).split(sep).join('/') }))
        .filter(({ rel }) => rel !== 'sw.js' && !rel.startsWith('_') && !/(^|\/)\.|-source\.svg$/.test(rel))
        .map((file) => ({ ...file, url: BASE + file.rel }))
        .sort((a, b) => a.url.localeCompare(b.url))

      const hash = createHash('sha256')
      for (const file of files) {
        hash.update(file.url)
        hash.update(readFileSync(file.full))
      }
      const version = hash.digest('hex').slice(0, 12)

      const precache = files.map((file) => file.url)
      const source = readFileSync(SW_TEMPLATE, 'utf8')
        .replace('__VERSION__', version)
        .replace('__SHELL__', BASE + 'index.html')
        .replace('__PRECACHE__', JSON.stringify(precache))
      writeFileSync(join(outDir, 'sw.js'), source)
    },
  }
}

export default defineConfig({
  plugins: [react(), serviceWorkerPlugin()],
  base: BASE,
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
})
