// Casos de la matriz de fase 12 que seguían abiertos. Datos exclusivamente ficticios.
import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const AREA = 'Vínculos cercanos'
const ORIGIN_SOCIAL = 'También responde a expectativas de otras personas'
const ORIGIN_CHOSEN = 'La elijo personalmente'

async function openIntro(page: Page) {
  await page.goto('/explorar')
  await expect(page.getByRole('button', { name: 'Comenzar exploración' })).toBeVisible()
}

async function startWithArea(page: Page) {
  await openIntro(page)
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
}

async function goToStep(page: Page, title: string) {
  for (let i = 0; i < 10; i++) {
    if (await page.locator('#contenido h1', { hasText: title }).count()) return
    await page.getByRole('button', { name: /^(Siguiente|Ir al mapa|Omitir este paso)$/ }).first().click()
  }
}

async function createDirection(page: Page, label: string, origin: string) {
  await goToStep(page, 'Define una dirección')
  await page.getByRole('button', { name: 'Nueva dirección' }).click()
  await page.getByLabel('¿A qué área pertenece esta dirección?').selectOption({ label: AREA })
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByLabel('¿Cómo llamarías a esta manera de actuar?').fill(label)
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByLabel(origin).check()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Terminar dirección' }).click()
}

async function addAction(page: Page, text: string, barrier: string | null, another: boolean) {
  // Si el formulario ya está abierto (tras «Guardar y añadir otra») no se pulsa «Añadir acción».
  if (!(await page.getByLabel('¿Qué acción pequeña podrías realizar?').count())) {
    await page.getByRole('button', { name: 'Añadir acción' }).click()
  }
  await page.getByLabel('¿Qué acción pequeña podrías realizar?').fill(text)
  if (barrier) await page.getByLabel('¿Qué podría dificultarla?').fill(barrier)
  await page.getByRole('button', { name: another ? 'Guardar y añadir otra' : 'Guardar acción' }).click()
}

test('caso 6: agrupación de tarjetas', async ({ page }) => {
  await startWithArea(page)
  await goToStep(page, 'Elige tarjetas que resuenen contigo')
  await page.getByRole('group', { name: 'Estado de Escuchar' }).getByRole('button', { name: 'Me interesa' }).click()
  await page.getByRole('group', { name: 'Estado de Cuidar' }).getByRole('button', { name: 'Me interesa' }).click()
  const groups = page.locator('section[aria-labelledby="groups-title"]')
  await groups.getByLabel('Escuchar').check()
  await groups.getByLabel('Cuidar').check()
  await groups.getByLabel('Nombre del grupo').fill('Relación ficticia')
  await groups.getByRole('button', { name: 'Crear grupo con las seleccionadas' }).click()
  await expect(groups.getByRole('heading', { name: 'Relación ficticia' })).toBeVisible()
})

test('caso 7: origen social y origen propio coexisten', async ({ page }) => {
  await startWithArea(page)
  await createDirection(page, 'Cercanía ficticia social', ORIGIN_SOCIAL)
  await createDirection(page, 'Cercanía ficticia propia', ORIGIN_CHOSEN)
  await goToStep(page, 'Mi brújula personal')
  await expect(page.getByText(ORIGIN_SOCIAL).first()).toBeVisible()
  await expect(page.getByText(ORIGIN_CHOSEN).first()).toBeVisible()
})

test('caso 8: barrera ambiental se registra en la acción', async ({ page }) => {
  await startWithArea(page)
  await createDirection(page, 'Cercanía ficticia barrera', ORIGIN_CHOSEN)
  await goToStep(page, 'Planea acciones pequeñas')
  await addAction(page, 'Llamar a una amiga ficticia', 'Ruido constante del vecindario ficticio', false)
  await expect(page.getByText('Ruido constante del vecindario ficticio')).toBeVisible()
})

