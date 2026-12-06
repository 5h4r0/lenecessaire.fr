import Link from 'next/link'
import { formatPrice } from '@/core/shop'
import { requirePage } from '@/lib/session'
import { listProducts } from '@/server/products'

export default async function ProductsPage() {
  await requirePage()
  const products = await listProducts()
  return (
    <>
      <header className="page-title">
        <h1>Produits</h1>
        <Link className="button primary" href="/manage/shop/products/new">
          Nouveau produit
        </Link>
      </header>
      {products.length === 0 && <p className="empty">Ajoute ici ce que tu vends.</p>}
      <ul className="list">
        {products.map((product) => (
          <li key={product.id}>
            <Link href={`/manage/shop/products/${product.id}`} prefetch={false}>
              <strong>{product.name}</strong>
              <small>
                {[
                  product.category,
                  formatPrice(product.priceCents),
                  product.stock === null ? 'stock non suivi' : `stock : ${product.stock}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </Link>
            {product.stock === 0 && <span className="badge">Épuisé</span>}
            <span className={product.online ? 'status status-on' : 'status'}>
              {product.online ? 'En vente' : 'Caché'}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
