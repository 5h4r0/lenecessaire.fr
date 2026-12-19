import 'server-only'
import Stripe from 'stripe'
import { PRODUCT_NAME } from '@/core/brand'

/** Faux Stripe de développement : accepté sur ce poste seulement. */
const localBase = (): URL | null => {
  const value = process.env.STRIPE_API_BASE
  if (!value) return null
  const url = new URL(value)
  if (!['127.0.0.1', 'localhost'].includes(url.hostname))
    throw new Error('STRIPE_API_BASE doit viser ce poste.')
  return url
}

/**
 * Clés de test uniquement, tant que le paiement n'a pas été audité : une clé
 * réelle posée par erreur est refusée au lieu d'encaisser.
 */
const isTestKey = (key: string | undefined): key is string => /^(sk|rk)_test_/.test(key ?? '')

export type PaymentMode = 'missing' | 'live-refused' | 'local' | 'test'

export function paymentMode(): PaymentMode {
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = process.env
  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) return 'missing'
  if (!isTestKey(STRIPE_SECRET_KEY)) return 'live-refused'
  return localBase() ? 'local' : 'test'
}

export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!isTestKey(key)) throw new Error('Clé Stripe de test absente.')
  const base = localBase()
  return new Stripe(key, {
    appInfo: { name: PRODUCT_NAME },
    timeout: 15_000,
    maxNetworkRetries: 2,
    ...(base ? { host: base.hostname, port: Number(base.port), protocol: 'http' as const } : {}),
  })
}

/** Lève une erreur si la notification n'est pas signée par Stripe. */
export const readEvent = (body: string, signature: string): Stripe.Event =>
  stripe().webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET ?? '')
