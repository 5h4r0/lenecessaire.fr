import { StarterForm } from '@/components/admin/starter-form'
import { requirePage } from '@/lib/session'
import { db } from '@/server/db'
import { getSettings } from '@/server/settings'
import { TRADES } from '@/starters/trades'

export default async function StarterPage() {
  await requirePage('OWNER')
  const [settings, count] = await Promise.all([getSettings(), db.document.count()])
  return (
    <>
      <header className="page-title">
        <h1>Partir d'un métier</h1>
      </header>
      {count > 0 && !settings.demo ? (
        <p className="empty">
          Ce site contient déjà des pages. Seule une démonstration peut être remplacée.
        </p>
      ) : (
        <StarterForm
          name={settings.name}
          replacing={count > 0}
          trades={TRADES.map(({ id, label, family, colors }) => ({ id, label, family, colors }))}
        />
      )}
    </>
  )
}
