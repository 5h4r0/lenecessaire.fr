'use client'

import { useState } from 'react'
import { restoreVersionAction } from '@/app/manage/actions'
import { orOffline } from './or-offline'

export type VersionSummary = {
  id: string
  number: number
  title: string
  publishedAt: string
  author: string | null
}

const format = new Intl.DateTimeFormat('fr', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
})

type Props = { id: string; versions: VersionSummary[]; online: boolean }

export function VersionsPanel({ id, versions, online }: Props) {
  const [confirming, setConfirming] = useState<string | null>(null)
  const [error, setError] = useState('')
  const now = new Date().toISOString()

  async function restore(versionId: string) {
    const result = await orOffline(restoreVersionAction({ id, versionId }))
    // Le brouillon a changé côté serveur : on repart de son état réel.
    if (result.ok) window.location.reload()
    else setError(result.error)
  }

  if (versions.length === 0)
    return (
      <p className="empty">Chaque publication gardera ici une version, à restaurer en un clic.</p>
    )
  return (
    <>
      <h2>Versions publiées</h2>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <p className="help">Recharge la page pour voir une version que tu viens de publier.</p>
      <ul className="versions">
        {versions.map((version) => (
          <li key={version.id}>
            <strong>
              Version {version.number}
              {version.publishedAt > now && ' (programmée)'}
            </strong>
            <span>{format.format(new Date(version.publishedAt))}</span>
            {version.author && <small>par {version.author}</small>}
            {confirming === version.id ? (
              <div className="confirm">
                <p>
                  {online
                    ? 'Le site affichera de nouveau cette version, et ton brouillon actuel sera remplacé.'
                    : 'Ton brouillon actuel sera remplacé.'}
                </p>
                <button type="button" className="primary" onClick={() => restore(version.id)}>
                  Confirmer
                </button>{' '}
                <button type="button" onClick={() => setConfirming(null)}>
                  Garder l'actuelle
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirming(version.id)}>
                Revenir à cette version
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
