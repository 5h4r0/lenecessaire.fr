import 'server-only'
import type { CollectionItem, ProductItem, RenderContext } from '@/blocks/context'
import type { Locale, SiteSettingsData } from '@/core/settings'
import { isShopOpen } from '@/core/shop'
import { listPublicDocuments, type PublicDocument } from './documents'
import { findMedia } from './media'
import { listPublicProducts } from './products'

const UUIDS = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g
const idsIn = (value: unknown): string[] => JSON.stringify(value).match(UUIDS) ?? []

function toItem(doc: PublicDocument): CollectionItem | null {
  if (doc.type === 'PAGE') return null
  return {
    id: doc.id,
    type: doc.type,
    title: doc.title,
    excerpt: doc.content.excerpt,
    path: doc.path,
    cover: doc.content.cover,
    date: doc.publishedAt.toISOString(),
    terms: doc.terms.filter((term) => term.kind === 'CATEGORY').map((term) => term.name),
  }
}

/** La boutique n'existe qu'en français pour le moment. */
async function listItems(locale: Locale, settings: SiteSettingsData): Promise<ProductItem[]> {
  if (locale !== 'fr' || !isShopOpen(settings)) return []
  return (await listPublicProducts()).map((product) => ({
    id: product.id,
    name: product.name,
    path: `/boutique/${product.slug}`,
    priceCents: product.priceCents,
    photo: product.photos[0] ?? null,
    soldOut: product.stock === 0,
  }))
}

export async function buildContext(
  locale: Locale,
  settings: SiteSettingsData,
  content: unknown,
  editing = false,
): Promise<RenderContext & { documents: PublicDocument[] }> {
  const [documents, products] = await Promise.all([
    listPublicDocuments(),
    listItems(locale, settings),
  ])
  const items = documents
    .filter((doc) => doc.locale === locale)
    .map(toItem)
    .filter((item) => item !== null)
  const { logo, team } = settings
  const media = await findMedia([
    ...new Set([
      ...idsIn(content),
      ...idsIn([logo, team]),
      ...idsIn(items.map((i) => i.cover)),
      ...idsIn(products.map((p) => p.photo)),
    ]),
  ])
  return {
    locale,
    settings,
    editing,
    items,
    products,
    documents,
    media: Object.fromEntries(media.map((item) => [item.id, item])),
    links: Object.fromEntries(documents.map((doc) => [doc.id, doc.path])),
  }
}
