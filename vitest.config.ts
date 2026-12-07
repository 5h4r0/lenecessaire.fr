import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'server-only': fileURLToPath(new URL('./tests/server-only.ts', import.meta.url)),
    },
  },
  test: {
    env: {
      DATABASE_URL: 'postgresql://lenecessaire:lenecessaire_local@localhost:5433/lenecessaire_test',
      DATA_DIR: './data/test',
      APP_SECRET: 'secret-de-test-uniquement-0123456789',
    },
    testTimeout: 20_000,
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    maxWorkers: 1,
    fileParallelism: false,
  },
})
