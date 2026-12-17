import { defineConfig, devices } from '@playwright/test'

// E2E contra la build de producción (vite preview). Datos ficticios únicamente.
// Si no hay navegador instalado por Playwright, se usa BRUJULA_CHROME (ruta a chrome.exe).
const chromePath = process.env.BRUJULA_CHROME

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    // La app se sirve bajo /brujula/ (GitHub Pages); las rutas de los tests son relativas a esta base.
    baseURL: 'http://localhost:4173/brujula/',
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: chromePath ? { executablePath: chromePath } : {},
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/brujula/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
