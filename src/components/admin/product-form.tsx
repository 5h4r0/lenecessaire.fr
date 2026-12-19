'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { saveProductAction, trashProductAction } from '@/app/manage/shop-actions'
import type { Field } from '@/blocks/registry'
import { FieldsForm } from './fields'
import { orOffline } from './or-offline'

type Values = {
  name: string
  category: string
  description: string
  price: string
  stock: string
  photos: string[]
  online: boolean
}
type Props = { id: string | null; path: string | null; categories: string[]; initial: Values }

const fields = (categories: string[]): Field[] => [
  { kind: 'text', name: 'name', label: 'Nom' },
  { kind: 'text', name: 'price', label: 'Prix TTC en euros', hint: 'Par exemple 12,50.' },
  { kind: 'mediaList', name: 'photos', label: 'Photos', accept: 'IMAGE' },
  { kind: 'textarea', name: 'description', label: 'Description' },
  {
    kind: 'text',
    name: 'stock',
    label: 'Stock',
    hint: 'Laisse vide si tu ne veux pas le suivre. Il baisse tout seul à chaque commande.',
  },
  {
    kind: 'text',
    name: 'category',
    label: 'Catégorie (facultatif)',
    hint: categories.length > 0 ? `Déjà utilisées : ${categories.join(', ')}.` : undefined,
  },
  { kind: 'toggle', name: 'online', label: 'En vente sur le site' },
]

export function ProductForm({ id, path, categories, initial }: Props) {
  const router = useRouter()
  const [values, setValues] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  async function finish(result: { ok: true } | { ok: false; error: string }) {
    if (result.ok) return router.push('/manage/shop/products')
    setError(result.error)
    setBusy(false)
  }
  async function save() {
    setBusy(true)
    setError('')
    await finish(
      await orOffline(
        saveProductAction({ id, product: { ...values, previousStock: initial.stock } }),
      ),
    )
  }
  async function trash() {
    if (!id) return
    setBusy(true)
    await finish(await orOffline(trashProductAction(id)))
  }

  return (
    <section className="panel stack">
      <FieldsForm
        fields={fields(categories)}
        values={values}
        onChange={(next) => setValues(next as Values)}
      />
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <div className="row">
        <button type="button" className="primary" disabled={busy} onClick={save}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        {path && (
          <a href={path} target="_blank" rel="noopener">
            Voir sur le site
          </a>
        )}
        {id && !confirming && (
          <button type="button" onClick={() => setConfirming(true)}>
            Supprimer
          </button>
        )}
        {confirming && (
          <button type="button" className="danger" disabled={busy} onClick={trash}>
            Confirmer la suppression
          </button>
        )}
      </div>
    </section>
  )
}
