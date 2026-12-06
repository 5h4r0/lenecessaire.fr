import { MediaLibrary } from '@/components/admin/media-library'
import { requirePage } from '@/lib/session'
import { listMedia } from '@/server/media'

export default async function MediaPage() {
  await requirePage()
  return <MediaLibrary initial={await listMedia()} />
}
