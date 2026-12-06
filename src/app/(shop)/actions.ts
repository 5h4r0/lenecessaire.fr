'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { type Cart, MAX_LINES, MAX_QUANTITY } from '@/core/shop'
import { clientIp, errorMessage, siteUrl } from '@/lib/request'
import {
  closePendingOrder,
  notifyOutcome,
  openShop,
  readCart,
  readOrderId,
  refreshShop,
  writeCart,
  writeOrderId,
} from '@/lib/shop'
import { getOrder, refreshLateOrders, startCheckout } from '@/server/orders'
import { findPublicProducts } from '@/server/products'

const lineSchema = z.object({
  product: z.uuid(),
  quantity: z.coerce.number().int().min(0).max(MAX_QUANTITY),
})

async function setLine(product: string, quantity: number) {
  // Payée entre-temps, ou Stripe injoignable : le panier reste modifiable.
  await closePendingOrder().catch((error) => console.error('Paiement non vérifié :', error))
  const { [product]: _previous, ...rest } = await readCart()
  const [found] = await findPublicProducts([product])
  const allowed = Math.min(quantity, found?.stock ?? MAX_QUANTITY, MAX_QUANTITY)
  if (!found || allowed < 1 || Object.keys(rest).length >= MAX_LINES) return writeCart(rest)
  await writeCart({ ...rest, [product]: allowed })
}

export async function addToCartAction(form: FormData) {
  await openShop()
  const line = lineSchema.safeParse(Object.fromEntries(form))
  if (line.success) {
    const current = (await readCart())[line.data.product] ?? 0
    await setLine(line.data.product, current + line.data.quantity)
  }
  redirect('/panier')
}

export async function setQuantityAction(form: FormData) {
  await openShop()
  const line = lineSchema.safeParse(Object.fromEntries(form))
  // Pas de redirection : elle viderait les coordonnées déjà saisies. Changer le
  // cookie suffit à réafficher le panier.
  if (line.success) await setLine(line.data.product, line.data.quantity)
}

export type CheckoutResult = { ok: true; url: string } | { ok: false; error: string }

export async function checkoutAction(input: unknown): Promise<CheckoutResult> {
  try {
    // Revenu de Stripe sans payer : l'ancienne réservation est rendue d'abord.
    if ((await closePendingOrder()).paid) {
      await writeCart({})
      return { ok: true, url: '/commande' }
    }
    for (const late of await refreshLateOrders()) notifyOutcome(late)
    const cart: Cart = await readCart()
    const { orderId, url } = await startCheckout(input, cart, clientIp(await headers()), siteUrl())
    await writeOrderId(orderId)
    refreshShop()
    return { ok: true, url }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

/** Vide le panier, seulement si la commande de ce navigateur est bien payée. */
export async function clearPaidCartAction() {
  const id = await readOrderId()
  const order = id ? await getOrder(id) : null
  if (order && order.status !== 'PENDING' && order.status !== 'CANCELLED') await writeCart({})
}
