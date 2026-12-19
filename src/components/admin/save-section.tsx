'use client'

import { type ReactNode, useState } from 'react'
import type { Result } from '@/lib/run'
import { orOffline } from './or-offline'

type Props = { title: string; help?: string; save: () => Promise<Result>; children: ReactNode }

/** Une rubrique de réglages avec son propre bouton « Enregistrer ». */
export function SaveSection({ title, help, save, children }: Props) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')
  async function submit() {
    setState('saving')
    setError('')
    const result = await orOffline(save())
    if (!result.ok) setError(result.error)
    setState(result.ok ? 'saved' : 'idle')
  }
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: n'observe que les modifications
    // biome-ignore lint/a11y/useKeyWithClickEvents: idem, le clavier déclenche aussi un clic
    <section
      className="panel stack"
      onChange={() => setState('idle')}
      // Ajouter ou retirer un élément passe par un bouton, sans événement « change ».
      onClick={() => setState((current) => (current === 'saved' ? 'idle' : current))}
    >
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
