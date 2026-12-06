import type { Locale } from './settings'

export type DocumentKind = 'PAGE' | 'POST' | 'SERVICE' | 'PROJECT'

export const DEFAULT_LOCALE: Locale = 'fr'
export const LOCALE_LABELS: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
  es: 'Español',
}

const SECTIONS: Record<Locale, Record<Exclude<DocumentKind, 'PAGE'>, string>> = {
  fr: { POST: 'actualites', SERVICE: 'prestations', PROJECT: 'realisations' },
  en: { POST: 'news', SERVICE: 'services', PROJECT: 'projects' },
  es: { POST: 'noticias', SERVICE: 'servicios', PROJECT: 'proyectos' },
}

/** Adresses prises par l'application : une page ne peut pas les utiliser. */
export const RESERVED_SLUGS = new Set([
  'manage',
  'api',
  'media',
  'boutique',
  'panier',
  'commande',
  'fr',
  'en',
  'es',
  'sitemap-xml',
  'robots-txt',
  '_next',
])

type Addressable = { type: DocumentKind; locale: string; slug: string; isHome: boolean }

export const isLocale = (value: string): value is Locale => value in SECTIONS

export function documentPath(doc: Addressable): string {
  const locale = isLocale(doc.locale) ? doc.locale : DEFAULT_LOCALE
  const parts = locale === DEFAULT_LOCALE ? [] : [locale as string]
  if (doc.isHome) return `/${parts.join('/')}`
  if (doc.type !== 'PAGE') parts.push(SECTIONS[locale][doc.type])
  return `/${[...parts, doc.slug].join('/')}`
}

export type ParsedPath = { locale: Locale; type: DocumentKind; slug: string | null }

/** Retrouve langue, type et nom depuis une adresse. `slug: null` = accueil. */
export function parsePath(segments: string[]): ParsedPath | null {
  const [first] = segments
  const prefixed = first !== undefined && isLocale(first) && first !== DEFAULT_LOCALE
  const locale = prefixed ? first : DEFAULT_LOCALE
  const rest = prefixed ? segments.slice(1) : segments

  if (rest.length === 0) return { locale, type: 'PAGE', slug: null }
  if (rest.length === 1) return { locale, type: 'PAGE', slug: rest[0] as string }
  if (rest.length > 2) return null

  const section = Object.entries(SECTIONS[locale]).find(([, name]) => name === rest[0])
  if (!section) return null
  return { locale, type: section[0] as DocumentKind, slug: rest[1] as string }
}
