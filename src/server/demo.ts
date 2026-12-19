import 'server-only'
import { readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { createBlock } from '@/blocks/registry'
import type { Block } from '@/blocks/schema'
import { DEMO_ACCOUNT } from '@/core/demo-account'
import { UserError } from '@/core/errors'
import { richTextFrom } from '@/core/rich-text'
import { slugify } from '@/core/slug'
import { buildOrders, customerEmail, customerPhone } from '@/demo/sales'
import type { DemoClient, DemoEntry } from '@/demo/types'
import { LAYOUTS, link } from '@/starters/layouts'
import { findTrade } from '@/starters/trades'
import { db } from './db'
import { createDocument, publishDocument } from './documents'
import { storeMedia } from './media'
import { hashPassword } from './secrets'
import { getSettings, patchSettings } from './settings'
import { applyStarter, type StarterPages } from './starter'

const DAY = 24 * 60 * 60 * 1000

const mediaRoot = () =>
  path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? './data', 'media')

/**
 * Remplit un site avec un faux client, ou le remet à neuf. Refusé sur un vrai
 * site : seul un site vide ou en démonstration peut être remplacé.
 */
export async function seedDemo(client: DemoClient, photosDir: string): Promise<void> {
  const trade = findTrade(client.trade)
  if (!trade) throw new UserError(`Métier inconnu : ${client.trade}.`)
  const settings = await getSettings()
  const [documents, media, products] = await Promise.all([
    db.document.count(),
    db.media.count(),
    db.product.count(),
  ])
  if (!settings.demo && documents + media + products > 0)
    throw new UserError('Ce site n’est pas une démonstration : il ne sera pas remplacé.')

  await clearDemo()
  await resetDemoAccount()
  const pages = await applyStarter({
    trade: trade.id,
    name: client.name,
    demo: true,
    authorId: null,
  })
  // Le métier a posé ses propres fiches et produits d'exemple : la démo a les siens.
  await db.document.deleteMany({ where: { type: { in: ['SERVICE', 'PROJECT'] } } })
  await db.product.deleteMany()

  const photos = new Map<string, string>()
  for (const [key, alt] of Object.entries<string>(client.photos)) {
    const bytes = await readFile(path.join(photosDir, `${key}.jpg`))
    photos.set(key, (await storeMedia(bytes, `${key}.jpg`, alt)).id)
  }
  const photo = (key: string): string => {
    const id = photos.get(key)
    if (!id) throw new Error(`Photo inconnue : ${key}`)
    return id
  }

  const { theme, shop } = await getSettings()
  await patchSettings({
    name: client.name,
    tagline: client.tagline,
    theme: { ...theme, ...client.theme },
    shop: { ...shop, ...client.shop },
    business: { ...client.business, email: settings.business.email, schemaType: trade.schemaType },
    hours: { ...client.hours, periods: [] },
    team: client.team.map((person) => ({
      ...person,
      photo: person.photo ? photo(person.photo) : null,
    })),
    reviews: client.reviews.map((review) => ({ ...review, source: '' })),
  })

  const ending = LAYOUTS[trade.layout]
  const action = link(ending.action, pages.contact)
  // L'ordre d'affichage suit la publication, la plus récente d'abord.
  for (const service of client.services.toReversed())
    await addEntry('SERVICE', service, photo, [
      ...entryBlocks(service, photo),
      createBlock('cta', { title: ending.ending, primary: action }),
    ])
  for (const project of client.projects.toReversed())
    await addEntry('PROJECT', project, photo, [
      ...entryBlocks(project, photo),
      createBlock('gallery', { images: project.images.map(photo) }),
    ])

  for (const { daysAgo, ...post } of client.posts) {
    const id = await addEntry('POST', post, photo, entryBlocks(post, photo))
    await db.version.updateMany({
      where: { documentId: id },
      data: { publishedAt: new Date(Date.now() - daysAgo * DAY) },
    })
  }

  for (const [role, blocks] of Object.entries(client.pages({ pages, photo }))) {
    const id = pages[role as keyof StarterPages]
    if (!id || !blocks) continue
    await fill(id, blocks)
    await publishDocument(id, null)
  }

  for (const product of client.products)
    await db.product.create({
      data: {
        ...product,
        slug: slugify(product.name),
        photos: product.photos.map(photo),
        online: true,
      },
    })
  await addSales(client)
}

