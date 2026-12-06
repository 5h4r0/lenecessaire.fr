import type { DocumentKind } from '@/core/paths'

type Kind = { slug: string; plural: string; create: string; empty: string }

export const KINDS: Record<DocumentKind, Kind> = {
  PAGE: {
    slug: 'pages',
    plural: 'Pages',
    create: 'Nouvelle page',
    empty: 'Aucune page pour le moment.',
  },
  SERVICE: {
    slug: 'prestations',
    plural: 'Prestations',
    create: 'Nouvelle prestation',
    empty: 'Décris ici ce que tu proposes à tes clients.',
  },
  PROJECT: {
    slug: 'realisations',
    plural: 'Réalisations',
    create: 'Nouvelle réalisation',
    empty: 'Montre ici tes plus beaux travaux.',
  },
  POST: {
    slug: 'actualites',
    plural: 'Actualités',
    create: 'Nouvelle actualité',
    empty: 'Annonce ici tes nouveautés.',
  },
}

export const kindFromSlug = (slug: string): DocumentKind | null =>
  (Object.keys(KINDS) as DocumentKind[]).find((kind) => KINDS[kind].slug === slug) ?? null
