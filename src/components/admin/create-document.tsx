'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { createDocumentAction } from '@/app/manage/actions'
import type { DocumentKind } from '@/core/paths'
import { Dialog } from './dialog'
import { orOffline } from './or-offline'

export function CreateDocument({ type, label }: { type: DocumentKind; label: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const title = new FormData(event.currentTarget).get('title')
    const result = await orOffline(createDocumentAction({ type, title }))
    if (result.ok) return router.push(`/manage/edit/${result.data}`)
    setError(result.error)
    setBusy(false)
  }

  return (
    <>
      <button type="button" className="primary" onClick={() => setOpen(true)}>
        <Plus size={18} aria-hidden="true" /> {label}
      </button>
      {open && (
        <Dialog title={label} onClose={() => setOpen(false)}>
          <form className="stack" onSubmit={submit}>
            <label className="field">
              Titre
              <input name="title" required maxLength={200} />
            </label>
            {error && (
              <p className="alert" role="alert">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <button type="submit" className="primary" disabled={busy}>
                Créer
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}
