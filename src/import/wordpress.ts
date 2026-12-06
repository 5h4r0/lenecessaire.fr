import { XMLParser } from 'fast-xml-parser'
import { parse } from 'node-html-parser'
import { z } from 'zod'
import type { DocumentContent } from '@/blocks/schema'
import { documentContentSchema } from '@/blocks/schema'
import { isLocale } from '@/core/paths'
import type { Locale } from '@/core/settings'
import { slugify } from '@/core/slug'
import { db } from '@/server/db'
import { createDocument, setTerms } from '@/server/documents'
import { findMedia, storeMedia } from '@/server/media'
import { htmlToBlocks } from './html-to-blocks'

const text = z
  .unknown()
  .optional()
  .transform((value) => (value === undefined || value === null ? '' : String(value)))
const array = <T extends z.ZodType>(item: T) =>
  z
    .unknown()
    .optional()
    .transform((value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]))
    .pipe(z.array(item))

const itemSchema = z.object({
  title: text,
  link: text,
  'wp:post_id': text,
  'wp:post_name': text,
  'wp:post_type': text,
  'wp:status': text,
  'content:encoded': text,
  'excerpt:encoded': text,
  'wp:attachment_url': text,
  category: array(
    z.union([
      z.object({ '#text': text, '@_domain': text, '@_nicename': text }),
      z.string().transform((name) => ({ '#text': name, '@_domain': 'category', '@_nicename': '' })),
    ]),
  ),
  'wp:postmeta': array(z.object({ 'wp:meta_key': text, 'wp:meta_value': text })),
})

const exportSchema = z.object({
  rss: z.object({
    channel: z.object({
      'wp:base_site_url': text,
      'wp:base_blog_url': text,
      item: array(itemSchema),
    }),
  }),
})

type Item = z.infer<typeof itemSchema>

export type ImportReport = {
  created: number
  updated: number
  unchanged: string[]
  media: number
  skipped: Record<string, number>
  problems: { page: string; problem: string }[]
}

export function parseExport(xml: string) {
  // Les entités déclarées dans le fichier sont ignorées : elles permettent des
  // fichiers piégés qui saturent la mémoire.
  if (/<!DOCTYPE|<!ENTITY/i.test(xml.slice(0, 5000)))
    throw new Error('Fichier refusé : déclaration DOCTYPE.')
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    parseAttributeValue: false,
    trimValues: false,
    processEntities: true,
  })
  return exportSchema.parse(parser.parse(xml)).rss.channel
}

const decode = (value: string) => parse(value).text.trim()

