import 'server-only'
import type Stripe from 'stripe'
import { z } from 'zod'
import { UserError } from '@/core/errors'
import { type Cart, deliveryCost, formatPrice, isShopOpen, NEXT_STATUS } from '@/core/shop'
import { db } from './db'
import { sendMail } from './mail'
import { paymentMode, stripe } from './payment'
import { allowAttempt } from './rate-limit'
import { getSettings } from './settings'

const MINUTE = 60 * 1000
/** Stripe refuse moins de 30 minutes ; notre délai dépasse un peu le sien. */
const PAYMENT_MINUTES = 31
const RESERVATION_MINUTES = 33
const STRIPE_MINIMUM = 50

export const checkoutSchema = z
  .object({
    name: z.string().trim().min(1, 'Indiquez votre nom.').max(100),
    email: z.email('Indiquez un e-mail valide.').max(200),
    phone: z.string().trim().max(40).default(''),
    delivery: z.enum(['PICKUP', 'SHIPPING'], 'Choisissez un mode de livraison.'),
    address: z.string().trim().max(300).default(''),
    postalCode: z.string().trim().max(12).default(''),
    city: z.string().trim().max(100).default(''),
    terms: z.literal(true, 'Acceptez les conditions de vente pour continuer.'),
    /** Total affiché au client : il ne paie jamais un autre montant. */
    expectedCents: z.number().int().min(0),
  })
  .refine(
    (data) => data.delivery === 'PICKUP' || (data.address && data.postalCode && data.city),
    'Indiquez une adresse de livraison complète.',
  )

/** Réserve le stock et crée la commande, en une seule transaction. */
async function reserve(input: z.infer<typeof checkoutSchema>, cart: Cart) {
  const { shop } = await getSettings()
  return db.$transaction(async (tx) => {
    const items: { productId: string; name: string; priceCents: number; quantity: number }[] = []
    // Toujours dans le même ordre : deux commandes simultanées ne se bloquent pas.
    for (const [productId, quantity] of Object.entries(cart).sort(([a], [b]) => (a < b ? -1 : 1))) {
      // La condition et la baisse sont une seule opération : le dernier article
      // ne peut pas être vendu deux fois. Un stock non suivi (NULL) reste NULL.
      const rows = await tx.$queryRaw<{ name: string; price_cents: number }[]>`
        UPDATE products SET stock = stock - ${quantity}
        WHERE id = ${productId}::uuid AND online AND deleted_at IS NULL
          AND (stock IS NULL OR stock >= ${quantity})
        RETURNING name, price_cents`
      const row = rows[0]
      if (!row) {
        const product = await tx.product.findUnique({
          where: { id: productId },
          select: { name: true },
        })
        throw new UserError(
          `« ${product?.name ?? 'Un article'} » n’est plus disponible dans cette quantité.`,
        )
      }
      items.push({ productId, name: row.name, priceCents: row.price_cents, quantity })
    }
    const subtotal = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
    const shippingCents = deliveryCost(shop, input.delivery, subtotal)
    const totalCents = subtotal + shippingCents
    if (totalCents !== input.expectedCents)
      throw new UserError('Un prix a changé. Rechargez la page pour voir le nouveau total.')
    if (totalCents < STRIPE_MINIMUM)
      throw new UserError(`Le paiement commence à ${formatPrice(STRIPE_MINIMUM)}.`)
    const { name, email, phone, delivery } = input
    const shipped = delivery === 'SHIPPING'
    return tx.order.create({
      data: {
        name,
        email,
        phone,
        delivery,
        address: shipped ? input.address : '',
        postalCode: shipped ? input.postalCode : '',
        city: shipped ? input.city : '',
        shippingCents,
        totalCents,
        expiresAt: new Date(Date.now() + RESERVATION_MINUTES * MINUTE),
        items: { create: items },
      },
      select: { id: true, number: true, email: true, shippingCents: true, items: true },
    })
  })
}

