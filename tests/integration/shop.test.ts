import type Stripe from 'stripe'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { deliveryCost, isShopOpen, priceSchema } from '@/core/shop'
import { listCustomers } from '@/server/customers'
import { db } from '@/server/db'
import { trashMedia } from '@/server/media'
import {
  advanceOrder,
  getOrder,
  listOrders,
  markRefunded,
  notifyPaid,
  refreshLateOrders,
  refreshOrder,
  settle,
  startCheckout,
} from '@/server/orders'
import { paymentMode, readEvent } from '@/server/payment'
import { saveProduct } from '@/server/products'
import { getSettings, saveSettings } from '@/server/settings'
import { eventBody, signEvent, startFakeStripe } from '../fake-stripe'
import { resetDatabase } from '../reset'
import { startSmtp } from '../smtp'

const secret = 'whsec_test'
let fake: Awaited<ReturnType<typeof startFakeStripe>>
let mug = ''

beforeAll(async () => {
  fake = await startFakeStripe({ port: 3112, webhookUrl: null, secret })
})
afterAll(() => fake.close())

const product = {
  name: 'Tasse',
  category: '',
  description: '',
  price: '12,50',
  stock: '1',
  previousStock: '',
  photos: [],
  online: true,
}

beforeEach(async () => {
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_local')
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', secret)
  vi.stubEnv('STRIPE_API_BASE', 'http://127.0.0.1:3112')
  await resetDatabase()
  await saveSettings({
    name: 'Boutique',
    demo: true,
    shop: { enabled: true, shipping: true, shippingCents: 590, freeFromCents: 5000 },
  })
  mug = (await saveProduct(null, product, true)).id
})
afterEach(() => vi.unstubAllEnvs())

const client = {
  name: 'Zoé',
  email: 'zoe@test.fr',
  delivery: 'PICKUP',
  terms: true,
  expectedCents: 1250,
}
const buy = (change: object = {}, cart = { [mug]: 1 }) =>
  startCheckout({ ...client, ...change }, cart, 'ip', 'http://localhost:3101')
const stock = async () =>
  (await db.product.findUniqueOrThrow({ where: { id: mug }, select: { stock: true } })).stock
const sessionOf = async (orderId: string) => {
  const row = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { stripeSessionId: true },
  })
  const session = fake.sessions.get(row.stripeSessionId ?? '')
  if (!session) throw new Error('paiement introuvable')
  return session
}
const asStripe = (session: object) => session as Stripe.Checkout.Session

describe('règles', () => {
  it('lit les prix sans erreur d’arrondi et refuse le reste', () => {
    expect(['12,50', '12.5', '19,99 €', '1 200', '0'].map((v) => priceSchema.parse(v))).toEqual([
      1250, 1250, 1999, 120000, 0,
    ])
    for (const value of ['', '-5', '1,234', 'gratuit', '1e5'])
      expect(priceSchema.safeParse(value).success).toBe(false)
  })

  it('offre la livraison à partir du seuil', async () => {
    const { shop } = await getSettings()
    expect(deliveryCost(shop, 'SHIPPING', 4999)).toBe(590)
    expect(deliveryCost(shop, 'SHIPPING', 5000)).toBe(0)
    expect(deliveryCost(shop, 'PICKUP', 100)).toBe(0)
  })

  it('refuse une clé réelle, une boutique hors démonstration et un faux Stripe distant', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_live_x')
    expect(paymentMode()).toBe('live-refused')
    await expect(buy()).rejects.toThrow('pas encore réglé')
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x')
    vi.stubEnv('STRIPE_API_BASE', 'http://pirate.test')
    expect(() => paymentMode()).toThrow('ce poste')
    const settings = await saveSettings({ ...(await getSettings()), demo: false })
    expect(isShopOpen(settings)).toBe(false)
    await expect(buy()).rejects.toThrow('fermée')
    expect(await stock()).toBe(1)
  })
})

