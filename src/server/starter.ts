import 'server-only'
import type { Block } from '@/blocks/schema'
import { UserError } from '@/core/errors'
import type { DocumentKind } from '@/core/paths'
import { slugify } from '@/core/slug'
import {
  aboutBlocks,
  contactBlocks,
  galleryBlocks,
  homeBlocks,
  LAYOUTS,
  legalBlocks,
  projectBlocks,
  serviceBlocks,
  servicesBlocks,
} from '@/starters/layouts'
import { SAMPLE_PRODUCTS } from '@/starters/products'
import { findTrade } from '@/starters/trades'
import { db } from './db'
import { createDocument, publishDocument } from './documents'
import { getSettings, saveSettings } from './settings'

type Input = { trade: string; name: string; demo: boolean; authorId: string | null }

/** Pages créées, par rôle : la démonstration les remplit ensuite. */
export type StarterPages = {
  home: string
  services: string
  about: string
  contact: string
  legal: string
  /** Chaîne vide si la mise en page n'a pas de galerie. */
  gallery: string
}

/**
 * Crée un site complet pour un métier. Refuse de remplacer un site existant,
 * sauf s'il est en démonstration.
 */
export async function applyStarter({
  trade: tradeId,
  name,
  demo,
  authorId,
}: Input): Promise<StarterPages> {
  const trade = findTrade(tradeId)
  if (!trade) throw new UserError('Métier inconnu.')
  const layout = LAYOUTS[trade.layout]

  if ((await db.document.count()) > 0) {
    if (!(await getSettings()).demo)
      throw new UserError(
        'Ce site contient déjà des pages. Seule une démonstration peut être remplacée.',
      )
    await db.document.deleteMany()
    await db.importedItem.deleteMany()
    // Commandes d'essai : la boutique n'ouvre que sur une démonstration.
    await db.order.deleteMany()
    await db.product.deleteMany()
  }

  const ids: string[] = []
  const create = async (
    type: DocumentKind,
    title: string,
    options: { slug?: string; isHome?: boolean; excerpt?: string } = {},
  ) => {
    const doc = await createDocument({
      type,
      title,
      slug: options.slug,
      isHome: options.isHome,
      content: { excerpt: options.excerpt },
    })
    ids.push(doc.id)
    return doc.id
  }
  // Les pages se lient par identifiant : on les crée, puis on les remplit.
  const fill = async (id: string, blocks: Block[]) => {
    const doc = await db.document.findUniqueOrThrow({ where: { id }, select: { draft: true } })
    await db.document.update({
      where: { id },
      data: { draft: { ...(doc.draft as object), blocks } },
    })
  }

  const contact = await create('PAGE', 'Contact')
  const about = await create('PAGE', 'À propos')
  const legal = await create('PAGE', 'Mentions légales')
  const gallery = layout.gallery
    ? await create('PAGE', layout.gallery, { slug: 'nos-realisations' })
    : ''
  const services = await create('PAGE', layout.services)
  const home = await create('PAGE', 'Accueil', { isHome: true })
  const links = { contact, about, services, gallery }

  for (const [title, description] of trade.services.toReversed()) {
    const id = await create('SERVICE', title, { excerpt: description })
    await fill(id, serviceBlocks(trade, description, links))
  }
  if (layout.gallery) {
    await fill(await create('PROJECT', 'Exemple de réalisation'), projectBlocks())
    await fill(gallery, galleryBlocks())
  }
  await fill(home, homeBlocks(trade, links))
  await fill(services, servicesBlocks(trade, links))
  await fill(about, aboutBlocks(links))
  await fill(contact, contactBlocks())
  await fill(legal, legalBlocks())

  const [primary, accent, background] = trade.colors
  const [headingFont, bodyFont] = layout.fonts
  const entry = (label: string, id: string) => ({ label, href: `doc:${id}` })
  const withShop = demo && trade.id === 'boutique'
  if (withShop)
    await db.product.createMany({
      data: SAMPLE_PRODUCTS.map(([name, category, priceCents, stock, description]) => ({
        name,
        slug: slugify(name),
        category,
        priceCents,
        stock,
        description,
        online: true,
      })),
    })
  await saveSettings({
    name,
    tagline: trade.headline,
    demo,
    business: { schemaType: trade.schemaType },
    shop: withShop
      ? { enabled: true, shipping: true, shippingCents: 590, freeFromCents: 6000 }
      : undefined,
    theme: {
      primary,
      accent,
      background,
      headingFont,
      bodyFont,
      radius: layout.radius,
      style: layout.style,
    },
    menus: {
      fr: {
        header: [
          entry(layout.services, services),
          ...(layout.gallery ? [entry(layout.gallery, gallery)] : []),
          entry('À propos', about),
          // Style Artisan : ce dernier lien devient le bouton d'action du menu.
          entry(layout.style === 'artisan' ? layout.action : 'Contact', contact),
        ],
        footer: [entry('Contact', contact), entry('Mentions légales', legal)],
      },
    },
  })
  if (demo) for (const id of ids) await publishDocument(id, authorId)
  return { home, services, about, contact, legal, gallery }
}
