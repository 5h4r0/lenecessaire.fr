import type { Metadata } from 'next'
import { ClearCart } from '@/components/shop/clear-cart'
import { ShopShell } from '@/components/shop/shop-shell'
import { formatPrice, statusLabel } from '@/core/shop'
import { notifyOutcome, openShop, readOrderId } from '@/lib/shop'
import { isMailReady } from '@/server/mail'
import { getOrder, refreshOrder } from '@/server/orders'
import { buildContext } from '@/server/render-context'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Commande', robots: { index: false, follow: false } }

export default async function OrderPage() {
  const settings = await openShop()
  const ctx = await buildContext('fr', settings, null)
  const id = await readOrderId()
  // Revenir sur cette page ne prouve rien : c'est Stripe qui dit si c'est payé.
  if (id)
    notifyOutcome(
      await refreshOrder(id).catch((error) => {
        console.error('Paiement non vérifié :', error)
        return null
      }),
    )
  const order = id ? await getOrder(id) : null
  if (!order || order.status === 'CANCELLED')
    return (
      <ShopShell ctx={ctx} current="" title="Aucune commande">
        <p>Nous ne trouvons pas de commande payée depuis ce navigateur.</p>
        <a className="btn" href="/panier">
          Voir le panier
        </a>
      </ShopShell>
    )
  if (order.status === 'PENDING')
    return (
      <ShopShell ctx={ctx} current="" title="Paiement en attente">
        <p>Le paiement n'est pas encore confirmé. Rechargez cette page dans un instant.</p>
        <a className="btn" href="/panier">
          Revenir au panier
        </a>
      </ShopShell>
    )
  return (
    <ShopShell ctx={ctx} current="" title={`Merci, commande n° ${order.number}`}>
      <ClearCart />
      <p className="form-done">{statusLabel(order.status, order.delivery)}</p>
      <ul className="cart">
        {order.items.map((item) => (
          <li key={item.id}>
            <span>
              {item.quantity} × {item.name}
            </span>
            <strong>{formatPrice(item.priceCents * item.quantity)}</strong>
          </li>
        ))}
        {order.shippingCents > 0 && (
          <li>
            <span>Livraison</span>
            <strong>{formatPrice(order.shippingCents)}</strong>
          </li>
        )}
        <li>
          <span>Total TTC</span>
          <strong>{formatPrice(order.totalCents)}</strong>
        </li>
      </ul>
      {isMailReady() && <p>Un e-mail de confirmation part vers {order.email}.</p>}
    </ShopShell>
  )
}