describe('commande', () => {
  it('ne vend le dernier article qu’à un seul acheteur', async () => {
    const results = await Promise.allSettled([buy(), buy(), buy(), buy()])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(await stock()).toBe(0)
    expect(await db.order.count()).toBe(1)
  })

  it('fait payer le montant du serveur, jamais celui du navigateur', async () => {
    await expect(buy({ expectedCents: 1 })).rejects.toThrow('prix a changé')
    expect(await stock()).toBe(1)
    await buy({
      delivery: 'SHIPPING',
      address: '1 rue A',
      postalCode: '28000',
      city: 'Chartres',
      expectedCents: 1840,
    })
    expect([...fake.sessions.values()].at(-1)?.amount_total).toBe(1840)
  })

  it('exige une adresse pour livrer et un mode proposé', async () => {
    await expect(buy({ delivery: 'SHIPPING', expectedCents: 1840 })).rejects.toThrow('adresse')
    await expect(buy({ terms: false })).rejects.toThrow('conditions')
    const settings = await getSettings()
    await saveSettings({ ...settings, shop: { ...settings.shop, pickup: false } })
    await expect(buy()).rejects.toThrow('proposé')
  })

  it('refuse un produit caché et annule toute la commande', async () => {
    const hidden = await saveProduct(null, { ...product, name: 'Caché', online: false }, true)
    await expect(buy({ expectedCents: 2500 }, { [mug]: 1, [hidden.id]: 1 })).rejects.toThrow(
      'Caché',
    )
    expect(await stock()).toBe(1)
  })

  it('rend le stock si Stripe est en panne', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    vi.stubEnv('STRIPE_API_BASE', 'http://127.0.0.1:9')
    await expect(buy()).rejects.toThrow('Rien n’a été débité')
    expect(await stock()).toBe(1)
  })
})

describe('paiement', () => {
  it('n’est validé qu’une fois, même notifié plusieurs fois à la suite ou ensemble', async () => {
    const { orderId } = await buy()
    expect(await refreshOrder(orderId)).toMatchObject({ paid: false })
    const session = fake.pay(await sessionOf(orderId))
    const results = await Promise.all([1, 2, 3].map(() => settle(asStripe(session))))
    expect(results.filter((result) => result?.paid)).toHaveLength(1)
    expect(await stock()).toBe(0)
    expect((await getOrder(orderId))?.status).toBe('PAID')
  })

  it('refuse un montant, une devise ou un mode inattendu', async () => {
    const { orderId } = await buy()
    const session = fake.pay(await sessionOf(orderId))
    for (const change of [{ amount_total: 1 }, { currency: 'usd' }, { livemode: true }])
      await expect(settle(asStripe({ ...session, ...change }))).rejects.toThrow('inattendu')
    expect(await settle(asStripe({ ...session, id: 'cs_autre' }))).toBeNull()
    expect((await getOrder(orderId))?.status).toBe('PENDING')
  })

  it('abandonné, rend le stock une seule fois', async () => {
    const { orderId } = await buy()
    expect(await stock()).toBe(0)
    expect(await refreshOrder(orderId, true)).toMatchObject({ released: true })
    await settle(asStripe(await sessionOf(orderId)))
    expect(await stock()).toBe(1)
    expect(await listOrders()).toHaveLength(0)
  })

  it('passé le délai, interroge Stripe avant de rendre le stock', async () => {
    const paid = await buy()
    fake.pay(await sessionOf(paid.orderId))
    await db.product.update({ where: { id: mug }, data: { stock: 1 } })
    const dropped = await buy()
    await db.order.updateMany({ data: { expiresAt: new Date(0) } })
    await refreshLateOrders()
    expect((await getOrder(paid.orderId))?.status).toBe('PAID')
    expect((await getOrder(dropped.orderId))?.status).toBe('CANCELLED')
    expect(await stock()).toBe(1)
  })

  it('arrivé après l’abandon, garde la vente et alerte le vendeur', async () => {
    const { orderId } = await buy()
    const session = await sessionOf(orderId)
    await refreshOrder(orderId, true)
    expect(await settle(asStripe(fake.pay(session)))).toMatchObject({ paid: true })
    expect(await getOrder(orderId)).toMatchObject({ status: 'PAID', stockAlert: true })
    expect(await stock()).toBe(0)
  })

  it('n’accepte qu’une notification signée et récente', () => {
    const body = eventBody('checkout.session.completed', {})
    expect(readEvent(body, signEvent(body, secret)).type).toBe('checkout.session.completed')
    expect(() => readEvent(body, signEvent(body, 'autre'))).toThrow()
    expect(() => readEvent(`${body} `, signEvent(body, secret))).toThrow()
    expect(() => readEvent(body, signEvent(body, secret, 1))).toThrow()
  })

  it('suit les étapes dans l’ordre, jusqu’au remboursement', async () => {
    const { orderId } = await buy()
    await expect(advanceOrder(orderId, 'PREPARED')).rejects.toThrow('changé')
    const session = fake.pay(await sessionOf(orderId))
    await settle(asStripe(session))
    await expect(advanceOrder(orderId, 'DONE')).rejects.toThrow('changé')
    await advanceOrder(orderId, 'PREPARED')
    await advanceOrder(orderId, 'DONE')
    await markRefunded(session.payment_intent ?? '')
    expect((await getOrder(orderId))?.status).toBe('REFUNDED')
  })

  it('prévient le client et le vendeur', async () => {
    vi.stubEnv('SMTP_HOST', '127.0.0.1')
    vi.stubEnv('SMTP_PORT', '2527')
    vi.stubEnv('MAIL_FROM', 'contact@site.test')
    const settings = await getSettings()
    await saveSettings({ ...settings, business: { ...settings.business, email: 'pro@test.fr' } })
    const { orderId } = await buy()
    const smtp = await startSmtp(2527)
    await notifyPaid(orderId).finally(() => smtp.close())
    expect(smtp.received.flatMap((mail) => mail.to).sort()).toEqual(['pro@test.fr', 'zoe@test.fr'])
    for (const mail of smtp.received) {
      expect(mail.text).toContain('1 × Tasse')
      expect(mail.text).toContain('aucun argent')
    }
  })
})

