import { documentIdFromLink, isSafeLink, mediaIdFromLink } from '@/core/links'
import { mediaUrl } from '@/core/media'
import type { RenderContext } from './context'

/** Adresse réelle d'un lien, ou `null` si la page visée n'est pas en ligne. */
export function resolveHref(href: string, ctx: RenderContext): string | null {
  if (href === '' || !isSafeLink(href)) return null
  const documentId = documentIdFromLink(href)
  if (documentId) return ctx.links[documentId] ?? null
  const mediaId = mediaIdFromLink(href)
  if (mediaId) {
    const media = ctx.media[mediaId]
    return media ? mediaUrl(media) : null
  }
  return href
}
