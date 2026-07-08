import { defineConfig, devices } from '@playwright/test';

// Playwright = tests E2E du flow UI réel.
// Le harness est prêt (webServer démarre `npm run dev`) mais les specs
// sont à écrire pendant la session. data-testid est l'attribut par défaut.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    // testIdAttribute est 'data-testid' par défaut — explicite ici pour la démo.
    testIdAttribute: 'data-testid',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
