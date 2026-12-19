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

export type ProductItem = {
  id: string
  name: string
  path: string
  priceCents: number
  photo: string | null
  soldOut: boolean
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
  /** Produits en vente ; vide si la boutique est fermée. */
  products: ProductItem[]
  /** Dans l'éditeur, un bloc vide affiche une aide au lieu de disparaître. */
  editing: boolean
}
