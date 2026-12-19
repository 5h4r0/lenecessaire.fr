import 'server-only'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { after } from 'next/server'
import { cache } from 'react'
import { type Cart, cartSchema, isShopOpen } from '@/core/shop'
import { isOrderPaid, notifyPaid, refreshOrder, reservedItems } from '@/server/orders'
import { sign, verifySignature } from '@/server/secrets'
import { getSettings } from '@/server/settings'

const CART = 'cart'
const ORDER = 'order'
const CLOSED = 'closed'

// « lax » et non « strict » : au retour de la page de Stripe, un cookie strict
// ne serait pas envoyé et le client ne retrouverait ni panier ni commande.
const options = (days: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: days * 24 * 60 * 60,
})

export async function readCart(): Promise<Cart> {
  try {
    const parsed = cartSchema.safeParse(JSON.parse((await cookies()).get(CART)?.value ?? '{}'))
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

export const writeCart = async (cart: Cart) =>
  (await cookies()).set(CART, JSON.stringify(cartSchema.parse(cart)), options(7))

/**
 * Dernière commande de ce navigateur, signée pour ne pas pouvoir en lire une
 * autre. `closed` : son panier a déjà été vidé, celui d'aujourd'hui est un autre.
 */
async function readOrder(): Promise<{ id: string; closed: boolean } | null> {
  const [id, signature, state] = ((await cookies()).get(ORDER)?.value ?? '').split('.')
  if (!id || !signature || !verifySignature(`order:${id}`, signature)) return null
  return { id, closed: state === CLOSED }
}

export const readOrderId = async (): Promise<string | null> => (await readOrder())?.id ?? null

export const writeOrderId = async (id: string, closed = false) =>
  (await cookies()).set(
    ORDER,
    [id, sign(`order:${id}`), ...(closed ? [CLOSED] : [])].join('.'),
    options(7),
  )

export const openShop = cache(async () => {
  const settings = await getSettings()
  if (!isShopOpen(settings)) notFound()
  return settings
})

type Outcome = { orderId: string; paid: boolean; released: boolean } | null

/** Les e-mails partent après la réponse : une panne n'annule pas une commande. */
export function notifyOutcome(outcome: Outcome) {
  if (!outcome?.paid) return
  after(() =>
    notifyPaid(outcome.orderId).catch((error) => console.error('E-mail non envoyé :', error)),
  )
}

/** Le stock apparaît sur les pages de la boutique, gardées en cache. */
export const refreshShop = () => revalidatePath('/', 'layout')

/**
 * Le client modifie son panier après être revenu sans payer : son ancien paiement
 * est fermé et son stock rendu. À n'appeler que dans une action, jamais pendant
 * l'affichage : Next réaffiche le panier juste après l'ouverture d'un paiement.
 */
export async function closePendingOrder(): Promise<void> {
  const id = await readOrderId()
  const outcome = id ? await refreshOrder(id, true) : null
  notifyOutcome(outcome)
  if (outcome?.released) refreshShop()
}

/** Demande à Stripe où en est la commande de ce navigateur, sans la fermer. */
export async function checkOrder(): Promise<{ id: string | null; released: boolean }> {
  const id = await readOrderId()
  if (!id) return { id, released: false }
  try {
    const outcome = await refreshOrder(id)
    notifyOutcome(outcome)
    return { id, released: outcome?.released ?? false }
  } catch (error) {
    console.error('Paiement non vérifié :', error)
    return { id, released: false }
  }
}

/** Commande payée dont le panier est encore plein. */
async function paidOrder(): Promise<string | null> {
  const order = await readOrder()
  return order && !order.closed && (await isOrderPaid(order.id)) ? order.id : null
}

/**
 * Une page ne peut pas modifier de cookie en s'affichant : elle envoie vers
 * `/commande/retour`, qui vide le panier puis montre la confirmation.
 */
export async function closePaidOrder(): Promise<void> {
  if (await paidOrder()) redirect('/commande/retour')
}

/**
 * Vide le panier d'une commande payée, une seule fois : le client peut ensuite en
 * remplir un autre. Réservé aux actions et aux routes.
 */
export async function clearPaidCart(): Promise<boolean> {
  const id = await paidOrder()
  if (!id) return false
  await writeCart({})
  await writeOrderId(id, true)
  return true
}

/** Articles que ce navigateur a lui-même réservés : pour lui, ils sont disponibles. */
export async function ownReservation(): Promise<Record<string, number>> {
  const id = await readOrderId()
  return id ? reservedItems(id) : {}
}