describe('produits', () => {
  it('modifier une fiche n’efface pas une vente faite entre-temps', async () => {
    await buy()
    await saveProduct(mug, { ...product, name: 'Tasse bleue', previousStock: '1' }, true)
    expect(await stock()).toBe(0)
    await expect(
      saveProduct(mug, { ...product, stock: '5', previousStock: '1' }, true),
    ).rejects.toThrow('stock a changé')
    await saveProduct(mug, { ...product, stock: '5', previousStock: '0' }, true)
    expect(await stock()).toBe(5)
  })

  it('changer un produit ne change pas les anciennes commandes', async () => {
    const { orderId } = await buy()
    await saveProduct(mug, { ...product, name: 'Autre', price: '99', previousStock: '1' }, true)
    expect((await getOrder(orderId))?.items[0]).toMatchObject({ name: 'Tasse', priceCents: 1250 })
  })

  it('protège une photo utilisée', async () => {
    const media = await db.media.create({
      data: { kind: 'IMAGE', name: 'a', mime: 'image/png', ext: 'png', size: 1 },
      select: { id: true },
    })
    await saveProduct(null, { ...product, name: 'Vase', photos: [media.id] }, true)
    await expect(trashMedia(media.id)).rejects.toThrow('Vase')
  })
})

describe('clients', () => {
  const day = (value: number) => new Date(Date.UTC(2026, 0, value))
  const order = (data: object) =>
    db.order.create({
      data: {
        name: 'Zoé',
        email: 'zoe@test.fr',
        delivery: 'PICKUP',
        status: 'DONE',
        shippingCents: 0,
        totalCents: 1000,
        expiresAt: day(1),
        ...data,
      },
      select: { number: true },
    })

  it('regroupe les commandes payées par e-mail, avec les dernières coordonnées', async () => {
    const first = await order({
      createdAt: day(1),
      phone: '06 39 98 00 01',
      delivery: 'SHIPPING',
      address: '1 rue du Four',
      postalCode: '28000',
      city: 'Chartres',
    })
    const refunded = await order({ createdAt: day(2), status: 'REFUNDED', totalCents: 9000 })
    const last = await order({
      createdAt: day(3),
      name: 'Zoé Martin',
      email: 'Zoe@Test.fr',
      status: 'PAID',
      totalCents: 500,
    })
    await order({ createdAt: day(2), name: 'Luc', email: 'luc@test.fr' })
    // Jamais payées : ces personnes ne sont pas des clients.
    await order({ email: 'attente@test.fr', status: 'PENDING' })
    await order({ email: 'abandon@test.fr', status: 'CANCELLED' })

    const customers = await listCustomers()
    expect(customers.map((customer) => customer.email)).toEqual(['zoe@test.fr', 'luc@test.fr'])
    expect(customers[0]).toEqual({
      email: 'zoe@test.fr',
      name: 'Zoé Martin',
      phone: '06 39 98 00 01',
      address: '1 rue du Four, 28000 Chartres',
      orders: [last.number, refunded.number, first.number],
      refunded: 1,
      spentCents: 1500,
      lastOrderAt: day(3),
    })
    expect(customers[1]).toMatchObject({ address: '', phone: '', refunded: 0 })
  })
})
