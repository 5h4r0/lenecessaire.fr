import Link from 'next/link'
import { formatPrice } from '@/core/shop'
import { requirePage } from '@/lib/session'
import { listCustomers } from '@/server/customers'

const format = new Intl.DateTimeFormat('fr', { dateStyle: 'long', timeZone: 'Europe/Paris' })

export default async function CustomersPage() {
  await requirePage('STAFF')
  const customers = await listCustomers()
  return (
    <>
      <header className="page-title">
        <h1>Clients</h1>
      </header>
      <p className="help">
        Les personnes qui ont payé au moins une commande, la plus récente d’abord. Le total ne
        compte pas les commandes remboursées.
      </p>
      {customers.length === 0 && (
        <p className="empty">Tes clients arriveront ici après leur première commande.</p>
      )}
      {customers.map(({ email, name, phone, address, orders, refunded, spentCents, ...rest }) => (
        <article className="panel message" key={email}>
          <header>
            <strong>{name}</strong>
            <span className="badge">{formatPrice(spentCents)}</span>
            <small>Dernière commande le {format.format(rest.lastOrderAt)}</small>
          </header>
          <p>
            <a href={`mailto:${email}`}>{email}</a>
            {phone && ` · ${phone}`}
          </p>
          {address && <p>{address}</p>}
          <p>
            {orders.length === 1 ? '1 commande' : `${orders.length} commandes`}
            {refunded > 0 && `, dont ${refunded} remboursée${refunded > 1 ? 's' : ''}`}
            {' : '}
            {orders.map((number, index) => (
              <span key={number}>
                {index > 0 && ', '}
                <Link href={`/manage/shop/orders#commande-${number}`} prefetch={false}>
                  n° {number}
                </Link>
              </span>
            ))}
          </p>
        </article>
      ))}
    </>
  )
}