/** Même image quelle que soit la taille : photo-300x200.jpg → photo.jpg. */
export function mediaKey(url: string): string {
  const path = URL.canParse(url) ? new URL(url).pathname : (url.split(/[?#]/)[0] ?? '')
  return decodeURIComponent(path).replace(/(-\d+x\d+|-scaled)(?=\.\w+$)/, '')
}

function localeOf(item: Item): Locale {
  const language =
    item.category.find((term) => term['@_domain'] === 'language')?.['@_nicename'] ?? 'fr'
  const code = language.slice(0, 2)
  return isLocale(code) ? code : 'fr'
}

const TYPES: Record<string, 'PAGE' | 'POST'> = { page: 'PAGE', post: 'POST' }

type Options = { xml: string; mediaOrigin?: string; log?: (line: string) => void }

/**
 * Importe pages, articles, médias, catégories et étiquettes, en brouillon.
 * Relancer l'import met à jour les brouillons, sauf ceux modifiés ici depuis.
 */
export async function importWordpress({
  xml,
  mediaOrigin,
  log = () => {},
}: Options): Promise<ImportReport> {
  const channel = parseExport(xml)
  const source = channel['wp:base_blog_url'] || channel['wp:base_site_url']
  const origin = new URL(source).origin
  const report: ImportReport = {
    created: 0,
    updated: 0,
    unchanged: [],
    media: 0,
    skipped: {},
    problems: [],
  }

  const known = await db.importedItem.findMany({
    where: { source },
    select: { kind: true, sourceId: true, targetId: true },
  })
  const targets = new Map(known.map((item) => [`${item.kind}:${item.sourceId}`, item.targetId]))
  const remember = async (kind: string, sourceId: string, targetId: string) => {
    await db.importedItem.upsert({
      where: { source_kind_sourceId: { source, kind, sourceId } },
      create: { source, kind, sourceId, targetId },
      update: { targetId },
    })
    targets.set(`${kind}:${sourceId}`, targetId)
  }

  // 1. Médias, uniquement depuis le site exporté.
  const mediaByKey = new Map<string, string>()
  for (const item of channel.item.filter((entry) => entry['wp:post_type'] === 'attachment')) {
    const id = item['wp:post_id']
    const url = item['wp:attachment_url']
    const existing = targets.get(`media:${id}`)
    if (existing && (await findMedia([existing])).length > 0) {
      mediaByKey.set(mediaKey(url), existing)
      continue
    }
    try {
      const address = new URL(url)
      if (address.origin !== origin) throw new Error('hébergé ailleurs')
      const target = new URL(address.pathname, mediaOrigin ?? origin)
      const response = await fetch(target, {
        signal: AbortSignal.timeout(30_000),
        redirect: 'error',
      })
      if (!response.ok) throw new Error(`réponse ${response.status}`)
      const alt = item['wp:postmeta'].find(
        (meta) => meta['wp:meta_key'] === '_wp_attachment_image_alt',
      )
      const name = decodeURIComponent(address.pathname.split('/').at(-1) ?? 'fichier')
      const media = await storeMedia(
        Buffer.from(await response.arrayBuffer()),
        name,
        alt?.['wp:meta_value'] ?? '',
      )
      await remember('media', id, media.id)
      mediaByKey.set(mediaKey(url), media.id)
      report.media++
      log(`média ${name}`)
    } catch (error) {
      report.problems.push({ page: 'Médiathèque', problem: `${url} : ${(error as Error).message}` })
    }
  }

  // 2. Documents vides d'abord, pour que leurs liens croisés soient connus.
  const documents = channel.item.filter(
    (item) =>
      TYPES[item['wp:post_type']] &&
      !['trash', 'auto-draft', 'inherit'].includes(item['wp:status']),
  )
  for (const item of channel.item) {
    const type = item['wp:post_type']
    if (type === 'attachment' || documents.includes(item)) continue
    report.skipped[type] = (report.skipped[type] ?? 0) + 1
  }
  const linkByPath = new Map<string, string>()
  const fresh = new Set<string>()
  const groups = new Map<string, string>()
  const normalize = (url: string) => new URL(url, origin).pathname.replace(/\/$/, '') || '/'

  for (const item of documents) {
    const id = item['wp:post_id']
    const title = decode(item.title) || 'Sans titre'
    // Polylang range les traductions d'une page dans un même groupe.
    const group = item.category.find((term) => term['@_domain'] === 'post_translations')?.[
      '@_nicename'
    ]
    let target = targets.get(`document:${id}`)
    if (!target || (await db.document.count({ where: { id: target } })) === 0) {
      const doc = await createDocument({
        type: TYPES[item['wp:post_type']] as 'PAGE' | 'POST',
        title: title.slice(0, 200),
        slug: decodeURIComponent(item['wp:post_name']) || slugify(title),
        locale: localeOf(item),
        translationId: group ? groups.get(group) : undefined,
      })
      target = doc.id
      await remember('document', id, target)
      fresh.add(target)
    }
    if (group && !groups.has(group)) {
      const { translationId } = await db.document.findUniqueOrThrow({
        where: { id: target },
        select: { translationId: true },
      })
      groups.set(group, translationId)
    }
    if (item.link) linkByPath.set(normalize(item.link), target)
  }

  // 3. Contenus.
  for (const item of documents) {
    const target = targets.get(`document:${item['wp:post_id']}`) as string
    const title = decode(item.title) || 'Sans titre'
    const current = await db.document.findUniqueOrThrow({
      where: { id: target },
      select: { revision: true, deletedAt: true },
    })
    // La révision ne bouge qu'à la main : au-delà de 1, le travail fait ici prime.
    if (current.revision > 1 || current.deletedAt) {
      report.unchanged.push(title)
      continue
    }
    const problems = new Set<string>()
    const blocks = htmlToBlocks(item['content:encoded'], {
      media: (url) => mediaByKey.get(mediaKey(url)) ?? null,
      link: (url) => {
        const address = url.startsWith('/') ? origin + url : url
        if (!URL.canParse(address) || new URL(address).origin !== origin) return address
        const document = linkByPath.get(normalize(address))
        if (document) return `doc:${document}`
        const media = mediaByKey.get(mediaKey(address))
        if (media) return `media:${media}`
        problems.add(`le lien vers ${address} ne mène à aucune page importée`)
        return ''
      },
      report: (problem) => problems.add(problem),
    })
    const thumbnail = item['wp:postmeta'].find((meta) => meta['wp:meta_key'] === '_thumbnail_id')
    const content: DocumentContent = documentContentSchema.parse({
      blocks: blocks.slice(0, 100),
      excerpt: decode(item['excerpt:encoded']).slice(0, 600),
      cover: thumbnail ? (targets.get(`media:${thumbnail['wp:meta_value']}`) ?? null) : null,
    })
    if (blocks.length > 100)
      problems.add(`${blocks.length - 100} bloc(s) au-delà de la limite de 100`)
    if (blocks.length === 0)
      problems.add('aucun contenu repris : la page était peut-être produite par le thème')
    await db.document.update({
      where: { id: target },
      data: { title: title.slice(0, 200), draft: content },
    })
    const terms = (domain: string) =>
      item.category
        .filter((term) => term['@_domain'] === domain)
        .map((term) => decode(term['#text']))
    await setTerms(target, 'CATEGORY', terms('category'))
    await setTerms(target, 'TAG', terms('post_tag'))
    if (fresh.has(target)) report.created++
    else report.updated++
    for (const problem of problems) report.problems.push({ page: title, problem })
    log(`page ${title}`)
  }
  return report
}
