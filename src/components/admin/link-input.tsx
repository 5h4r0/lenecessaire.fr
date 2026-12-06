'use client'

import { useId, useState } from 'react'
import { isSafeLink } from '@/core/links'
import { useEditorData } from './editor-data'

type Props = { label: string; value: string; onChange: (value: string) => void }

/** Une page du site (liée par identifiant) ou une adresse libre. */
export function LinkInput({ label, value, onChange }: Props) {
  const { targets } = useEditorData()
  const id = useId()
  const isDocument = value.startsWith('doc:')
  const [free, setFree] = useState(value !== '' && !isDocument)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={free ? 'free' : value}
        onChange={(event) => {
          const next = event.target.value
          setFree(next === 'free')
          onChange(next === 'free' ? '' : next)
        }}
      >
        <option value="">Aucun lien</option>
        <option value="free">Autre adresse…</option>
        <optgroup label="Pages du site">
          {targets.map((target) => (
            <option key={target.id} value={`doc:${target.id}`}>
              {target.title}
              {target.locale !== 'fr' && ` (${target.locale.toUpperCase()})`}
              {!target.online && ' (hors ligne)'}
            </option>
          ))}
        </optgroup>
      </select>
      {free && (
        <input
          aria-label="Adresse du lien"
          placeholder="https://… ou tel:+33… ou mailto:…"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!isSafeLink(value)}
        />
      )}
      {free && !isSafeLink(value) && (
        <small className="error">Commence par https://, mailto: ou tel:.</small>
      )}
    </div>
  )
}
