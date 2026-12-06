import { startFakeStripe } from '../tests/fake-stripe'

// Directement sur ce poste : Node ne résout pas toujours « boutique.localhost ».
const site = new URL(process.env.SITE_URL ?? 'http://localhost:3100')
const port = Number(new URL(process.env.STRIPE_API_BASE ?? 'http://127.0.0.1:3102').port)
await startFakeStripe({
  port,
  webhookUrl: `http://127.0.0.1:${site.port}/api/stripe`,
  secret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
})
console.log(`Faux Stripe sur http://127.0.0.1:${port} (aucun argent ne circule)`)
