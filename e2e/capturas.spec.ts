// Capturas para revisión visual (datos ficticios). Se generan en docs/evidencia.
import { test } from '@playwright/test'
for (const width of [320, 1440]) {
  test(`capturas ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.screenshot({ path: `docs/evidencia/home-${width}.png`, fullPage: true })
    await page.goto('/explorar')
    await page.screenshot({ path: `docs/evidencia/explorar-${width}.png`, fullPage: true })
  })
}
