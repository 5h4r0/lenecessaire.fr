import 'server-only'
import type { LinkTarget } from '@/components/admin/editor-data'
import { documentPath } from '@/core/paths'
import { listDocuments } from '@/server/documents'

export async function linkTargets(): Promise<LinkTarget[]> {
  const lists = await Promise.all(
    (['PAGE', 'SERVICE', 'PROJECT', 'POST'] as const).map((type) => listDocuments(type)),
  )
  return lists.flat().map((doc) => ({
    id: doc.id,
    title: doc.title,
    path: documentPath(doc),
    online: doc.online,
    locale: doc.locale,
  }))
}
