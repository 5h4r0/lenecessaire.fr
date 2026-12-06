import type { MetadataRoute } from 'next'
import { isShopOpen } from '@/core/shop'
import { siteUrl } from '@/lib/request'
import { listPublicDocuments } from '@/server/documents'
import { listPublicProducts } from '@/server/products'
import { getSettings } from '@/server/settings'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getSettings()
  if (settings.demo) return []
  const shop = isShopOpen(settings)
    ? (await listPublicProducts()).map((product) => ({
        url: `${siteUrl()}/boutique/${product.slug}`,
        lastModified: product.updatedAt,
      }))
    : []
  const pages = (await listPublicDocuments())
    .filter((doc) => !doc.content.noindex)
    .map((doc) => ({ url: siteUrl() + doc.path, lastModified: doc.publishedAt }))
  return [...pages, ...shop]
}
