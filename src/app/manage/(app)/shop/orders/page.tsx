import { OrderActions } from '@/components/admin/order-actions'
import { formatPrice, NEXT_STATUS, statusLabel } from '@/core/shop'
import { requirePage } from '@/lib/session'
import { notifyOutcome } from '@/lib/shop'
import { listOrders, refreshLateOrders } from '@/server/orders'

const format = new Intl.DateTimeFormat('fr', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
})

export default async function OrdersPage() {
  await requirePage('STAFF')
  for (const outcome of await refreshLateOrders()) notifyOutcome(outcome)
  const orders = await listOrders()
  return (
    <>
      <header className="page-title">
        <h1>Commandes</h1>
      </header>
      <p className="help">
        Pour rembourser un client, passe par ton compte Stripe : la commande sera marquée ici.
      </p>
      {orders.length === 0 && <p className="empty">Les commandes de ta boutique arriveront ici.</p>}
      {orders.map((order) => (
        <article
          className={order.status === 'PAID' ? 'panel message message-new' : 'panel message'}
          id={`commande-${order.number}`}
          key={order.id}
        >
          <header>
            <strong>
              N° {order.number} · {formatPrice(order.totalCents)}
            </strong>
            <span className="badge">{statusLabel(order.status, order.delivery)}</span>
            <small>{format.format(order.createdAt)}</small>
          </header>
          {order.stockAlert && (
            <p className="warning">
              Payée très tard : le stock avait déjà été rendu. Vérifie que tu as les articles.
            </p>
          )}
          <ul>
            {order.items.map((item) => (
              <li key={item.id}>
                {item.quantity} × {item.name}
              </li>
            ))}
          </ul>
          <p>
            {order.delivery === 'PICKUP'
              ? 'Retrait sur place'
              : `Livraison : ${order.address}, ${order.postalCode} ${order.city}`}
          </p>
          <p>
            {order.name} · <a href={`mailto:${order.email}`}>{order.email}</a>
            {order.phone && ` · ${order.phone}`}
          </p>
          <OrderActions
            id={order.id}
            next={NEXT_STATUS[order.status] ?? null}
            delivery={order.delivery}
          />
        </article>
      ))}
    </>
  )
}
