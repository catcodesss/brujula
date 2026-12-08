// Auditoría estática del código fuente (Fase 11). No sustituye una auditoría de red real:
// comprueba que no se añaden orígenes externos, ejecución dinámica ni registros de datos.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..', '..')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })
}

// Archivos de producción: sin pruebas ni documentación.
function productionFiles(): string[] {
  const src = walk(join(ROOT, 'src')).filter((f) => /\.(ts|tsx|css|js)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f))
  const publicFiles = walk(join(ROOT, 'public')).filter((f) => /\.(json|webmanifest|svg|txt)$|_headers$|_redirects$/.test(f))
  return [...src, ...publicFiles, join(ROOT, 'index.html')]
}

function linesWithPattern(pattern: RegExp, allow: RegExp[] = []) {
  const hits: string[] = []
  for (const file of productionFiles()) {
    const text = readFileSync(file, 'utf8')
    text.split(/\r?\n/).forEach((line, index) => {
      if (!pattern.test(line)) return
      if (allow.some((rule) => rule.test(line))) return
      hits.push(`${relative(ROOT, file).split(sep).join('/')}:${index + 1}`)
    })
  }
  return hits
}

describe('auditoría de red (estática)', () => {
  it('no hay URLs externas en el código de producción salvo espacios de nombres SVG', () => {
    const hits = linesWithPattern(/https?:\/\//, [/http:\/\/www\.w3\.org\/2000\/svg/, /xmlns=/, /Content-Security-Policy/])
    expect(hits).toEqual([])
  })

  it('no se cargan fuentes, CDN ni hojas de estilo remotas', () => {
    const hits = linesWithPattern(/@import\s+url\(|fonts\.googleapis|cdn\.|unpkg|jsdelivr/)
    expect(hits).toEqual([])
  })
})

describe('auditoría de ejecución dinámica y HTML crudo', () => {
  it('no usa eval ni new Function', () => {
    expect(linesWithPattern(/\beval\s*\(|new\s+Function\s*\(/)).toEqual([])
  })

  it('no inserta HTML crudo', () => {
    expect(linesWithPattern(/dangerouslySetInnerHTML|\.innerHTML\s*=|insertAdjacentHTML|document\.write/)).toEqual([])
  })
})

describe('auditoría de registros', () => {
  it('no escribe en consola desde el código de producción', () => {
    expect(linesWithPattern(/\bconsole\.(log|info|debug|warn|error)\s*\(/)).toEqual([])
  })
})
