import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { cache } from 'react'
import { BlockView, formatDate, pairBlocks } from '@/blocks/views'
import { SiteShell } from '@/components/site-shell'
import { imageUrl, LARGE_IMAGE } from '@/core/media'
import { plainText } from '@/core/rich-text'
import type { Locale, SiteSettingsData } from '@/core/settings'
import { decodeSegments, siteUrl } from '@/lib/request'
import { type PublicDocument, resolvePath } from '@/server/documents'
import { buildContext } from '@/server/render-context'
import { getSettings } from '@/server/settings'

type Props = { params: Promise<{ path?: string[] }> }

// Pages produites à la première visite, puis servies telles quelles. Publier les
// renouvelle aussitôt ; ce délai sert aux horaires et aux pages programmées.
export const revalidate = 300
export const generateStaticParams = () => []

const load = cache(async (key: string) => {
  const segments = decodeSegments(key === '' ? [] : key.split('/'))
  if (!segments) notFound()
  const [resolved, settings] = await Promise.all([resolvePath(segments), getSettings()])
  return { resolved, settings }
})

const keyOf = (path: string[] | undefined) => (path ?? []).join('/')

function describe(doc: PublicDocument): string {
  if (doc.content.seoDescription) return doc.content.seoDescription
  if (doc.content.excerpt) return doc.content.excerpt
  for (const block of doc.content.blocks) {
    if (block.type === 'hero' && block.text) return block.text.slice(0, 300)
    if (block.type === 'text') return plainText(block.body).slice(0, 300)
  }
  return ''
}

const alternatesOf = (doc: PublicDocument, all: PublicDocument[], settings: SiteSettingsData) =>
  all
    .filter((other) => other.translationId === doc.translationId)
    .filter((other) => settings.locales.includes(other.locale as Locale))
    .map((other) => ({ locale: other.locale, path: other.path }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { resolved, settings } = await load(keyOf((await params).path))
  if (resolved.kind !== 'document') return { title: settings.name, robots: { index: false } }
  const doc = resolved.document
  const ctx = await buildContext(doc.locale as Locale, settings, doc.content)
  const title =
    doc.content.seoTitle || (doc.isHome ? settings.name : `${doc.title} · ${settings.name}`)
  const description = describe(doc) || settings.tagline
  const hero = doc.content.blocks.find((block) => block.type === 'hero')
  const image = doc.content.cover ?? hero?.image
  const alternates = alternatesOf(doc, ctx.documents, settings)
  return {
    metadataBase: new URL(siteUrl()),
    title,
    description,
    robots: settings.demo || doc.content.noindex ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: doc.path,
      languages:
        alternates.length > 1
          ? Object.fromEntries(alternates.map((item) => [item.locale, item.path]))
          : undefined,
    },
    openGraph: {
      title,
      description,
      url: doc.path,
      siteName: settings.name,
      locale: doc.locale,
      images: image ? [imageUrl(image, LARGE_IMAGE)] : undefined,
    },
  }
}

function businessData(settings: SiteSettingsData) {
  const { business } = settings
  return {
    '@context': 'https://schema.org',
    '@type': business.schemaType,
    name: settings.name,
    url: siteUrl(),
    telephone: business.phone || undefined,
    email: business.email || undefined,
    address: business.city
      ? {
          '@type': 'PostalAddress',
          streetAddress: business.address || undefined,
          postalCode: business.postalCode || undefined,
          addressLocality: business.city,
          addressCountry: 'FR',
        }
      : undefined,
  }
}

export default async function SitePage({ params }: Props) {
  const { resolved, settings } = await load(keyOf((await params).path))
  if (resolved.kind === 'redirect') permanentRedirect(resolved.to)
  if (resolved.kind === 'missing') notFound()

  const doc = resolved.document
  const ctx = await buildContext(doc.locale as Locale, settings, doc.content)
  const startsWithHero = doc.content.blocks.find((block) => !block.hidden)?.type === 'hero'
  const sides = pairBlocks(doc.content.blocks, ctx)
  return (
    <SiteShell ctx={ctx} alternates={alternatesOf(doc, ctx.documents, settings)} current={doc.path}>
      {!startsWithHero && (
        <div className="page-head">
          <div className="wrap">
            {doc.type === 'POST' && (
              <p className="meta">{formatDate(doc.publishedAt.toISOString(), doc.locale)}</p>
            )}
            <h1>{doc.title}</h1>
            {doc.content.excerpt && <p className="lead">{doc.content.excerpt}</p>}
          </div>
        </div>
      )}
      {doc.content.blocks.map((block) => (
        <BlockView key={block.id} block={block} ctx={ctx} side={sides.get(block.id)} />
      ))}
      {doc.isHome && !settings.demo && (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON produit ici, « < » neutralisé
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(businessData(settings)).replace(/</g, '\\u003c'),
          }}
        />
      )}
    </SiteShell>
  )
}
