import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import { themeVariables } from '@/core/theme'
import { siteUrl } from '@/lib/request'
import { getSettings } from '@/server/settings'
import '@/styles/site.css'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: settings.name, template: `%s · ${settings.name}` },
    robots: settings.demo ? { index: false, follow: false } : undefined,
  }
}

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings()
  return (
    <html lang="fr">
      <body className="site" style={themeVariables(settings.theme) as CSSProperties}>
        {children}
      </body>
    </html>
  )
}
