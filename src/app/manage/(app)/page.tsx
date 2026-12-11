import Link from 'next/link'
import { findPlaceholders } from '@/core/placeholders'
import { requirePage } from '@/lib/session'
import { countUnread } from '@/server/contact'
import { db } from '@/server/db'
import { getSettings } from '@/server/settings'

export default async function Dashboard() {
  const user = await requirePage()
  const [settings, unread, documents] = await Promise.all([
    getSettings(),
    countUnread(),
    db.document.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, draft: true, online: true },
    }),
  ])
  const toComplete = documents.filter((doc) => findPlaceholders([doc.title, doc.draft]).length > 0)
  const { business, hours } = settings
  const missing = [
    !business.phone && 'ton téléphone',
    !business.email && 'ton e-mail',
    !business.city && 'ton adresse',
    !settings.logo && 'ton logo',
  ].filter(Boolean)
  const noHours = hours.week.every((day) => day.length === 0)

  return (
    <>
      <header className="page-title">
        <h1>Bonjour {user.name}</h1>
      </header>
      {documents.length === 0 && user.role === 'OWNER' && (
        <p className="success">
          Ton site est vide. <Link href="/manage/starter">Partir d'un métier</Link>
        </p>
      )}
      <div className="quick">
        <Link href="/manage/activity" className="quick-card">
          <strong>Changer mes horaires</strong>
          <span>Semaine habituelle, vacances et jours fériés</span>
        </Link>
        <Link href="/manage/content/realisations" className="quick-card">
          <strong>Ajouter une réalisation</strong>
          <span>Photos et quelques mots</span>
        </Link>
        {!user.visitor && (
          <Link href="/manage/messages" className="quick-card">
            <strong>
              {unread === 0 ? 'Aucun nouveau message' : `${unread} message(s) à lire`}
            </strong>
            <span>Envoyés depuis ton site</span>
          </Link>
        )}
      </div>
      {(toComplete.length > 0 || missing.length > 0 || noHours) && (
        <section className="panel">
          <h2>À compléter</h2>
          <ul className="list">
            {missing.length > 0 && user.role === 'OWNER' && (
              <li>
                <Link href="/manage/site">
                  <strong>Réglages du site</strong>
                  <small>Il manque {missing.join(', ')}.</small>
                </Link>
              </li>
            )}
            {noHours && (
              <li>
                <Link href="/manage/activity">
                  <strong>Horaires</strong>
                  <small>Aucun horaire saisi.</small>
                </Link>
              </li>
            )}
            {toComplete.map((doc) => (
              <li key={doc.id}>
                <Link href={`/manage/edit/${doc.id}`} prefetch={false}>
                  <strong>{doc.title}</strong>
                  <small>
                    {findPlaceholders([doc.title, doc.draft]).length} texte(s) d'exemple à remplacer
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
