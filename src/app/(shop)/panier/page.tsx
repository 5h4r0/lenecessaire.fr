import type { Metadata } from 'next'
import { setQuantityAction } from '@/app/(shop)/actions'
import { CheckoutForm } from '@/components/shop/checkout-form'
import { ShopShell } from '@/components/shop/shop-shell'
import { formatPrice, MAX_QUANTITY } from '@/core/shop'
import { closePaidOrder, openShop, ownReservation, readCart } from '@/lib/shop'
import { paymentMode } from '@/server/payment'
import { findPublicProducts } from '@/server/products'
import { buildContext } from '@/server/render-context'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Panier', robots: { index: false, follow: false } }

export default async function CartPage() {
  const settings = await openShop()
  // Payé, mais l'onglet a été fermé avant la confirmation : on la montre ici.
  await closePaidOrder()
  const cart = await readCart()
  const [found, reserved] = await Promise.all([
    findPublicProducts(Object.keys(cart)),
    ownReservation(),
  ])
  const products = found.map((product) => ({
    ...product,
    stock: product.stock === null ? null : product.stock + (reserved[product.id] ?? 0),
  }))
  const ctx = await buildContext('fr', settings, null)
  const lines = products.map((product) => ({ product, quantity: cart[product.id] ?? 0 }))
  const subtotal = lines.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0)
  const removed = Object.keys(cart).length - products.length
  const { shop } = settings
  return (
    <ShopShell ctx={ctx} current="/panier" title="Panier">
      {lines.length === 0 && (
        <>
          <p>Votre panier est vide.</p>
          <a className="btn" href="/boutique">
            Voir la boutique
          </a>
        </>
      )}
      {removed > 0 && (
        <div className="notice">
          <p>Un article de votre panier n'est plus en vente.</p>
          {Object.keys(cart)
            .filter((id) => !products.some((product) => product.id === id))
            .map((id) => (
              <form key={id} action={setQuantityAction}>
                <input type="hidden" name="product" value={id} />
                <input type="hidden" name="quantity" value={0} />
                <button className="btn btn-ghost" type="submit">
                  Le retirer
                </button>
              </form>
            ))}
        </div>
      )}
      {lines.length > 0 && (
        <>
          <ul className="cart">
            {lines.map(({ product, quantity }) => (
              <li key={product.id}>
                <div>
                  <a href={`/boutique/${product.slug}`}>{product.name}</a>
                  <small>{formatPrice(product.priceCents)} l'unité</small>
                  {product.stock !== null && product.stock < quantity && (
                    <small>Il en reste {product.stock} : changez la quantité.</small>
                  )}
                </div>
                <form className="form cart-quantity" action={setQuantityAction}>
                  <input type="hidden" name="product" value={product.id} />
                  <input
                    type="number"
                    name="quantity"
                    aria-label={`Quantité de ${product.name}`}
                    min={0}
                    max={Math.min(product.stock ?? MAX_QUANTITY, MAX_QUANTITY)}
                    key={quantity}
                    defaultValue={quantity}
                    required
                  />
                  <button className="btn btn-ghost" type="submit">
                    Mettre à jour
                  </button>
                </form>
                <strong>{formatPrice(product.priceCents * quantity)}</strong>
              </li>
            ))}
          </ul>
          <p>Mettez une quantité à 0 pour retirer un article.</p>
          {removed === 0 && (
            <CheckoutForm
              shop={shop}
              subtotal={subtotal}
              termsHref={shop.terms ? (ctx.links[shop.terms] ?? null) : null}
              ready={['local', 'test'].includes(paymentMode())}
            />
          )}
        </>
      )}
    </ShopShell>
  )
}
