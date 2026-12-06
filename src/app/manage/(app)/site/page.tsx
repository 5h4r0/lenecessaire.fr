import { EditorDataProvider } from '@/components/admin/editor-data'
import { SiteForm } from '@/components/admin/site-form'
import { linkTargets } from '@/lib/link-targets'
import { requirePage } from '@/lib/session'
import { findMedia } from '@/server/media'
import { getSettings } from '@/server/settings'

export default async function SitePage() {
  await requirePage('OWNER')
  const [settings, targets] = await Promise.all([getSettings(), linkTargets()])
  const media = await findMedia(settings.logo ? [settings.logo] : [])
  return (
    <EditorDataProvider
      media={Object.fromEntries(media.map((item) => [item.id, item]))}
      targets={targets}
    >
      <header className="page-title">
        <h1>Réglages du site</h1>
      </header>
      <SiteForm initial={settings} />
    </EditorDataProvider>
  )
}
