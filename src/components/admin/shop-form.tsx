'use client'

import { useState } from 'react'
import { saveShopAction } from '@/app/manage/shop-actions'
import type { Field } from '@/blocks/registry'
import { FieldsForm } from './fields'
import { SaveSection } from './save-section'

type Values = {
  enabled: boolean
  pickup: boolean
  pickupNote: string
  shipping: boolean
  shippingPrice: string
  freeFrom: string
  terms: string
}

const fields = (pages: [string, string][]): Field[] => [
  { kind: 'toggle', name: 'enabled', label: 'Ouvrir la boutique' },
  { kind: 'toggle', name: 'pickup', label: 'Proposer le retrait sur place' },
  {
    kind: 'text',
    name: 'pickupNote',
    label: 'Précision sur le retrait',
    hint: 'Par exemple « Du mardi au samedi, de 10 h à 18 h ».',
  },
  { kind: 'toggle', name: 'shipping', label: 'Proposer la livraison' },
  { kind: 'text', name: 'shippingPrice', label: 'Prix de la livraison en euros' },
  {
    kind: 'text',
    name: 'freeFrom',
    label: 'Livraison offerte à partir de (euros)',
    hint: 'Laisse vide pour ne jamais l’offrir.',
  },
  {
    kind: 'select',
    name: 'terms',
    label: 'Page des conditions de vente',
    options: [['', 'Aucune'], ...pages],
  },
]

export function ShopForm({ pages, initial }: { pages: [string, string][]; initial: Values }) {
  const [values, setValues] = useState(initial)
  return (
    <SaveSection title="Réglages de la boutique" save={() => saveShopAction(values)}>
      <FieldsForm
        fields={fields(pages)}
        values={values}
        onChange={(next) => setValues(next as Values)}
      />
    </SaveSection>
  )
}
