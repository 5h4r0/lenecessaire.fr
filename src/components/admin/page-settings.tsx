'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  changeSlugAction,
  setTermsAction,
  translateAction,
  trashAction,
  unpublishAction,
} from '@/app/manage/actions'
import type { Field } from '@/blocks/registry'
import type { DocumentContent } from '@/blocks/schema'
import { LOCALE_LABELS } from '@/core/paths'
import type { Locale } from '@/core/settings'
import type { Result } from '@/lib/run'
import { FieldsForm } from './fields'
import { orOffline } from './or-offline'

export type PageSettingsData = {
  slug: string
  isHome: boolean
  isPage: boolean
  locale: Locale
  locales: Locale[]
  translations: { id: string; locale: string }[]
  categories: string[]
  tags: string[]
  backHref: string
}

const PRESENTATION: Field[] = [
  {
    kind: 'textarea',
    name: 'excerpt',
    label: 'Résumé',
    hint: 'Affiché dans les listes et sous le titre.',
  },
  { kind: 'media', name: 'cover', label: 'Image de présentation', accept: 'IMAGE' },
]
const SEARCH: Field[] = [
  {
    kind: 'text',
    name: 'seoTitle',
    label: 'Titre pour Google',
    hint: 'Vide : le titre de la page.',
  },
  { kind: 'textarea', name: 'seoDescription', label: 'Description pour Google' },
  { kind: 'toggle', name: 'noindex', label: 'Ne pas apparaître sur Google' },
]

type Props = {
  id: string
  data: PageSettingsData
  path: string
  online: boolean
  placeholders: number
  demo: boolean
  content: DocumentContent
  onContent: (content: DocumentContent) => void
  onSchedule: (at: string) => void
  onOffline: () => void
  flush: () => Promise<boolean>
}

const split = (value: string) =>
  value
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)

export function PageSettings(props: Props) {
  const {
    id,
    data,
    path,
    online,
    placeholders,
    demo,
    content,
    onContent,
    onSchedule,
    onOffline,
    flush,
  } = props
  const router = useRouter()
  const [slug, setSlug] = useState(data.slug)
  const [date, setDate] = useState('')
  const [categories, setCategories] = useState(data.categories.join(', '))
  const [tags, setTags] = useState(data.tags.join(', '))
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function act<T>(work: Promise<Result<T>>, done: string) {
    const result = await orOffline(work)
    setMessage(result.ok ? { error: false, text: done } : { error: true, text: result.error })
    return result.ok ? result : null
  }

  const change = (values: Record<string, unknown>) => onContent(values as DocumentContent)

  return (
    <div className="stack">
      {message && (
        <p className={message.error ? 'alert' : 'success'} role="status">
          {message.text}
        </p>
      )}
      {placeholders > 0 && (
        <p className="warning">
          {placeholders} texte(s) d'exemple à remplacer.{' '}
          {demo
            ? 'Publication possible car le site est en démonstration.'
            : 'La publication attend.'}
        </p>
      )}
      <FieldsForm fields={PRESENTATION} values={content} onChange={change} />

      {!data.isPage && (
        <fieldset className="group">
          <legend>Classement</legend>
          <label className="field">
            Catégories, séparées par des virgules
            <input value={categories} onChange={(e) => setCategories(e.target.value)} />
          </label>
          <label className="field">
            Étiquettes
            <input value={tags} onChange={(e) => setTags(e.target.value)} />
          </label>
          <button
            type="button"
            onClick={() =>
              act(
                setTermsAction({ id, categories: split(categories), tags: split(tags) }),
                'Classement enregistré.',
              )
            }
          >
            Enregistrer le classement
          </button>
        </fieldset>
      )}

      {!data.isHome && (
        <fieldset className="group">
          <legend>Adresse</legend>
          <label className="field">
            Fin de l'adresse
            <input value={slug} onChange={(e) => setSlug(e.target.value)} />
            <small>Actuelle : {path}. L'ancienne adresse redirigera vers la nouvelle.</small>
          </label>
          <button
            type="button"
            disabled={slug === data.slug || slug === ''}
            onClick={async () => {
              if (!(await flush())) return
              if (await act(changeSlugAction({ id, slug }), 'Adresse modifiée.')) router.refresh()
            }}
          >
            Changer l'adresse
          </button>
        </fieldset>
      )}

      {data.locales.length > 1 && (
        <fieldset className="group">
          <legend>Langues</legend>
          {data.locales.map((locale) => {
            const translation = data.translations.find((item) => item.locale === locale)
            if (locale === data.locale)
              return <p key={locale}>{LOCALE_LABELS[locale]} (cette page)</p>
            return (
              <button
                type="button"
                key={locale}
                onClick={async () => {
                  if (!(await flush())) return
                  if (translation) return router.push(`/manage/edit/${translation.id}`)
                  const result = await act(translateAction({ id, locale }), 'Traduction créée.')
                  if (result) router.push(`/manage/edit/${result.data}`)
                }}
              >
                {translation ? 'Ouvrir' : 'Créer'} la version {LOCALE_LABELS[locale]}
              </button>
            )
          })}
          <small>Une traduction part d'une copie de cette page, à traduire ensuite.</small>
        </fieldset>
      )}

      <details className="group">
        <summary>Google</summary>
        <FieldsForm fields={SEARCH} values={content} onChange={change} />
      </details>

      <details className="group">
        <summary>Publier plus tard</summary>
        <label className="field">
          Date et heure
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
          <small>Mise en ligne dans les cinq minutes suivant l'heure choisie.</small>
        </label>
        <button
          type="button"
          disabled={!date || new Date(date) < new Date()}
          onClick={() => onSchedule(new Date(date).toISOString())}
        >
          Programmer
        </button>
      </details>

      <div className="row">
        {online && !data.isHome && (
          <button
            type="button"
            onClick={async () => {
              if (
                await act(unpublishAction(id), 'Page retirée du site. Elle reste ici en brouillon.')
              )
                onOffline()
            }}
          >
            Retirer du site
          </button>
        )}
        {!data.isHome &&
          (deleting ? (
            <button
              type="button"
              className="danger"
              onClick={async () => {
                if (!(await flush())) return
                if (await act(trashAction(id), 'Page mise à la corbeille.'))
                  router.push(data.backHref)
              }}
            >
              Confirmer la suppression
            </button>
          ) : (
            <button type="button" onClick={() => setDeleting(true)}>
              Mettre à la corbeille
            </button>
          ))}
      </div>
    </div>
  )
}
