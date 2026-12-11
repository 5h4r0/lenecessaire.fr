import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/request'
import { getSettings } from '@/server/settings'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { demo } = await getSettings()
  // Une démonstration ferme tout : le proxy refuse aussi les robots connus et
  // ajoute « noindex » à chaque réponse. Les pages gardent leur « noindex » au
  // cas où un robot passerait outre.
  if (demo) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', disallow: ['/manage', '/api/'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
