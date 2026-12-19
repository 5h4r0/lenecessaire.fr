import type { CSSProperties, ReactNode } from 'react'
import { parsePath } from '@/core/paths'
import { siteClass, themeVariables } from '@/core/theme'
import { getSettings } from '@/server/settings'
import '@/styles/site.css'
import '@/styles/blueprint.css'

type Props = { children: ReactNode; params: Promise<{ path?: string[] }> }

export default async function SiteLayout({ children, params }: Props) {
  const [{ path }, settings] = await Promise.all([params, getSettings()])
  return (
    <html lang={parsePath(path ?? [])?.locale ?? 'fr'}>
      <body
        className={siteClass(settings.theme)}
        style={themeVariables(settings.theme) as CSSProperties}
      >
        {children}
      </body>
    </html>
  )
}
