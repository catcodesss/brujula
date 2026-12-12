// Matriz E2E de la fase 12. Datos exclusivamente ficticios.
import { test, expect, type Page } from '@playwright/test'

const AREA = 'Vínculos cercanos'

async function startExploration(page: Page) {
  await page.goto('/explorar')
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
}

async function openIntro(page: Page) {
  await page.goto('/explorar')
  await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
}

async function goNextUntilStep(page: Page, title: string) {
  for (let i = 0; i < 10; i++) {
    if (await page.getByRole('heading', { name: title }).count()) return
    await page.getByRole('button', { name: /^(Siguiente|Ir al mapa|Omitir este paso)$/ }).first().click()
  }
}

async function chooseSaveOnDevice(page: Page) {
  await page.getByLabel(/Guardar en este navegador/).check()
  await page.getByRole('button', { name: 'Confirmar esta elección' }).click()
}

test.describe('Fase 12 — matriz E2E', () => {
  test('flujo completo invitado llega al paso 7 sin registrar', async ({ page }) => {
    await startExploration(page)
    await expect(page.getByRole('heading', { name: 'Explora lo que te importa' })).toBeVisible()
    await goNextUntilStep(page, 'Mi brújula personal')
    await expect(page.locator('#contenido h1', { hasText: 'Mi brújula personal' })).toBeVisible()
    await expect(page.getByText(/Usando sin guardar/)).toBeVisible()
  })

  test('recarga temporal sin registro vuelve al inicio', async ({ page }) => {
    await startExploration(page)
    await page.getByRole('checkbox', { name: AREA }).check()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
    await page.getByRole('button', { name: 'Comenzar exploración' }).click()
    await expect(page.getByRole('checkbox', { name: AREA })).not.toBeChecked()
  })

  test('persistencia con consentimiento sobrevive a recarga y a abandonar y reabrir', async ({ page }) => {
    await openIntro(page)
    await chooseSaveOnDevice(page)
    await page.getByRole('button', { name: 'Comenzar exploración' }).click()
    await page.getByRole('checkbox', { name: AREA }).check()
    await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
    await expect(page.getByText('Sesión guardada en este navegador.')).toBeVisible()
    await page.goto('/')
    await page.goto('/historial')
    await page.getByRole('button', { name: 'Editar' }).first().click()
    await expect(page.getByRole('checkbox', { name: AREA })).toBeChecked()
  })

  test('borrado total en privacidad elimina lo guardado', async ({ page }) => {
    await openIntro(page)
    await chooseSaveOnDevice(page)
    await page.getByRole('button', { name: 'Comenzar exploración' }).click()
    await page.getByRole('checkbox', { name: AREA }).check()
    await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
    await page.goto('/privacidad')
    await page.getByRole('button', { name: 'Borrar todo lo guardado en este navegador' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Borrar todo' }).click()
    await page.goto('/explorar')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
    await page.getByRole('button', { name: 'Comenzar exploración' }).click()
    await expect(page.getByRole('checkbox', { name: AREA })).not.toBeChecked()
  })
})

test('importación inválida se rechaza con explicación', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await goNextUntilStep(page, 'Mi brújula personal')
  await page.locator('input[type="file"]').setInputFiles({
    name: 'respaldo-ficticio.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version": 999, "session": {}}'),
  })
  await expect(page.getByText(/No se importó nada/).first()).toBeVisible()
})

test('cambio de estado reversible con Deshacer en tarjetas', async ({ page }) => {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  const group = page.getByRole('group', { name: 'Estado de Escuchar' })
  await group.getByRole('button', { name: 'No estoy seguro' }).click()
  await expect(group.getByRole('button', { name: 'No estoy seguro' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(group.getByRole('button', { name: 'No estoy seguro' })).toHaveAttribute('aria-pressed', 'false')
})

for (const width of [320, 390, 768, 1440]) {
  test(`sin desbordamiento horizontal a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/', '/explorar', '/privacidad', '/comparar']) {
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${path} a ${width}px`).toBeLessThanOrEqual(0)
    }
  })
}

test('zoom 200 % aproximado (720 px CSS) sin desbordamiento', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 800 })
  await page.goto('/explorar')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('offline: navegación interna a /explorar sin red', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Comenzar exploración' }).click()
  await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
  await context.setOffline(false)
})

test('offline: recarga de la portada sin red', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Precondición: el service worker ya controla la página (en la primera visita no lo hace hasta activarse).
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await context.setOffline(false)
})
