import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/request'
import { getSettings } from '@/server/settings'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { demo } = await getSettings()
  // En démonstration, les pages portent « noindex » : il faut que Google puisse
  // les lire pour voir cette consigne, donc on ne bloque pas leur visite.
  return {
    rules: { userAgent: '*', disallow: ['/manage', '/api/'] },
    ...(demo ? {} : { sitemap: `${siteUrl()}/sitemap.xml` }),
  }
}
