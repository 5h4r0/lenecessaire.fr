import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/request'
import { listPublicDocuments } from '@/server/documents'
import { getSettings } from '@/server/settings'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if ((await getSettings()).demo) return []
  return (await listPublicDocuments())
    .filter((doc) => !doc.content.noindex)
    .map((doc) => ({ url: siteUrl() + doc.path, lastModified: doc.publishedAt }))
}
