import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { addToCartAction } from '@/app/(shop)/actions'
import { Picture } from '@/blocks/views'
import { ShopShell } from '@/components/shop/shop-shell'
import { imageUrl, LARGE_IMAGE } from '@/core/media'
import { formatPrice, MAX_QUANTITY } from '@/core/shop'
import { decodeSegments, siteUrl } from '@/lib/request'
import { openShop } from '@/lib/shop'
import { findPublicProduct } from '@/server/products'
import { buildContext } from '@/server/render-context'

type Props = { params: Promise<{ slug: string }> }

export const revalidate = 300
export const generateStaticParams = () => []

const load = cache(async (slug: string) => {
  const settings = await openShop()
  const [name] = decodeSegments([slug]) ?? []
  const product = name ? await findPublicProduct(name) : null
  if (!product) notFound()
  return { settings, product }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product } = await load((await params).slug)
  const [photo] = product.photos
  return {
    title: product.name,
    description: product.description.slice(0, 300) || undefined,
    alternates: { canonical: `/boutique/${product.slug}` },
    openGraph: { title: product.name, images: photo ? [imageUrl(photo, LARGE_IMAGE)] : undefined },
  }
}

export default async function ProductPage({ params }: Props) {
  const { settings, product } = await load((await params).slug)
  const ctx = await buildContext('fr', settings, product.photos)
  const available = product.stock !== 0
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || undefined,
    image: product.photos.map((id) => siteUrl() + imageUrl(id, LARGE_IMAGE)),
    offers: {
      '@type': 'Offer',
      price: (product.priceCents / 100).toFixed(2),
      priceCurrency: 'EUR',
      availability: `https://schema.org/${available ? 'InStock' : 'OutOfStock'}`,
    },
  }
  return (
    <ShopShell ctx={ctx} current="/boutique" title={product.name}>
      <div className={product.photos.length > 0 ? 'product' : undefined}>
        {product.photos.length > 0 && (
          <div className="product-photos">
            {product.photos.map((id, index) => (
              <Picture
                key={id}
                id={id}
                ctx={ctx}
                sizes="(min-width: 800px) 50vw, 100vw"
                eager={index === 0}
              />
            ))}
          </div>
        )}
        <div>
          <p className="price">
            {formatPrice(product.priceCents)} <small>TTC</small>
          </p>
          {product.description && <p className="product-text">{product.description}</p>}
          {available ? (
            <form className="form product-buy" action={addToCartAction}>
              <input type="hidden" name="product" value={product.id} />
              <label>
                Quantité
                <input
                  type="number"
                  name="quantity"
                  min={1}
                  max={Math.min(product.stock ?? MAX_QUANTITY, MAX_QUANTITY)}
                  defaultValue={1}
                  required
                />
              </label>
              <button className="btn" type="submit">
                Ajouter au panier
              </button>
            </form>
          ) : (
            <p className="notice">Ce produit est épuisé.</p>
          )}
          <p>
            <a href="/boutique">Retour à la boutique</a>
          </p>
        </div>
      </div>
      {!settings.demo && (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON produit ici, « < » neutralisé
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
        />
      )}
    </ShopShell>
  )
}
