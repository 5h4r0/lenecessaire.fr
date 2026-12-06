import { notFound } from 'next/navigation'
import { z } from 'zod'
import { EditorDataProvider } from '@/components/admin/editor-data'
import { ProductForm } from '@/components/admin/product-form'
import { priceInput } from '@/core/shop'
import { requirePage } from '@/lib/session'
import { findMedia } from '@/server/media'
import { getProduct, listProducts } from '@/server/products'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage()
  const { id } = await params
  const product = z.uuid().safeParse(id).success ? await getProduct(id) : null
  if (!product && id !== 'new') notFound()
  const [media, products] = await Promise.all([findMedia(product?.photos ?? []), listProducts()])
  const categories = [...new Set(products.map((item) => item.category))].filter(Boolean)
  return (
    <EditorDataProvider
      media={Object.fromEntries(media.map((item) => [item.id, item]))}
      targets={[]}
    >
      <header className="page-title">
        <h1>{product?.name ?? 'Nouveau produit'}</h1>
      </header>
      <ProductForm
        key={product?.updatedAt.toISOString()}
        id={product?.id ?? null}
        path={product?.online ? `/boutique/${product.slug}` : null}
        categories={categories}
        initial={{
          name: product?.name ?? '',
          category: product?.category ?? '',
          description: product?.description ?? '',
          price: product ? priceInput(product.priceCents) : '',
          stock: product?.stock?.toString() ?? '',
          photos: product?.photos ?? [],
          online: product?.online ?? true,
        }}
      />
    </EditorDataProvider>
  )
}