/** Rend le stock d'une commande jamais payée. Sans effet si elle a changé d'état. */
async function release(orderId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const cancelled = await tx.order.updateMany({
      where: { id: orderId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    })
    if (cancelled.count === 0) return false
    await tx.$executeRaw`
      UPDATE products p SET stock = p.stock + i.quantity
      FROM order_items i WHERE i.order_id = ${orderId}::uuid AND i.product_id = p.id`
    return true
  })
}

/**
 * Applique l'état d'un paiement lu chez Stripe. Peut être rappelée sans risque :
 * `paid` n'est vrai qu'une fois par commande, ce qui évite deux e-mails.
 */
export async function settle(
  session: Stripe.Checkout.Session,
): Promise<{ orderId: string; paid: boolean; released: boolean } | null> {
  const reference = z.uuid().safeParse(session.client_reference_id)
  if (!reference.success) return null
  const order = await db.order.findUnique({
    where: { id: reference.data },
    select: { id: true, totalCents: true, stripeSessionId: true },
  })
  if (!order) return null
  const orderId = order.id
  if (order.stripeSessionId !== null && order.stripeSessionId !== session.id) return null
  if (session.status === 'expired')
    return { orderId, paid: false, released: await release(orderId) }
  if (session.payment_status !== 'paid') return { orderId, paid: false, released: false }

  if (session.amount_total !== order.totalCents || session.currency !== 'eur' || session.livemode)
    throw new Error(`Paiement inattendu pour la commande ${orderId}.`)
  const intent = session.payment_intent
  const paid = {
    status: 'PAID' as const,
    paidAt: new Date(),
    stripeSessionId: session.id,
    paymentIntent: typeof intent === 'string' ? intent : (intent?.id ?? null),
  }
  const updated = await db.order.updateMany({
    where: { id: orderId, status: 'PENDING' },
    data: paid,
  })
  if (updated.count === 1) return { orderId, paid: true, released: false }

  // Payée alors que le stock avait été rendu : on garde la vente, on le reprend
  // si possible, et on prévient le vendeur.
  const revived = await db.$transaction(async (tx) => {
    const late = await tx.order.updateMany({
      where: { id: orderId, status: 'CANCELLED' },
      data: { ...paid, stockAlert: true },
    })
    if (late.count === 0) return false
    await tx.$executeRaw`
      UPDATE products p SET stock = greatest(0, p.stock - i.quantity)
      FROM order_items i
      WHERE i.order_id = ${orderId}::uuid AND i.product_id = p.id AND p.stock IS NOT NULL`
    return true
  })
  return { orderId, paid: revived, released: false }
}

/** Demande à Stripe où en est une commande, et ferme son paiement si `close`. */
export async function refreshOrder(orderId: string, close = false) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { status: true, stripeSessionId: true, expiresAt: true },
  })
  if (order?.status !== 'PENDING') return null
  const late = order.expiresAt < new Date()
  if (!order.stripeSessionId) {
    // Le paiement n'a jamais été ouvert : le client n'a rien pu régler.
    return late ? { orderId, paid: false, released: await release(orderId) } : null
  }
  const client = stripe()
  let session = await client.checkout.sessions.retrieve(order.stripeSessionId)
  if (session.status === 'open' && (close || late))
    session = await client.checkout.sessions.expire(order.stripeSessionId)
  return settle(session)
}

export async function reservedItems(orderId: string): Promise<Record<string, number>> {
  const items = await db.orderItem.findMany({
    where: { orderId, order: { status: 'PENDING' } },
    select: { productId: true, quantity: true },
  })
  return Object.fromEntries(items.map((item) => [item.productId, item.quantity]))
}

/** Vérifie les commandes dont le délai est passé, si Stripe ne nous a pas prévenus. */
export async function refreshLateOrders() {
  const late = await db.order.findMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date() } },
    orderBy: { expiresAt: 'asc' },
    take: 20,
    select: { id: true },
  })
  const results = []
  for (const { id } of late) {
    try {
      results.push(await refreshOrder(id))
    } catch (error) {
      console.error(`Commande ${id} non vérifiée :`, error)
    }
  }
  return results.filter((result) => result !== null)
}

