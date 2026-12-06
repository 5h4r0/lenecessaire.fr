import { ActivityForm } from '@/components/admin/activity-form'
import { EditorDataProvider } from '@/components/admin/editor-data'
import { requirePage } from '@/lib/session'
import { findMedia } from '@/server/media'
import { getSettings } from '@/server/settings'

export default async function ActivityPage() {
  await requirePage()
  const { hours, team, reviews } = await getSettings()
  const media = await findMedia(team.map((person) => person.photo).filter((id) => id !== null))
  return (
    <EditorDataProvider
      media={Object.fromEntries(media.map((item) => [item.id, item]))}
      targets={[]}
    >
      <header className="page-title">
        <h1>Mon activité</h1>
      </header>
      <ActivityForm initial={{ hours, team, reviews }} />
    </EditorDataProvider>
  )
}
