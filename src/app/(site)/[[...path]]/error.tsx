'use client'

import { useParams } from 'next/navigation'
import type { Locale } from '@/core/settings'

// Ici et non dans `LABELS` : ce fichier est envoyé au navigateur avec chaque page.
const TEXTS: Record<Locale, { title: string; text: string; retry: string }> = {
  fr: {
    title: 'Un problème est survenu',
    text: 'Cette page ne peut pas s’afficher pour le moment. Réessayez dans un instant.',
    retry: 'Réessayer',
  },
  en: {
    title: 'Something went wrong',
    text: 'This page cannot be displayed right now. Please try again in a moment.',
    retry: 'Try again',
  },
  es: {
    title: 'Ha ocurrido un problema',
    text: 'Esta página no se puede mostrar en este momento. Inténtelo de nuevo en un instante.',
    retry: 'Reintentar',
  },
}

/** Erreur imprévue : son détail reste dans le journal du serveur. */
export default function SiteError({ retry }: { retry: () => void }) {
  const first = useParams<{ path?: string[] }>().path?.[0]
  const texts = first === 'en' || first === 'es' ? TEXTS[first] : TEXTS.fr
  return (
    <main className="page-head missing">
      <title>{texts.title}</title>
      <div className="wrap" role="alert">
        <h1>{texts.title}</h1>
        <p className="lead">{texts.text}</p>
        <button className="btn" type="button" onClick={retry}>
          {texts.retry}
        </button>
      </div>
    </main>
  )
}