test('caso 11: varias acciones para una dirección', async ({ page }) => {
  await startWithArea(page)
  await createDirection(page, 'Cercanía ficticia varias', ORIGIN_CHOSEN)
  await goToStep(page, 'Planea acciones pequeñas')
  await addAction(page, 'Acción ficticia uno', null, true)
  await addAction(page, 'Acción ficticia dos', null, false)
  await expect(page.getByRole('heading', { name: 'Acción ficticia uno' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Acción ficticia dos' })).toBeVisible()
})

test('caso 16: restaurar revisión crea una revisión nueva', async ({ page }) => {
  await openIntro(page)
  await page.getByLabel(/Guardar en este navegador/).check()
  await page.getByRole('button', { name: 'Confirmar esta elección' }).click()
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  await page.getByRole('checkbox', { name: 'Participación social' }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  await page.goto('/profesional')
  await page.getByRole('button', { name: 'Abrir detalle' }).first().click()
  const restore = page.getByRole('button', { name: 'Restaurar como nueva revisión' })
  await expect(restore.first()).toBeVisible()
  const before = await restore.count()
  await restore.first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Restaurar' }).click()
  await expect(page.getByText(/restaurada como una revisión nueva/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Restaurar como nueva revisión' })).toHaveCount(before + 1)
})

test('caso 20: JSON de Trayectoria sin alias ni notas', async ({ page }) => {
  await startWithArea(page)
  await createDirection(page, 'Cercanía ficticia transfer', ORIGIN_CHOSEN)
  await goToStep(page, 'Mi brújula personal')
  await page.getByRole('checkbox', { name: 'He revisado la vista previa y quiero descargar este archivo.' }).check()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar archivo para Trayectoria' }).click(),
  ])
  const json = JSON.parse(readFileSync((await download.path())!, 'utf8'))
  const text = JSON.stringify(json)
  expect(json.schemaVersion).toBe(1)
  expect(json.targetApp).toBe('trayectoria')
  expect(text).not.toMatch(/alias|clinicalNotes|notas profesionales|revisions/i)
})

async function countStoreRecords(page: Page, store: string): Promise<number> {
  return page.evaluate(
    (name) =>
      new Promise<number>((resolve, reject) => {
        const req = indexedDB.open('brujula')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          if (!db.objectStoreNames.contains(name)) {
            db.close()
            resolve(0)
            return
          }
          const tx = db.transaction(name, 'readonly')
          const count = tx.objectStore(name).count()
          count.onsuccess = () => {
            db.close()
            resolve(count.result)
          }
          count.onerror = () => reject(count.error)
        }
      }),
    store,
  )
}

test('caso 17: purga borra sesiones y revisiones', async ({ page }) => {
  await openIntro(page)
  await page.getByLabel(/Guardar en este navegador/).check()
  await page.getByRole('button', { name: 'Confirmar esta elección' }).click()
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  await page.getByRole('checkbox', { name: 'Participación social' }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  expect(await countStoreRecords(page, 'revisions')).toBeGreaterThan(0)
  await page.goto('/privacidad')
  await page.getByRole('button', { name: 'Borrar todo lo guardado en este navegador' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Borrar todo' }).click()
  // Esperar a la verificación posterior al borrado antes de leer el almacenamiento.
  await expect(page.getByText(/verificamos que no queda nada/)).toBeVisible()
  await page.goto('/historial')
  await expect(page.getByText(/No hay sesiones guardadas|Todavía no hay sesiones guardadas/).first()).toBeVisible()
  expect(await countStoreRecords(page, 'revisions')).toBe(0)
  expect(await countStoreRecords(page, 'sessions')).toBe(0)
})

test('caso 13: PDF excluye un área desmarcada', async ({ page }) => {
  await startWithArea(page)
  await page.getByRole('checkbox', { name: 'Participación social' }).check()
  await goToStep(page, 'Mi brújula personal')
  await page.getByRole('checkbox', { name: AREA }).uncheck()
  await page.getByRole('button', { name: 'Imprimir / guardar como PDF' }).click()
  const doc = page.getByRole('article', { name: 'Documento de exportación' })
  await expect(doc).toBeAttached()
  await expect(doc.getByText(AREA)).toHaveCount(0)
  await page.getByRole('button', { name: 'Volver a revisar' }).click()
})

test('caso 19: comparación de dos sesiones elegidas sin lenguaje de mejora', async ({ page }) => {
  await openIntro(page)
  await page.getByLabel(/Guardar en este navegador/).check()
  await page.getByRole('button', { name: 'Confirmar esta elección' }).click()
  await page.getByRole('button', { name: 'Comenzar exploración' }).click()
  await page.getByRole('checkbox', { name: AREA }).check()
  await page.getByRole('button', { name: 'Guardar en este dispositivo' }).click()
  await page.goto('/historial')
  await page.getByRole('button', { name: 'Duplicar' }).first().click()
  // Esperar a que la copia esté escrita antes de cambiar de página.
  await expect(page.getByText('Copia creada.')).toBeVisible()
  await page.goto('/comparar')
  const boxes = page.getByRole('group', { name: 'Elige de 2 a 6 sesiones' }).getByRole('checkbox')
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  await page.getByRole('checkbox', { name: /Confirmo que todas las sesiones/ }).check()
  await page.getByRole('button', { name: 'Comparar sesiones elegidas' }).click()
  await expect(page.getByRole('table').first()).toBeVisible()
  await expect(page.getByText(/mejor|empeor|mejora|debido a|gracias a/i)).toHaveCount(0)
})
