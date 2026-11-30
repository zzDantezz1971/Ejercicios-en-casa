/* Pruebas automáticas de pantallas (Playwright): abren la web compilada y hacen lo que haría una persona.
   En local: npm run e2e  (compila y abre un servidor de vista previa en el puerto 4173). */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'e2e-informe' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/',
    ...devices['Pixel 7'],
    locale: 'ca-ES',
    trace: 'off',
    screenshot: 'only-on-failure',
    // Fit (three.js) necesita WebGL: en los servidores sin tarjeta gráfica, por software
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npx vite build && npx vite preview --port 4173 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
