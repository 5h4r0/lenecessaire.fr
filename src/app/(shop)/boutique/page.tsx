import type { Metadata } from 'next'
import { Picture } from '@/blocks/views'
import { ShopShell } from '@/components/shop/shop-shell'
import { formatPrice } from '@/core/shop'
import { slugify } from '@/core/slug'
import { openShop } from '@/lib/shop'
import { listPublicProducts } from '@/server/products'
import { buildContext } from '@/server/render-context'

// Jamais produite à la construction : la même application sert plusieurs sites,
// et cette page contiendrait les produits de la base présente à ce moment-là.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Boutique', alternates: { canonical: '/boutique' } }

export default async function ShopPage() {
  const settings = await openShop()
  const products = await listPublicProducts()
  const ctx = await buildContext(
    'fr',
    settings,
    products.map((product) => product.photos[0] ?? null),
  )
  const categories = [...new Set(products.map((product) => product.category))]
  return (
    <ShopShell ctx={ctx} current="/boutique" title="Boutique">
      {products.length === 0 && <p>Aucun produit en vente pour le moment.</p>}
      {categories.length > 1 && (
        <nav className="shop-categories" aria-label="Catégories">
          {categories.map((name) => (
            <a key={name} href={`#${slugify(name) || 'autres'}`}>
              {name || 'Autres'}
            </a>
          ))}
        </nav>
      )}
      {categories.map((name) => (
        <section key={name} id={slugify(name) || 'autres'}>
          {categories.length > 1 && <h2>{name || 'Autres'}</h2>}
          <div className="grid">
            {products
              .filter((product) => product.category === name)
              .map((product) => (
                <article className="card card-link" key={product.id}>
                  <Picture
                    id={product.photos[0] ?? null}
                    ctx={ctx}
                    sizes="(min-width: 800px) 33vw, 100vw"
                  />
                  <h3>
                    <a href={`/boutique/${product.slug}`}>{product.name}</a>
                  </h3>
                  <p className="price">{formatPrice(product.priceCents)}</p>
                  {product.stock === 0 && <p className="meta">Épuisé</p>}
                </article>
              ))}
          </div>
        </section>
      ))}
    </ShopShell>
  )
}
