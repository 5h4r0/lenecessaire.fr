'use client'

import { type ReactNode, useState } from 'react'
import type { Result } from '@/app/manage/actions'

type Props = { title: string; help?: string; save: () => Promise<Result>; children: ReactNode }

/** Une rubrique de réglages avec son propre bouton « Enregistrer ». */
export function SaveSection({ title, help, save, children }: Props) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')
  async function submit() {
    setState('saving')
    setError('')
    const result = await save()
    if (!result.ok) setError(result.error)
    setState(result.ok ? 'saved' : 'idle')
  }
  return (
    <section className="panel stack" onChange={() => setState('idle')}>
      <h2>{title}</h2>
      {help && <p className="help">{help}</p>}
      {children}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <div className="row">
        <button type="button" className="primary" disabled={state === 'saving'} onClick={submit}>
          {state === 'saving' ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        {state === 'saved' && <span role="status">Enregistré, déjà visible sur le site.</span>}
      </div>
    </section>
  )
}
