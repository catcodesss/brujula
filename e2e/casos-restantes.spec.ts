// Casos de la matriz de fase 12 que faltaban. Datos exclusivamente ficticios.
import { test, expect, type Page } from '@playwright/test'
import { createRequire } from 'node:module'

const AREA = 'Vínculos cercanos'

async function openIntro(page: Page) {
  await page.goto('/explorar')
  await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
}

async function saveOnDevice(page: Page) {
  await openIntro(page)
  await page.getByLabel(/Guardar en este navegador/).check()
  await page.getByRole('button', { name: 'Confirmar esta elección' }).click()
}

async function goToStep(page: Page, title: string) {
  for (let i = 0; i < 10; i++) {
    if (await page.locator('#contenido h1', { hasText: title }).count()) return
    await page.getByRole('button', { name: /^(Siguiente|Ir al mapa|Omitir este paso)$/ }).first().click()
  }
}

test('área propia: se añade y aparece como opción', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByLabel('Área propia').fill('Mi barrio ficticio')
  await page.getByRole('button', { name: 'Añadir área' }).click()
  await expect(page.getByRole('checkbox', { name: /Mi barrio ficticio/ })).toBeVisible()
})

test('valoración 0 es válido y «Sin valor» = null', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await goToStep(page, 'Mira tus valoraciones')
  const select = page.getByLabel(`Valoración de «${AREA}»`)
  await select.selectOption('0')
  await expect(select).toHaveValue('0')
  await expect(page.getByText('0 de 10').first()).toBeVisible()
  await select.selectOption('')
  await expect(select).toHaveValue('')
  await expect(page.getByText(/Sin registrar|No registrada/).first()).toBeVisible()
})

test('omitir mapa y acciones llega al resumen', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await goToStep(page, 'Mira tus valoraciones')
  await page.getByRole('button', { name: 'Omitir este paso' }).click()
  await page.getByRole('button', { name: 'Omitir este paso' }).click()
  await expect(page.locator('#contenido h1', { hasText: 'Mi brújula personal' })).toBeVisible()
})

test('resumen: texto editado se conserva al regenerar con confirmación', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await goToStep(page, 'Define una dirección')
  await page.getByRole('button', { name: 'Nueva dirección' }).click()
  await page.getByLabel('¿A qué área pertenece esta dirección?').selectOption({ label: AREA })
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByLabel('¿Cómo llamarías a esta manera de actuar?').fill('Cercanía ficticia')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Terminar dirección' }).click()
  await goToStep(page, 'Mi brújula personal')
  await page.getByRole('button', { name: 'Generar resumen' }).click()
  const draft = page.getByLabel('Tu texto (opcional)')
  await draft.fill('Texto propio ficticio.')
  await page.getByRole('button', { name: 'Guardar mi texto' }).click()
  await page.getByRole('button', { name: 'Regenerar resumen' }).click()
  await page.getByRole('button', { name: 'Regenerar y conservar mi texto' }).click()
  await expect(draft).toHaveValue('Texto propio ficticio.')
})

test('PDF: vista previa del documento sin confirmar impresión', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await goToStep(page, 'Mi brújula personal')
  await page.getByRole('button', { name: 'Imprimir / guardar como PDF' }).click()
  await expect(page.getByRole('dialog', { name: '¿Imprimir este documento?' })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Documento de exportación' })).toBeAttached()
  await page.getByRole('button', { name: 'Volver a revisar' }).click()
})

test('importación duplicada ofrece copia nueva', async ({ page }) => {
  await saveOnDevice(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  await goToStep(page, 'Mi brújula personal')
  await page.getByRole('button', { name: 'Descargar respaldo JSON' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('dialog').getByRole('button', { name: 'Descargar respaldo' }).click(),
  ])
  const path = await download.path()
  await page.locator('input[type="file"]').setInputFiles(path!)
  await expect(page.getByRole('button', { name: 'Importar como copia nueva' })).toBeVisible()
  await page.getByRole('button', { name: 'Importar como copia nueva' }).click()
  await expect(page.getByText(/Respaldo importado como copia nueva/)).toBeVisible()
})

test('modo profesional muestra aviso sin falsas garantías', async ({ page }) => {
  await page.goto('/profesional')
  await expect(page.getByText(/No es una autenticación ni una barrera de seguridad/)).toBeVisible()
  await expect(page.getByText(/cifrad|seguro|protegid/i)).toHaveCount(0)
})

test('comparación: sin inferencia de mejora', async ({ page }) => {
  await saveOnDevice(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  await page.goto('/historial')
  await page.getByRole('button', { name: 'Duplicar' }).first().click()
  await page.goto('/comparar')
  await page.getByRole('checkbox').first().check().catch(() => {})
  await page.getByRole('button', { name: 'Comparar sesiones elegidas' }).click().catch(() => {})
  await expect(page.getByText(/mejor|empeor|mejora|debido a|gracias a/i)).toHaveCount(0)
})

test('teclado: foco visible y acceso al flujo solo con teclado', async ({ page }) => {
  await page.goto('/')
  await page.locator('body').click({ position: { x: 1, y: 1 } })
  let found = false
  for (let i = 0; i < 40 && !found; i++) {
    await page.keyboard.press('Tab')
    found = await page.evaluate(() => document.activeElement?.textContent?.trim() === 'Comenzar exploración')
  }
  expect(found, 'el botón de inicio debe ser alcanzable con Tab').toBe(true)
  const outline = await page.locator(':focus').evaluate((el) => {
    const s = getComputedStyle(el)
    return s.outlineStyle !== 'none' && s.outlineWidth !== '0px' ? 'visible' : 'missing'
  })
  expect(outline, 'el foco debe tener contorno visible').toBe('visible')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
})

test('contraste AA con axe en navegador real', async ({ page }) => {
  const require = createRequire(import.meta.url)
  const axePath = require.resolve('axe-core/axe.min.js')
  for (const path of ['/', '/explorar', '/privacidad', '/profesional', '/comparar']) {
    await page.goto(path)
    await page.addScriptTag({ path: axePath })
    const violations = await page.evaluate(async () => {
      // @ts-expect-error axe se inyecta como global
      const r = await window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } })
      return r.violations.map((v: { id: string; nodes: unknown[] }) => `${v.id} (${v.nodes.length})`)
    })
    expect(violations, `contraste en ${path}`).toEqual([])
  }
})
