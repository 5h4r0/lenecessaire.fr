import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CreateDocument } from '@/components/admin/create-document'
import { UntrashButton } from '@/components/admin/untrash-button'
import { documentPath } from '@/core/paths'
import { KINDS, kindFromSlug } from '@/lib/kinds'
import { requirePage } from '@/lib/session'
import { listDocuments } from '@/server/documents'

const format = new Intl.DateTimeFormat('fr', { dateStyle: 'medium', timeZone: 'Europe/Paris' })

export default async function ContentPage({ params }: { params: Promise<{ kind: string }> }) {
  const user = await requirePage()
  const type = kindFromSlug((await params).kind)
  if (!type) notFound()
  const [items, trashed] = await Promise.all([listDocuments(type), listDocuments(type, true)])
  const kind = KINDS[type]
  return (
    <>
      <header className="page-title">
        <h1>{kind.plural}</h1>
        {(type !== 'PAGE' || user.role === 'OWNER') && (
          <CreateDocument type={type} label={kind.create} />
        )}
      </header>
      {items.length === 0 ? (
        <p className="empty">{kind.empty}</p>
      ) : (
        <ul className="list">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={`/manage/edit/${item.id}`} prefetch={false}>
                <strong>{item.title}</strong>
                <small>
                  {documentPath(item)} · modifiée le {format.format(item.updatedAt)}
                </small>
              </Link>
              {item.locale !== 'fr' && <span className="badge">{item.locale.toUpperCase()}</span>}
              <span className={item.online ? 'status status-on' : 'status'}>
                {item.online ? 'En ligne' : 'Brouillon'}
              </span>
            </li>
          ))}
        </ul>
      )}
      {trashed.length > 0 && (
        <details className="group">
          <summary>Corbeille ({trashed.length})</summary>
          <ul className="list">
            {trashed.map((item) => (
              <li key={item.id}>
                <span>{item.title}</span>
                <UntrashButton id={item.id} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}
