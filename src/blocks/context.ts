import type { MediaInfo } from '@/core/media'
import type { Locale, SiteSettingsData } from '@/core/settings'

export type CollectionItem = {
  id: string
  type: 'POST' | 'SERVICE' | 'PROJECT'
  title: string
  excerpt: string
  path: string
  cover: string | null
  date: string
  terms: string[]
}

/**
 * Tout ce dont les blocs ont besoin pour s'afficher. L'éditeur et le site public
 * construisent le même objet, donc montrent le même résultat.
 */
export type RenderContext = {
  locale: Locale
  settings: SiteSettingsData
  media: Record<string, MediaInfo>
  links: Record<string, string>
  items: CollectionItem[]
  /** Dans l'éditeur, un bloc vide affiche une aide au lieu de disparaître. */
  editing: boolean
}
