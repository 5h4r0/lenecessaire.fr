import { notFound } from 'next/navigation'
import { z } from 'zod'
import { EditorDataProvider } from '@/components/admin/editor-data'
import { PageEditor } from '@/components/admin/page-editor'
import { documentPath } from '@/core/paths'
import type { Locale } from '@/core/settings'
import { KINDS } from '@/lib/kinds'
import { linkTargets } from '@/lib/link-targets'
import { requirePage } from '@/lib/session'
import { getDocument, listTranslations } from '@/server/documents'
import { buildContext } from '@/server/render-context'
import { getSettings } from '@/server/settings'

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage()
  const { id } = await params
  const doc = z.uuid().safeParse(id).success ? await getDocument(id) : null
  if (!doc || doc.deletedAt) notFound()

  const settings = await getSettings()
  const locale = doc.locale as Locale
  const [{ documents: _, ...context }, targets, translations] = await Promise.all([
    buildContext(locale, settings, doc.draft, true),
    linkTargets(),
    listTranslations(doc.translationId),
  ])
  const path = documentPath(doc)
  const backHref = `/manage/content/${KINDS[doc.type].slug}`
  const named = (kind: string) =>
    doc.terms.filter(({ term }) => term.kind === kind).map(({ term }) => term.name)

  return (
    <EditorDataProvider media={context.media} targets={targets}>
      <PageEditor
        // La révision recharge l'éditeur après une restauration.
        key={id}
        id={id}
        revision={doc.revision}
        initial={{ title: doc.title, content: doc.draft }}
        online={doc.online}
        path={path}
        backHref={backHref}
        context={context}
        versions={doc.versions.map((version) => ({
          id: version.id,
          number: version.number,
          title: version.title,
          publishedAt: version.publishedAt.toISOString(),
          author: version.author?.name ?? null,
        }))}
        settings={{
          slug: doc.slug,
          isHome: doc.isHome,
          isPage: doc.type === 'PAGE',
          locale,
          locales: settings.locales,
          translations: translations.map((item) => ({ id: item.id, locale: item.locale })),
          categories: named('CATEGORY'),
          tags: named('TAG'),
          backHref,
        }}
      />
    </EditorDataProvider>
  )
}
