'use client'

import { useState } from 'react'
import { advanceOrderAction } from '@/app/manage/shop-actions'
import type { Delivery } from '@/core/shop'
import { orOffline } from './or-offline'

const LABELS = {
  PICKUP: { PREPARED: 'Prête : prévenir le client', DONE: 'Marquer comme retirée' },
  SHIPPING: { PREPARED: 'Marquer comme préparée', DONE: 'Expédiée : prévenir le client' },
}

type Props = { id: string; next: 'PREPARED' | 'DONE' | null; delivery: Delivery }

export function OrderActions({ id, next, delivery }: Props) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!next) return null
  async function advance() {
    setBusy(true)
    const result = await orOffline(advanceOrderAction({ id, to: next }))
    setError(result.ok ? '' : result.error)
    setBusy(false)
  }
  return (
    <div className="row">
      <button type="button" disabled={busy} onClick={advance}>
        {LABELS[delivery][next]}
      </button>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
