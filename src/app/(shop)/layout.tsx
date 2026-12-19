import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import { siteClass, themeVariables } from '@/core/theme'
import { siteUrl } from '@/lib/request'
import { getSettings } from '@/server/settings'
import '@/styles/site.css'
import '@/styles/blueprint.css'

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
      <body
        className={siteClass(settings.theme)}
        style={themeVariables(settings.theme) as CSSProperties}
      >
        {children}
      </body>
    </html>
  )
}
