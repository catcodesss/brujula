// Casos que quedaban pendientes: movimiento reducido, tabla de comparación y pestañas.
// Datos exclusivamente ficticios.
import { test, expect, type Page } from '@playwright/test'

const AREA = 'Vínculos cercanos'

async function saveOneSessionWithArea(page: Page) {
  await page.goto('explorar')
  await page.getByLabel(/Guardar en este navegador/).check()
  await page.getByRole('button', { name: 'Confirmar esta elección' }).click()
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
}

test('movimiento reducido: sin transiciones ni animaciones en controles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const durations = await page.evaluate(() => {
    const el = document.querySelector('a.btn, button') as HTMLElement | null
    if (!el) return null
    const cs = getComputedStyle(el)
    return { transition: cs.transitionDuration, animation: cs.animationDuration }
  })
  expect(durations).not.toBeNull()
  for (const value of [durations!.transition, durations!.animation]) {
    // Cada valor puede ser "0s" o una lista como "0s, 0s".
    expect(value.split(',').every((part) => parseFloat(part) === 0)).toBe(true)
  }
})

test('caso 19: la tabla de comparación muestra "Sin registrar" (sin valor) y el nombre del área, no mejoras', async ({ page }) => {
  await saveOneSessionWithArea(page)
  await page.goto('historial')
  await page.getByRole('button', { name: 'Duplicar' }).first().click()
  // Esperar a que la copia esté escrita antes de cambiar de página.
  await expect(page.getByText('Copia creada.')).toBeVisible()
  await page.goto('comparar')
  const boxes = page.getByRole('group', { name: 'Elige de 2 a 6 sesiones' }).getByRole('checkbox')
  await expect(boxes).toHaveCount(2)
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  await page.getByRole('checkbox', { name: /Confirmo que todas las sesiones/ }).check()
  await page.getByRole('button', { name: 'Comparar sesiones elegidas' }).click()

  const table = page.getByRole('table').first()
  await expect(table).toBeVisible()
  const row = table.getByRole('rowheader', { name: AREA })
  await expect(row).toBeVisible()
  const cells = row.locator('xpath=following-sibling::td')
  await expect(cells).toHaveCount(2)
  for (let i = 0; i < 2; i++) {
    await expect(cells.nth(i)).toHaveText(/Sin registrar/)
  }
  await expect(page.getByText(/mejor|empeor|mejora|debido a|gracias a/i)).toHaveCount(0)
})

test('pestañas: una sesión guardada en una pestaña aparece en el historial de otra al recargar', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://localhost:4173/brujula/' })
  const tabA = await context.newPage()
  const tabB = await context.newPage()
  await tabB.goto('historial')
  await expect(tabB.getByText(/Todavía no hay sesiones guardadas|No hay sesiones guardadas/).first()).toBeVisible()

  await saveOneSessionWithArea(tabA)
  await expect(tabA.getByText(/guardad|Guardad/).first()).toBeVisible()

  await tabB.reload()
  await expect(tabB.getByRole('button', { name: 'Editar' })).toHaveCount(1)
  await context.close()
})
