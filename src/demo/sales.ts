import type { SiteSettingsData } from '@/core/settings'
import { type Delivery, deliveryCost, type OrderStatus } from '@/core/shop'

/**
 * Faux clients et fausses ventes des démonstrations. Adresses `example.com`
 * (réservées, aucun e-mail n'y part : voir `sendMail`) et numéros de téléphone
 * réservés à la fiction par l'Arcep (06 39 98, 01 99 00).
 */
export type DemoCustomer = { name: string; address: string; postalCode: string; city: string }

/** Message reçu par le formulaire : rang du client, ancienneté en jours, texte. */
export type DemoMessage = { customer: number; daysAgo: number; text: string }

type SoldProduct = { id: string; name: string; priceCents: number }

const ORDERS = 30
const DAY = 24 * 60 * 60 * 1000

export const customer = (
  name: string,
  address: string,
  postalCode: string,
  city: string,
): DemoCustomer => ({ name, address, postalCode, city })

export const customerEmail = ({ name }: DemoCustomer): string =>
  `${name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '.')}@example.com`

export const customerPhone = (index: number): string =>
  `06 39 98 ${String(10 + index)} ${String(90 - index * 3)}`

/** Les dernières attendent une action du vendeur, les autres sont terminées. */
function statusOf(index: number): OrderStatus {
  if (index < 4) return 'PAID'
  if (index < 7) return 'PREPARED'
  return index === 13 || index === 22 ? 'REFUNDED' : 'DONE'
}

/**
 * Trente ventes réparties sur quatre mois, de la plus récente à la plus ancienne.
 * Rien n'est tiré au hasard : une remise à neuf redonne les mêmes ventes, avec
 * des dates qui suivent le jour courant.
 */
export function buildOrders(
  customers: DemoCustomer[],
  products: SoldProduct[],
  shop: SiteSettingsData['shop'],
  now: Date,
) {
  return Array.from({ length: ORDERS }, (_, index) => {
    // 7 et 20 n'ont pas de diviseur commun : chaque client commande au moins une fois.
    const rank = (index * 7) % customers.length
    const buyer = customers[rank] as DemoCustomer
    const items = Array.from({ length: 1 + (index % 3) }, (_, line) => {
      const product = products[(index * 5 + line * 3) % products.length] as SoldProduct
      const quantity = product.priceCents > 4000 ? 1 : 1 + ((index + line) % 3)
      return {
        productId: product.id,
        name: product.name,
        priceCents: product.priceCents,
        quantity,
      }
    })
    const subtotal = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
    const delivery: Delivery = shop.shipping && index % 5 < 3 ? 'SHIPPING' : 'PICKUP'
    const shippingCents = deliveryCost(shop, delivery, subtotal)
    const shipped = delivery === 'SHIPPING'
    const createdAt = new Date(now.getTime() - (1 + Math.round(index ** 2 / 10 + index)) * DAY)
    createdAt.setUTCHours(7 + ((index * 5) % 13), (index * 17) % 60, 0, 0)
    return {
      number: ORDERS - index,
      status: statusOf(index),
      name: buyer.name,
      email: customerEmail(buyer),
      phone: index % 4 === 3 ? '' : customerPhone(rank),
      delivery,
      address: shipped ? buyer.address : '',
      postalCode: shipped ? buyer.postalCode : '',
      city: shipped ? buyer.city : '',
      shippingCents,
      totalCents: subtotal + shippingCents,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + 33 * 60 * 1000),
      paidAt: new Date(createdAt.getTime() + 3 * 60 * 1000),
      items,
    }
  })
}
