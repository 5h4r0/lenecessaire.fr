import 'server-only'
import { z } from 'zod'
import { type DocumentContent, documentContentSchema } from '@/blocks/schema'
import { UserError } from '@/core/errors'
import { type DocumentKind, documentPath, parsePath, RESERVED_SLUGS } from '@/core/paths'
import { findPlaceholders } from '@/core/placeholders'
import type { Locale } from '@/core/settings'
import { slugify } from '@/core/slug'
import type { Prisma } from '@/generated/prisma/client'
import { db } from './db'
import { getSettings } from './settings'

const titleSchema = z.string().trim().min(1, 'Le titre est obligatoire.').max(200)

const summary = {
  id: true,
  type: true,
  locale: true,
  translationId: true,
  isHome: true,
  slug: true,
  title: true,
  online: true,
  updatedAt: true,
  deletedAt: true,
} satisfies Prisma.DocumentSelect

export type DocumentSummary = Prisma.DocumentGetPayload<{ select: typeof summary }>

const livingVersion = (now: Date) =>
  ({
    where: { publishedAt: { lte: now } },
    orderBy: [{ publishedAt: 'desc' }, { number: 'desc' }],
    take: 1,
    select: { id: true, number: true, title: true, content: true, publishedAt: true },
  }) satisfies Prisma.Document$versionsArgs

export const listDocuments = (type: DocumentKind, trashed = false): Promise<DocumentSummary[]> =>
  db.document.findMany({
    where: { type, deletedAt: trashed ? { not: null } : null },
    orderBy: [{ isHome: 'desc' }, { updatedAt: 'desc' }],
    select: summary,
  })

async function freeSlug(type: DocumentKind, locale: string, wanted: string, exceptId?: string) {
  const base = slugify(wanted) || 'page'
  for (let n = 1; n < 500; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (type === 'PAGE' && RESERVED_SLUGS.has(slug)) continue
    const taken = await db.document.findUnique({
      where: { locale_type_slug: { locale, type, slug } },
      select: { id: true },
    })
    if (!taken || taken.id === exceptId) return slug
  }
  throw new UserError('Cette adresse est déjà prise.')
}

type NewDocument = {
  type: DocumentKind
  title: string
  locale?: Locale
  slug?: string
  isHome?: boolean
  translationId?: string
  content?: z.input<typeof documentContentSchema>
}

export async function createDocument(input: NewDocument): Promise<DocumentSummary> {
  const title = titleSchema.parse(input.title)
  const locale = input.locale ?? 'fr'
  return db.document.create({
    data: {
      type: input.type,
      locale,
      title,
      slug: await freeSlug(input.type, locale, input.slug ?? title),
      isHome: input.isHome ?? false,
      draft: documentContentSchema.parse(input.content ?? {}),
      ...(input.translationId ? { translationId: input.translationId } : {}),
    },
    select: summary,
  })
}

