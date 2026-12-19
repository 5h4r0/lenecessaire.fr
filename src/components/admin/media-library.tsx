'use client'

import { Upload } from 'lucide-react'
import { type ChangeEvent, useState } from 'react'
import { trashMediaAction, updateAltAction } from '@/app/manage/actions'
import { fileSize, type MediaInfo, mediaUrl } from '@/core/media'
import { Dialog } from './dialog'
import { ACCEPT, MediaThumb } from './media-picker'
import { orOffline } from './or-offline'
import { uploadFile } from './upload'

export function MediaLibrary({ initial }: { initial: MediaInfo[] }) {
  const [items, setItems] = useState(initial)
  const [open, setOpen] = useState<MediaInfo | null>(null)
  const [alt, setAlt] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    event.target.value = ''
    setBusy(true)
    setErrors([])
    for (const file of files) {
      try {
        const media = await uploadFile(file)
        setItems((current) => [media, ...current])
      } catch (failure) {
        setErrors((current) => [...current, (failure as Error).message])
      }
    }
    setBusy(false)
  }

  async function save() {
    if (!open) return
    const result = await orOffline(updateAltAction({ id: open.id, alt }))
    if (!result.ok) return setErrors([result.error])
    setItems((current) => current.map((item) => (item.id === open.id ? { ...item, alt } : item)))
    setOpen(null)
  }

  async function remove() {
    if (!open) return
    const result = await orOffline(trashMediaAction(open.id))
    if (!result.ok) return setErrors([result.error])
    setItems((current) => current.filter((item) => item.id !== open.id))
    setOpen(null)
  }

  const alerts = errors.map((error) => (
    <p className="alert" role="alert" key={error}>
      {error}
    </p>
  ))

  return (
    <>
      <header className="page-title">
        <h1>Médias</h1>
        <label className="button primary">
          <Upload size={18} aria-hidden="true" /> {busy ? 'Envoi…' : 'Envoyer des fichiers'}
          <input
            type="file"
            className="sr"
            multiple
            disabled={busy}
            accept={Object.values(ACCEPT).join(',')}
            onChange={upload}
          />
        </label>
      </header>
      {!open && alerts}
      <p className="help">Photos, PDF, sons et vidéos. Les photos sont allégées automatiquement.</p>
      {items.length === 0 && (
        <p className="empty">Ta médiathèque est vide. Envoie une première photo.</p>
      )}
      <div className="media-grid">
        {items.map((media) => (
          <button
            type="button"
            className="media-item"
            key={media.id}
            onClick={() => {
              setErrors([])
              setAlt(media.alt)
              setOpen(media)
            }}
          >
            <MediaThumb media={media} />
            <span>{media.name}</span>
            <small>
              {fileSize(media.size)}
              {media.kind === 'IMAGE' && !media.alt && ' · sans description'}
            </small>
          </button>
        ))}
      </div>
      {open && (
        <Dialog title={open.name} onClose={() => setOpen(null)} side>
          <div className="stack">
            <div className="media-large">
              <MediaThumb media={open} />
            </div>
            {open.kind === 'IMAGE' && (
              <label className="field">
                Description de l'image
                <input
                  value={alt}
                  maxLength={300}
                  onChange={(event) => setAlt(event.target.value)}
                />
                <small>Lue aux personnes malvoyantes et utile pour Google.</small>
              </label>
            )}
            {alerts}
            <div className="dialog-actions">
              <button type="button" className="danger" onClick={remove}>
                Supprimer
              </button>
              <a className="button" href={mediaUrl(open)} target="_blank" rel="noopener">
                Ouvrir
              </a>
              {open.kind === 'IMAGE' && (
                <button type="button" className="primary" onClick={save}>
                  Enregistrer
                </button>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