export async function startCheckout(input: unknown, cart: Cart, ip: string, siteUrl: string) {
  const settings = await getSettings()
  if (!isShopOpen(settings)) throw new UserError('La boutique est fermée.')
  if (!['local', 'test'].includes(paymentMode()))
    throw new UserError('Le paiement n’est pas encore réglé sur ce site.')
  const data = checkoutSchema.parse(input)
  if (!(data.delivery === 'PICKUP' ? settings.shop.pickup : settings.shop.shipping))
    throw new UserError('Ce mode de livraison n’est pas proposé.')
  if (Object.keys(cart).length === 0) throw new UserError('Votre panier est vide.')
  // Une commande réserve du stock : la limite évite qu'un robot le bloque.
  if (!(await allowAttempt(`checkout:${ip}`, 30, 3600)))
    throw new UserError('Trop de commandes commencées. Réessayez dans une heure.')

  const order = await reserve(data, cart)
  const line = (name: string, amount: number, quantity: number) => ({
    quantity,
    price_data: { currency: 'eur', unit_amount: amount, product_data: { name } },
  })
  try {
    const session = await stripe().checkout.sessions.create(
      {
        mode: 'payment',
        // Carte seulement : le résultat est connu tout de suite. Pas de conversion
        // de devise, le client paie le montant affiché.
        allowed_payment_method_types: ['card'],
        adaptive_pricing: { enabled: false },
        locale: 'fr',
        customer_email: order.email,
        client_reference_id: order.id,
        line_items: [
          ...order.items.map((item) => line(item.name, item.priceCents, item.quantity)),
          ...(order.shippingCents > 0 ? [line('Livraison', order.shippingCents, 1)] : []),
        ],
        expires_at: Math.floor((Date.now() + PAYMENT_MINUTES * MINUTE) / 1000),
        // Aucun identifiant dans l'adresse : la commande est reconnue par cookie.
        success_url: `${siteUrl}/commande/retour`,
        cancel_url: `${siteUrl}/panier`,
      },
      { idempotencyKey: order.id },
    )
    if (!session.url) throw new Error('Stripe n’a pas donné d’adresse de paiement.')
    await db.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
      select: { id: true },
    })
    return { orderId: order.id, url: session.url }
  } catch (error) {
    console.error('Paiement non ouvert :', error)
    await release(order.id)
    throw new UserError('Le paiement est indisponible pour le moment. Rien n’a été débité.')
  }
}

/** Seul un remboursement total change l'état ; le stock reste à corriger à la main. */
export const markRefunded = (paymentIntent: string) =>
  db.order.updateMany({
    where: { paymentIntent, status: { in: ['PAID', 'PREPARED', 'DONE'] } },
    data: { status: 'REFUNDED' },
  })

export async function advanceOrder(id: string, to: 'PREPARED' | 'DONE'): Promise<void> {
  const from = to === 'PREPARED' ? 'PAID' : 'PREPARED'
  if (NEXT_STATUS[from] !== to) throw new UserError('Étape impossible.')
  const moved = await db.order.updateMany({ where: { id, status: from }, data: { status: to } })
  if (moved.count === 0)
    throw new UserError('Cette commande a déjà changé d’état. Recharge la page.')
}

const orderSelect = {
  id: true,
  number: true,
  status: true,
  name: true,
  email: true,
  phone: true,
  delivery: true,
  address: true,
  postalCode: true,
  city: true,
  shippingCents: true,
  totalCents: true,
  stockAlert: true,
  createdAt: true,
  paidAt: true,
  items: {
    orderBy: { name: 'asc' },
    select: { id: true, name: true, priceCents: true, quantity: true },
  },
} as const

export const getOrder = (id: string) => db.order.findUnique({ where: { id }, select: orderSelect })

export async function isOrderPaid(id: string): Promise<boolean> {
  const order = await db.order.findUnique({ where: { id }, select: { status: true } })
  return order !== null && order.status !== 'PENDING' && order.status !== 'CANCELLED'
}