/** Clients, ventes et messages : le back-office d'un commerce qui tourne. */
async function addSales({ customers, messages }: DemoClient) {
  const [{ shop }, products] = await Promise.all([
    getSettings(),
    db.product.findMany({
      orderBy: { slug: 'asc' },
      select: { id: true, name: true, priceCents: true },
    }),
  ])
  const orders = buildOrders(customers, products, shop, new Date())
  for (const { items, ...order } of orders)
    await db.order.create({ data: { ...order, items: { create: items } }, select: { id: true } })
  // Numéros donnés à la main : la prochaine vraie commande doit prendre la suite.
  await db.$queryRaw`
    SELECT setval(pg_get_serial_sequence('orders', 'number'), ${orders.length}::bigint)::text`

  for (const { customer, daysAgo, text } of messages) {
    const author = customers[customer]
    if (!author) throw new Error(`Client inconnu : ${customer}`)
    const createdAt = new Date(Date.now() - daysAgo * DAY)
    await db.contactMessage.create({
      data: {
        name: author.name,
        email: customerEmail(author),
        phone: customerPhone(customer),
        message: text,
        createdAt,
        readAt: daysAgo > 3 ? createdAt : null,
      },
      select: { id: true },
    })
  }
}

/**
 * Efface ce que les visiteurs d'une démo ont pu créer. Suppression définitive,
 * fichiers compris : une remise à neuf chaque nuit ne doit pas remplir le disque.
 * Les comptes restent.
 */
async function clearDemo() {
  const media = await db.media.findMany({ select: { id: true } })
  await db.$transaction([
    db.order.deleteMany(),
    db.product.deleteMany(),
    db.contactMessage.deleteMany(),
    db.redirect.deleteMany(),
    db.document.deleteMany(),
    db.term.deleteMany(),
    db.importedItem.deleteMany(),
    db.media.deleteMany(),
  ])
  for (const { id } of media) await rm(path.join(mediaRoot(), id), { recursive: true, force: true })
}

const entryBlocks = (entry: DemoEntry<string>, photo: (key: string) => string): Block[] => [
  createBlock('text', { body: richTextFrom(...entry.body) }),
  createBlock('image', { image: photo(entry.cover), size: 'wide' }),
]

async function addEntry(
  type: 'SERVICE' | 'PROJECT' | 'POST',
  entry: DemoEntry<string>,
  photo: (key: string) => string,
  blocks: Block[],
): Promise<string> {
  const doc = await createDocument({
    type,
    title: entry.title,
    content: { excerpt: entry.excerpt, cover: photo(entry.cover), blocks },
  })
  await publishDocument(doc.id, null)
  return doc.id
}

async function fill(id: string, blocks: Block[]) {
  const doc = await db.document.findUniqueOrThrow({ where: { id }, select: { draft: true } })
  await db.document.update({
    where: { id },
    data: { draft: { ...(doc.draft as object), blocks } },
  })
}

/** Le compte public de la démonstration, remis à son mot de passe affiché. */
async function resetDemoAccount() {
  const { email, name, password } = DEMO_ACCOUNT
  const fresh = {
    name,
    role: 'EDITOR' as const,
    passwordHash: await hashPassword(password),
    totpSecret: null,
    totpLastStep: 0,
    recoveryCodes: [],
    deletedAt: null,
  }
  const { id } = await db.user.upsert({
    where: { email },
    create: { email, ...fresh },
    update: fresh,
    select: { id: true },
  })
  await db.session.deleteMany({ where: { userId: id } })
}
