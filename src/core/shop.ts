import { z } from 'zod'
import type { SiteSettingsData } from './settings'

const euros = new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR' })
export const formatPrice = (cents: number): string => euros.format(cents / 100)

/** Pour un champ de saisie : 1250 devient « 12,50 ». */
export const priceInput = (cents: number): string => (cents / 100).toFixed(2).replace('.', ',')

/** « 12,50 », « 12.5 » ou « 12 € » en centimes, sans calcul à virgule. */
export const priceSchema = z
  .string()
  .max(20)
  .transform((value, ctx) => {
    const match = /^(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(value.replace(/[\s€]/g, ''))
    if (match) return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
    ctx.addIssue({ code: 'custom', message: 'Prix attendu, par exemple 12,50.' })
    return z.NEVER
  })

export const MAX_QUANTITY = 20
export const MAX_LINES = 30

/** Contenu du panier : identifiant du produit et quantité. */
export const cartSchema = z
  .record(z.uuid(), z.number().int().min(1).max(MAX_QUANTITY))
  .refine((cart) => Object.keys(cart).length <= MAX_LINES)
export type Cart = z.infer<typeof cartSchema>

export type Delivery = 'PICKUP' | 'SHIPPING'
export type OrderStatus = 'PENDING' | 'PAID' | 'PREPARED' | 'DONE' | 'CANCELLED' | 'REFUNDED'
type Shop = SiteSettingsData['shop']

/**
 * La boutique n'ouvre que sur un site de démonstration : le paiement n'a pas
 * encore été audité. Voir aussi le refus des clés réelles dans `payment.ts`.
 */
export const isShopOpen = (settings: SiteSettingsData): boolean =>
  settings.shop.enabled && settings.demo && (settings.shop.pickup || settings.shop.shipping)

export function deliveryCost(shop: Shop, delivery: Delivery, subtotal: number): number {
  if (delivery === 'PICKUP') return 0
  if (shop.freeFromCents !== null && subtotal >= shop.freeFromCents) return 0
  return shop.shippingCents
}

export const statusLabel = (status: OrderStatus, delivery: Delivery): string =>
  ({
    PENDING: 'En attente de paiement',
    PAID: 'Payée',
    PREPARED: delivery === 'PICKUP' ? 'Prête à retirer' : 'Préparée',
    DONE: delivery === 'PICKUP' ? 'Retirée' : 'Expédiée',
    CANCELLED: 'Abandonnée',
    REFUNDED: 'Remboursée',
  })[status]

/** Étape suivante possible à la main. Le paiement, lui, ne vient que de Stripe. */
export const NEXT_STATUS: Partial<Record<OrderStatus, 'PREPARED' | 'DONE'>> = {
  PAID: 'PREPARED',
  PREPARED: 'DONE',
}