/** Les paniers abandonnés n'apparaissent pas : le vendeur n'a rien à y faire. */
export const listOrders = () =>
  db.order.findMany({
    where: { status: { not: 'CANCELLED' } },
    orderBy: { createdAt: 'desc' },
    take: 300,
    select: orderSelect,
  })

export const countNewOrders = () => db.order.count({ where: { status: 'PAID' } })

// --- E-mails ---------------------------------------------------------------

type OrderData = NonNullable<Awaited<ReturnType<typeof getOrder>>>

const summary = (order: OrderData): string[] => [
  ...order.items.map(
    (item) => `${item.quantity} × ${item.name} : ${formatPrice(item.priceCents * item.quantity)}`,
  ),
  ...(order.shippingCents > 0 ? [`Livraison : ${formatPrice(order.shippingCents)}`] : []),
  `Total payé : ${formatPrice(order.totalCents)}`,
]

async function mailContext(orderId: string) {
  const [order, settings] = await Promise.all([getOrder(orderId), getSettings()])
  if (!order) throw new Error(`Commande ${orderId} introuvable.`)
  const { email } = settings.business
  const warning = settings.demo
    ? ['Site de démonstration : aucun argent n’a été débité et rien ne sera livré.', '']
    : []
  const toClient = (subject: string, lines: string[]) =>
    sendMail({
      to: [order.email],
      fromName: settings.name,
      replyTo: email ? { name: settings.name, address: email } : undefined,
      subject,
      text: [`Bonjour ${order.name},`, '', ...warning, ...lines, '', settings.name].join('\n'),
    })
  return { order, settings, warning, toClient }
}

const pickupLines = (
  note: string,
  business: { address: string; postalCode: string; city: string },
) =>
  [note, [business.address, business.postalCode, business.city].filter(Boolean).join(' ')].filter(
    Boolean,
  )

export async function notifyPaid(orderId: string): Promise<void> {
  const { order, settings, warning, toClient } = await mailContext(orderId)
  const destination =
    order.delivery === 'PICKUP'
      ? ['Retrait sur place.']
      : [`Livraison : ${order.address}, ${order.postalCode} ${order.city}`]
  const owners = settings.business.email
    ? [{ email: settings.business.email }]
    : await db.user.findMany({ where: { role: 'OWNER', deletedAt: null }, select: { email: true } })
  // Un échec vers l'un ne doit pas priver l'autre de son e-mail.
  const results = await Promise.allSettled([
    toClient(`Commande n° ${order.number} confirmée`, [
      `Merci, votre commande n° ${order.number} est payée.`,
      '',
      ...summary(order),
      '',
      ...destination,
      ...(order.delivery === 'PICKUP'
        ? ['Vous recevrez un e-mail quand elle sera prête.']
        : ['Vous recevrez un e-mail à l’expédition.']),
    ]),
    sendMail({
      to: owners.map((owner) => owner.email),
      fromName: settings.name,
      replyTo: { name: order.name, address: order.email },
      subject: `Nouvelle commande n° ${order.number}`,
      text: [
        ...warning,
        ...(order.stockAlert ? ['ATTENTION : vérifie le stock avant de préparer.', ''] : []),
        ...summary(order),
        '',
        ...destination,
        order.name,
        order.email,
        ...(order.phone ? [order.phone] : []),
      ].join('\n'),
    }),
  ])
  for (const result of results)
    if (result.status === 'rejected') console.error('E-mail non envoyé :', result.reason)
}

export async function notifyProgress(orderId: string): Promise<void> {
  const { order, settings, toClient } = await mailContext(orderId)
  if (order.status === 'PREPARED' && order.delivery === 'PICKUP')
    await toClient(`Commande n° ${order.number} prête à retirer`, [
      `Votre commande n° ${order.number} vous attend.`,
      ...pickupLines(settings.shop.pickupNote, settings.business),
    ])
  if (order.status === 'DONE' && order.delivery === 'SHIPPING')
    await toClient(`Commande n° ${order.number} expédiée`, [
      `Votre commande n° ${order.number} est partie à l’adresse suivante :`,
      `${order.address}, ${order.postalCode} ${order.city}`,
    ])
}
