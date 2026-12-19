import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_ACCOUNT } from '@/core/demo-account'
import { findPlaceholders } from '@/core/placeholders'
import { isShopOpen } from '@/core/shop'
import { DEMOS } from '@/demo'
import { createPasswordReset, login, userFromToken } from '@/server/auth'
import { db } from '@/server/db'
import { seedDemo } from '@/server/demo'
import * as documents from '@/server/documents'
import { sendMail } from '@/server/mail'
import { listOrders } from '@/server/orders'
import { buildContext } from '@/server/render-context'
import { getSettings, saveSettings } from '@/server/settings'
import { applyStarter } from '@/server/starter'
import { resetDatabase } from '../reset'

const seed = (id: string) => {
  const client = DEMOS[id]
  if (!client) throw new Error(id)
  return seedDemo(client, path.resolve('demo/photos', id))
}

const snapshot = async () => ({
  documents: await db.document.count(),
  media: await db.media.count(),
  products: await db.product.count(),
  orders: await db.order.count(),
  messages: await db.contactMessage.count(),
  files: (await readdir(path.resolve('data/test/media'))).length,
})

beforeEach(async () => {
  await resetDatabase()
  await saveSettings({ name: 'Test' })
})

describe('démonstrations', () => {
  it.each(Object.keys(DEMOS))('%s remplit toutes les pages, sans texte à compléter', async (id) => {
    await seed(id)
    const settings = await getSettings()
    expect(settings.demo).toBe(true)
    expect(findPlaceholders(settings)).toEqual([])

    const pages = await documents.listPublicDocuments()
    expect(findPlaceholders(pages.map((page) => [page.title, page.content]))).toEqual([])
    expect(pages.filter((page) => page.isHome)).toHaveLength(1)

    // Chaque lien et chaque image visent une page ou un média qui existent.
    const ids = new Set(pages.map((page) => page.id))
    const text = JSON.stringify([pages.map((page) => page.content), settings])
    for (const [, doc] of text.matchAll(/doc:([0-9a-f-]{36})/g))
      expect(ids.has(doc as string)).toBe(true)
    const media = new Set((await db.media.findMany({ select: { id: true } })).map((m) => m.id))
    const used = [...text.matchAll(/"(?:image|cover|photo)":"([0-9a-f-]{36})"/g)].map(([, m]) => m)
    expect(used.length).toBeGreaterThan(3)
    for (const m of used) expect(media.has(m as string)).toBe(true)
  })

  it('ouvre la boutique de la démo boutique, avec ses photos', async () => {
    await seed('boutique')
    expect(isShopOpen(await getSettings())).toBe(true)
    const products = await db.product.findMany({ select: { photos: true, online: true } })
    expect(products.length).toBeGreaterThan(3)
    for (const product of products) expect(product.photos.length).toBeGreaterThan(0)
  })

  it.each(Object.keys(DEMOS))(
    '%s a une trentaine de ventes et une vingtaine de clients',
    async (id) => {
      await seed(id)
      const { shop } = await getSettings()
      const orders = await listOrders()
      expect(orders).toHaveLength(30)
      expect(new Set(orders.map((order) => order.email)).size).toBe(20)
      for (const order of orders) {
        // Une fausse vente ne doit jamais prévenir une vraie personne.
        expect(order.email).toMatch(/^[a-z.]+@example\.com$/)
        expect(order.createdAt.getTime()).toBeLessThan(Date.now())
        expect(shop.shipping || order.delivery === 'PICKUP').toBe(true)
        expect(new Set(order.items.map((item) => item.name)).size).toBe(order.items.length)
        const sum = order.items.reduce((total, item) => total + item.priceCents * item.quantity, 0)
        expect(order.totalCents).toBe(sum + order.shippingCents)
      }
      // Aucune vente en attente : elle serait aussitôt annulée, faute de paiement.
      expect(new Set(orders.map((order) => order.status))).toEqual(
        new Set(['PAID', 'PREPARED', 'DONE', 'REFUNDED']),
      )
      const next = await db.order.create({
        data: {
          name: 'Suite',
          email: 'suite@test.fr',
          delivery: 'PICKUP',
          shippingCents: 0,
          totalCents: 100,
          expiresAt: new Date(),
        },
        select: { number: true },
      })
      expect(next.number).toBe(31)
    },
  )

  it('n’envoie aucun e-mail aux faux clients, même sans envoi réglé', async () => {
    const mail = { fromName: 'Test', subject: 'Test', text: 'Test' }
    vi.stubEnv('SMTP_HOST', '')
    await expect(sendMail({ ...mail, to: ['agathe.perrin@example.com'] })).resolves.toBeUndefined()
    await expect(sendMail({ ...mail, to: ['client@test.fr'] })).rejects.toThrow('non réglé')
    vi.unstubAllEnvs()
  })

  it('remet à neuf sans accumuler de fichiers', async () => {
    await seed('boutique')
    const first = await snapshot()
    await db.contactMessage.create({
      data: { name: 'Visiteur', email: 'v@example.com', message: 'Bonjour' },
    })
    await documents.createDocument({ type: 'PAGE', title: 'Page d’un visiteur' })
    await seed('boutique')
    expect(await snapshot()).toEqual(first)
    expect(await db.contactMessage.count({ where: { name: 'Visiteur' } })).toBe(0)
  })

  it('garde l’e-mail du site, qui reçoit les messages', async () => {
    await saveSettings({ name: 'Test', business: { email: 'patron@example.com' } })
    await seed('macon')
    expect((await getSettings()).business.email).toBe('patron@example.com')
  })

  it('ne remplace jamais un vrai site', async () => {
    await documents.createDocument({ type: 'PAGE', title: 'Mon travail' })
    await expect(seed('macon')).rejects.toThrow('pas une démonstration')
    expect(await db.document.count()).toBe(1)
  })

  it('donne le style Artisan aux métiers du bâtiment', async () => {
    await applyStarter({ trade: 'macon', name: 'Test', demo: true, authorId: null })
    expect((await getSettings()).theme.style).toBe('artisan')
  })

  it('ouvre le comptoir du maçon et montre ses produits à l’accueil, en français seulement', async () => {
    await seed('macon')
    const settings = await getSettings()
    expect(settings.theme.style).toBe('blueprint')
    const home = (await documents.listPublicDocuments()).find((page) => page.isHome)
    const hero = home?.content.blocks.find((block) => block.type === 'hero')
    expect(hero?.type === 'hero' && hero.facts.length).toBe(3)

    const { products, media } = await buildContext('fr', settings, home?.content)
    expect(products).toHaveLength(23)
    for (const product of products) expect(media[product.photo ?? '']).toBeDefined()
    expect((await buildContext('en', settings, null)).products).toEqual([])
    const closed = { ...settings, shop: { ...settings.shop, enabled: false } }
    expect((await buildContext('fr', closed, null)).products).toEqual([])
  })

  it('donne la même charte aux deux démonstrations', async () => {
    await seed('macon')
    const { theme } = await getSettings()
    await seed('boutique')
    expect((await getSettings()).theme).toEqual(theme)
  })

  it('ouvre un compte de visite partagé, que les erreurs des autres ne bloquent pas', async () => {
    await seed('macon')
    const { email, password } = DEMO_ACCOUNT
    for (let i = 0; i < 12; i++)
      await expect(login({ email, password: 'faux', code: '' }, `ip-${i}`)).rejects.toThrow()
    const result = await login({ email, password, code: '' }, 'ip')
    if (result.status !== 'ok') throw new Error('connexion attendue')
    expect(await userFromToken(result.token)).toMatchObject({ role: 'EDITOR', visitor: true })
    expect(await createPasswordReset(email)).toBeNull()

    await db.user.update({ where: { email }, data: { passwordHash: 'x', deletedAt: new Date() } })
    await seed('macon')
    expect(await userFromToken(result.token)).toBeNull()
    expect((await login({ email, password, code: '' }, 'ip')).status).toBe('ok')
    expect(await db.user.count({ where: { email } })).toBe(1)
  })
})
