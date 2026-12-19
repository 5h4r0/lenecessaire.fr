import type { Block } from '@/blocks/schema'
import type { SiteSettingsData } from '@/core/settings'
import type { StarterPages } from '@/server/starter'
import type { DemoCustomer, DemoMessage } from './sales'

/**
 * Faux client de démonstration. Tout y est fictif : l'entreprise, les personnes,
 * les avis et les réalisations. Les photos sont dans `demo/photos/<id>/`.
 *
 * `K` liste les noms des photos, déduits de `photos` seulement (`NoInfer`) :
 * une photo mal nommée ailleurs est une erreur de type, pas une image manquante
 * découverte sur le site.
 */
export type DemoClient<K extends string = string> = {
  id: string
  /** Métier de départ (`src/starters/trades.ts`) : il pose la structure. */
  trade: string
  name: string
  tagline: string
  /** Texte alternatif de chaque photo, par nom de fichier sans extension. */
  photos: Record<K, string>
  /** L'e-mail n'y est pas : on garde celui du site, qui reçoit les messages. */
  business: Omit<SiteSettingsData['business'], 'email' | 'schemaType'>
  hours: Pick<SiteSettingsData['hours'], 'week' | 'note'>
  team: { name: string; role: string; bio: string; photo: NoInfer<K> | null }[]
  /** Affichés avec la mention « Exemple » tant que le site est une démonstration. */
  reviews: { author: string; text: string }[]
  /** Remplace une partie de la charte du métier. */
  theme?: Partial<SiteSettingsData['theme']>
  /** Ouvre la boutique, si le métier ne le fait pas déjà. */
  shop?: Partial<SiteSettingsData['shop']>
  services: DemoEntry<NoInfer<K>>[]
  projects: (DemoEntry<NoInfer<K>> & { images: NoInfer<K>[] })[]
  posts: (DemoEntry<NoInfer<K>> & { daysAgo: number })[]
  /** Vingt clients, qui passent les trente ventes de `sales.ts`. */
  customers: DemoCustomer[]
  messages: DemoMessage[]
  products: {
    name: string
    category: string
    priceCents: number
    stock: number | null
    description: string
    photos: NoInfer<K>[]
  }[]
  pages: (tools: DemoTools<NoInfer<K>>) => DemoPages
}

export type DemoEntry<K extends string> = {
  title: string
  excerpt: string
  cover: K
  body: string[]
}

export type DemoTools<K extends string> = {
  pages: StarterPages
  /** Identifiant du média créé pour une photo. */
  photo: (key: K) => string
}

export type DemoPages = Partial<Record<keyof StarterPages, Block[]>>

/** Garde le type exact des noms de photos. */
export const defineDemo = <const K extends string>(client: DemoClient<K>): DemoClient<K> => client