export async function getDocument(id: string) {
  const doc = await db.document.findUnique({
    where: { id },
    select: {
      ...summary,
      draft: true,
      revision: true,
      terms: { select: { term: { select: { kind: true, name: true } } } },
      versions: {
        orderBy: { number: 'desc' },
        take: 30,
        select: {
          id: true,
          number: true,
          title: true,
          publishedAt: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
    },
  })
  if (!doc) return null
  return { ...doc, draft: documentContentSchema.parse(doc.draft) }
}

export type DraftInput = { title: string; content: DocumentContent }

/** Enregistre le brouillon, sauf si quelqu'un l'a modifié entre-temps. */
export async function saveDraft(id: string, revision: number, input: DraftInput): Promise<number> {
  const result = await db.document.updateMany({
    where: { id, revision, deletedAt: null },
    data: {
      title: titleSchema.parse(input.title),
      draft: documentContentSchema.parse(input.content),
      revision: { increment: 1 },
    },
  })
  if (result.count === 0)
    throw new UserError(
      'Cette page a été modifiée ailleurs. Recharge-la pour ne pas écraser ce travail.',
    )
  return revision + 1
}

/** Adresse publique modifiable à part : l'ancienne redirige vers la nouvelle. */
export async function changeSlug(id: string, wanted: string): Promise<string> {
  const doc = await db.document.findUniqueOrThrow({ where: { id }, select: summary })
  if (doc.isHome) throw new UserError("L'accueil garde l'adresse principale du site.")
  const slug = await freeSlug(doc.type, doc.locale, wanted, id)
  if (slug === doc.slug) return slug

  const fromPath = documentPath(doc)
  await db.$transaction([
    db.document.update({ where: { id }, data: { slug } }),
    // La nouvelle adresse ne doit plus rediriger vers autre chose.
    db.redirect.deleteMany({ where: { fromPath: documentPath({ ...doc, slug }) } }),
    db.redirect.upsert({
      where: { fromPath },
      create: { fromPath, documentId: id },
      update: { documentId: id },
    }),
  ])
  return slug
}

async function addVersion(
  id: string,
  data: { title: string; content: DocumentContent },
  authorId: string | null,
  publishedAt: Date,
) {
  return db.$transaction(async (tx) => {
    // Verrouille le document : deux publications simultanées se suivent.
    await tx.$queryRaw`SELECT id FROM documents WHERE id = ${id}::uuid FOR UPDATE`
    const last = await tx.version.aggregate({ where: { documentId: id }, _max: { number: true } })
    // Une nouvelle publication remplace celle qui était programmée.
    await tx.version.deleteMany({ where: { documentId: id, publishedAt: { gt: new Date() } } })
    const version = await tx.version.create({
      data: {
        documentId: id,
        number: (last._max.number ?? 0) + 1,
        title: data.title,
        content: data.content,
        publishedAt,
        authorId,
      },
      select: { id: true, number: true, publishedAt: true },
    })
    await tx.document.update({ where: { id }, data: { online: true } })
    return version
  })
}

export async function publishDocument(id: string, authorId: string | null, at?: Date) {
  const doc = await getDocument(id)
  if (!doc || doc.deletedAt) throw new UserError('Cette page n’existe plus.')

  const settings = await getSettings()
  const missing = findPlaceholders([doc.title, doc.draft])
  if (missing.length > 0 && !settings.demo)
    throw new UserError(
      `Il reste ${missing.length} texte(s) d'exemple à remplacer, dont ${missing[0]}.`,
    )

  const now = new Date()
  const publishedAt = at && at > now ? at : now
  return addVersion(id, { title: doc.title, content: doc.draft }, authorId, publishedAt)
}

export const unpublishDocument = (id: string) =>
  db.document.update({ where: { id }, data: { online: false }, select: { id: true } })

/** Remet une ancienne version dans le brouillon et, si la page est en ligne, la republie. */
export async function restoreVersion(id: string, versionId: string, authorId: string | null) {
  const version = await db.version.findFirst({
    where: { id: versionId, documentId: id },
    select: { title: true, content: true, document: { select: { online: true } } },
  })
  if (!version) throw new UserError('Cette version n’existe plus.')
  const content = documentContentSchema.parse(version.content)
  await db.document.update({
    where: { id },
    data: { title: version.title, draft: content, revision: { increment: 1 } },
  })
  if (version.document.online)
    await addVersion(id, { title: version.title, content }, authorId, new Date())
}

export async function trashDocument(id: string) {
  const doc = await db.document.findUniqueOrThrow({ where: { id }, select: { isHome: true } })
  if (doc.isHome) throw new UserError("La page d'accueil ne peut pas être supprimée.")
  await db.document.update({ where: { id }, data: { deletedAt: new Date(), online: false } })
}

export const untrashDocument = (id: string) =>
  db.document.update({ where: { id }, data: { deletedAt: null }, select: { id: true } })

export async function createTranslation(id: string, locale: Locale): Promise<DocumentSummary> {
  const doc = await getDocument(id)
  if (!doc) throw new UserError('Cette page n’existe plus.')
  const existing = await db.document.findUnique({
    where: { translationId_locale: { translationId: doc.translationId, locale } },
    select: summary,
  })
  if (existing?.deletedAt) await untrashDocument(existing.id)
  if (existing) return { ...existing, deletedAt: null }
  return createDocument({
    type: doc.type,
    title: doc.title,
    slug: doc.slug,
    locale,
    isHome: doc.isHome,
    translationId: doc.translationId,
    content: doc.draft,
  })
}

export const listTranslations = (translationId: string) =>
  db.document.findMany({
    where: { translationId, deletedAt: null },
    select: summary,
    orderBy: { locale: 'asc' },
  })

export async function setTerms(id: string, kind: 'CATEGORY' | 'TAG', names: string[]) {
  const wanted = new Map(names.map((name) => [slugify(name), name.trim()] as const))
  wanted.delete('')
  const ids: string[] = []
  for (const [slug, name] of wanted) {
    const term = await db.term.upsert({
      where: { kind_slug: { kind, slug } },
      create: { kind, slug, name: name.slice(0, 80) },
      update: {},
      select: { id: true },
    })
    ids.push(term.id)
  }
  await db.$transaction([
    db.documentTerm.deleteMany({ where: { documentId: id, term: { kind } } }),
    db.documentTerm.createMany({ data: ids.map((termId) => ({ documentId: id, termId })) }),
  ])
}

const publicSelect = (now: Date) =>
  ({
    ...summary,
    terms: { select: { term: { select: { kind: true, name: true } } } },
    versions: livingVersion(now),
  }) satisfies Prisma.DocumentSelect

type PublicRow = Prisma.DocumentGetPayload<{ select: ReturnType<typeof publicSelect> }>

/**
 * Date de première mise en ligne. Corriger une faute publie une nouvelle version :
 * l'actualité garde sa date, et la prestation sa place dans la liste.
 */
async function firstDates(ids: string[]): Promise<Map<string, Date>> {
  const rows = await db.version.groupBy({
    by: ['documentId'],
    where: { documentId: { in: ids } },
    _min: { publishedAt: true },
  })
  return new Map(
    rows.flatMap((row) =>
      row._min.publishedAt ? [[row.documentId, row._min.publishedAt] as const] : [],
    ),
  )
}

function toPublic(row: PublicRow, dates: Map<string, Date>) {
  const [version] = row.versions
  if (!version) return null
  return {
    id: row.id,
    type: row.type,
    locale: row.locale,
    translationId: row.translationId,
    isHome: row.isHome,
    slug: row.slug,
    path: documentPath(row),
    title: version.title,
    content: documentContentSchema.parse(version.content),
    publishedAt: dates.get(row.id) ?? version.publishedAt,
    updatedAt: version.publishedAt,
    terms: row.terms.map(({ term }) => term),
  }
}

export type PublicDocument = NonNullable<ReturnType<typeof toPublic>>

export async function listPublicDocuments(locale?: string): Promise<PublicDocument[]> {
  const rows = await db.document.findMany({
    where: { online: true, deletedAt: null, ...(locale ? { locale } : {}) },
    select: publicSelect(new Date()),
  })
  const dates = await firstDates(rows.map((row) => row.id))
  return rows
    .map((row) => toPublic(row, dates))
    .filter((doc) => doc !== null)
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
}

export type Resolved =
  | { kind: 'document'; document: PublicDocument }
  | { kind: 'redirect'; to: string }
  | { kind: 'missing'; locale: Locale }

export async function resolvePath(segments: string[]): Promise<Resolved> {
  const parsed = parsePath(segments)
  const locale = parsed?.locale ?? 'fr'
  if (parsed) {
    const row = await db.document.findFirst({
      where: {
        locale,
        type: parsed.type,
        online: true,
        deletedAt: null,
        ...(parsed.slug === null ? { isHome: true } : { isHome: false, slug: parsed.slug }),
      },
      select: publicSelect(new Date()),
    })
    const document = row && toPublic(row, await firstDates([row.id]))
    if (document) return { kind: 'document', document }
  }
  const redirect = await db.redirect.findUnique({
    where: { fromPath: `/${segments.join('/')}` },
    select: { document: { select: summary } },
  })
  const target = redirect?.document
  if (target?.online && !target.deletedAt) return { kind: 'redirect', to: documentPath(target) }
  return { kind: 'missing', locale }
}
