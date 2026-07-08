import { defineConfig } from 'vitest/config';

// Vitest = tests UNITAIRES de la logique métier pure (src/lib/split.ts).
// Le harness est prêt mais les tests sont à écrire pendant la session.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Le harness est volontairement vide au départ : ne pas échouer sans test.
    passWithNoTests: true,
    // Uniquement les tests unitaires ici. Les tests E2E Playwright
    // vivent dans tests/e2e et sont explicitement exclus.
    include: ['tests/unit/**/*.{test,spec}.ts', 'src/**/*.{test,spec}.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
});
