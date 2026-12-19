'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { type Cart, MAX_LINES, MAX_QUANTITY } from '@/core/shop'
import { clientIp, publicErrorMessage, siteUrl } from '@/lib/request'
import {
  clearPaidCart,
  closePendingOrder,
  notifyOutcome,
  openShop,
  ownReservation,
  readCart,
  refreshShop,
  writeCart,
  writeOrderId,
} from '@/lib/shop'
import { refreshLateOrders, startCheckout } from '@/server/orders'
import { findPublicProducts } from '@/server/products'

const lineSchema = z.object({
  product: z.uuid(),
  quantity: z.coerce.number().int().min(0).max(MAX_QUANTITY),
})

async function setLine(product: string, quantityFrom: (current: number) => number) {
  // Stripe injoignable : le panier reste modifiable.
  await closePendingOrder().catch((error) => console.error('Paiement non vérifié :', error))
  // Payée entre-temps : ces articles ne doivent pas se mêler au panier suivant.
  await clearPaidCart()
  const { [product]: current = 0, ...rest } = await readCart()
  const quantity = quantityFrom(current)
  const [[found], reserved] = await Promise.all([findPublicProducts([product]), ownReservation()])
  // Réservation encore ouverte si Stripe n'a pas répondu : ces articles sont les siens.
  const stock = found?.stock == null ? MAX_QUANTITY : found.stock + (reserved[product] ?? 0)
  const allowed = Math.min(quantity, stock, MAX_QUANTITY)
  if (!found || allowed < 1 || Object.keys(rest).length >= MAX_LINES) return writeCart(rest)
  await writeCart({ ...rest, [product]: allowed })
}

export async function addToCartAction(form: FormData) {
  await openShop()
  const line = lineSchema.safeParse(Object.fromEntries(form))
  if (line.success) await setLine(line.data.product, (current) => current + line.data.quantity)
  redirect('/panier')
}

export async function setQuantityAction(form: FormData) {
  await openShop()
  const line = lineSchema.safeParse(Object.fromEntries(form))
  // Pas de redirection : elle viderait les coordonnées déjà saisies. Changer le
  // cookie suffit à réafficher le panier.
  // Un article absent vient d'une page restée ouverte : on ne le rajoute pas.
  if (line.success)
    await setLine(line.data.product, (current) => (current === 0 ? 0 : line.data.quantity))
}

export type CheckoutResult = { ok: true; url: string } | { ok: false; error: string }

export async function checkoutAction(input: unknown): Promise<CheckoutResult> {
  try {
    // Revenu de Stripe sans payer : l'ancienne réservation est rendue d'abord.
    await closePendingOrder()
    // Déjà payée, dans un autre onglet par exemple : ne pas la faire payer deux fois.
    if (await clearPaidCart()) return { ok: true, url: '/commande' }
    for (const late of await refreshLateOrders()) {
      notifyOutcome(late)
      if (late.released) refreshShop()
    }
    const cart: Cart = await readCart()
    const { orderId, url } = await startCheckout(input, cart, clientIp(await headers()), siteUrl())
    await writeOrderId(orderId)
    refreshShop()
    return { ok: true, url }
  } catch (error) {
    return { ok: false, error: publicErrorMessage(error) }
  }
}
