'use client'

import { useState } from 'react'
import { saveActivityAction } from '@/app/manage/actions'
import type { Field } from '@/blocks/registry'
import type { SiteSettingsData } from '@/core/settings'
import { FieldsForm } from './fields'
import { HoursEditor } from './hours-editor'
import { SaveSection } from './save-section'

const TEAM: Field[] = [
  {
    kind: 'list',
    name: 'team',
    label: 'Personnes',
    item: 'Personne',
    fields: [
      { kind: 'text', name: 'name', label: 'Nom' },
      { kind: 'text', name: 'role', label: 'Rôle' },
      { kind: 'textarea', name: 'bio', label: 'Quelques mots' },
      { kind: 'media', name: 'photo', label: 'Photo', accept: 'IMAGE' },
    ],
  },
]
const REVIEWS: Field[] = [
  {
    kind: 'list',
    name: 'reviews',
    label: 'Avis',
    item: 'Avis',
    max: 60,
    fields: [
      { kind: 'text', name: 'author', label: 'Auteur' },
      { kind: 'textarea', name: 'text', label: 'Avis' },
      {
        kind: 'text',
        name: 'source',
        label: 'Origine',
        hint: 'Par exemple « Google, mars 2026 ».',
      },
    ],
  },
]

type Data = Pick<SiteSettingsData, 'hours' | 'team' | 'reviews'>

export function ActivityForm({ initial }: { initial: Data }) {
  const [data, setData] = useState(initial)
  return (
    <>
      <SaveSection title="Horaires" save={() => saveActivityAction({ hours: data.hours })}>
        <HoursEditor hours={data.hours} onChange={(hours) => setData((d) => ({ ...d, hours }))} />
      </SaveSection>
      <SaveSection title="Équipe" save={() => saveActivityAction({ team: data.team })}>
        <FieldsForm
          fields={TEAM}
          values={{ team: data.team }}
          onChange={(v) => setData((d) => ({ ...d, team: v.team as Data['team'] }))}
        />
      </SaveSection>
      <SaveSection
        title="Avis de clients"
        help="Uniquement de vrais avis, avec l'accord de leur auteur."
        save={() => saveActivityAction({ reviews: data.reviews })}
      >
        <FieldsForm
          fields={REVIEWS}
          values={{ reviews: data.reviews }}
          onChange={(v) => setData((d) => ({ ...d, reviews: v.reviews as Data['reviews'] }))}
        />
      </SaveSection>
    </>
  )
}
