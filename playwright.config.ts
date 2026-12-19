import { defineConfig, devices } from '@playwright/test'

const env = {
  DATABASE_URL: 'postgresql://lenecessaire:lenecessaire_local@localhost:5433/lenecessaire_test',
  DATA_DIR: `${import.meta.dirname}/data/test`,
  SITE_URL: 'http://localhost:3101',
  APP_SECRET: 'secret-de-test-uniquement-0123456789',
  USER_PASSWORD: 'motdepasse-de-test',
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: '2525',
  SMTP_USER: '',
  SMTP_PASSWORD: '',
  MAIL_FROM: 'contact@site.test',
  STRIPE_SECRET_KEY: 'sk_test_local',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  STRIPE_API_BASE: 'http://127.0.0.1:3112',
  HOSTNAME: '127.0.0.1',
  PORT: '3101',
}
Object.assign(process.env, env)

// Teste la version construite (`pnpm build` d'abord), sur la base de test.
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60_000,
  reporter: 'line',
  use: { baseURL: env.SITE_URL, ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: {
    command:
      'tsx --conditions=react-server tests/e2e/prepare.ts && cp -r .next/static .next/standalone/.next/ && node .next/standalone/server.js',
    url: `${env.SITE_URL}/robots.txt`,
    env,
    reuseExistingServer: false,
  },
})
