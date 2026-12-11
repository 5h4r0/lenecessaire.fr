'use client'

import { FileText, Film, Music, Upload } from 'lucide-react'
import { type ChangeEvent, useEffect, useState } from 'react'
import { listMediaAction } from '@/app/manage/actions'
import type { MediaAccept } from '@/blocks/registry'
import { fileSize, imageUrl, type MediaInfo, SMALL_IMAGE } from '@/core/media'
import { Dialog } from './dialog'
import { uploadFile } from './upload'

export const ACCEPT: Record<MediaAccept, string> = {
  IMAGE: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
  AUDIO: 'audio/*',
  VIDEO: 'video/mp4,video/webm',
  PDF: 'application/pdf',
}

const ICONS = { AUDIO: Music, VIDEO: Film, PDF: FileText }

export function MediaThumb({ media }: { media: MediaInfo }) {
  if (media.kind === 'IMAGE')
    return <img src={imageUrl(media.id, SMALL_IMAGE)} alt={media.alt} loading="lazy" />
  const Icon = ICONS[media.kind]
  return (
    <span className="thumb-icon">
      <Icon size={30} aria-hidden="true" />
    </span>
  )
}

type Props = {
  accept: MediaAccept
  multiple?: boolean
  onPick: (media: MediaInfo[]) => void
  onClose: () => void
}

/** Panneau à mi-écran : la page en cours reste visible à côté. */
export function MediaPicker({ accept, multiple = false, onPick, onClose }: Props) {
  const [items, setItems] = useState<MediaInfo[] | null>(null)
  const [selected, setSelected] = useState<MediaInfo[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    listMediaAction(accept).then((result) => {
      if (result.ok) setItems(result.data)
      else setError(result.error)
    })
  }, [accept])

  function choose(media: MediaInfo) {
    if (!multiple) return onPick([media])
    setSelected((current) =>
      current.some((item) => item.id === media.id)
        ? current.filter((item) => item.id !== media.id)
        : [...current, media],
    )
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    event.target.value = ''
    setBusy(true)
    setError('')
    const added: MediaInfo[] = []
    for (const file of files) {
      try {
        const media = await uploadFile(file)
        if (media.kind === accept) added.push(media)
        else setError(`${file.name} : ce type de fichier ne convient pas ici.`)
      } catch (failure) {
        setError((failure as Error).message)
      }
    }
    setBusy(false)
    setItems((current) => [...added, ...(current ?? [])])
    if (!multiple && added[0]) onPick([added[0]])
    else setSelected((current) => [...current, ...added])
  }

  const query = search.trim().toLowerCase()
  const visible = (items ?? []).filter((item) =>
    `${item.name} ${item.alt}`.toLowerCase().includes(query),
  )

  return (
    <Dialog title="Choisir dans la médiathèque" onClose={onClose} side>
      <div className="row">
        <label className="button primary">
          <Upload size={18} aria-hidden="true" />
          {busy ? 'Envoi…' : 'Envoyer un fichier'}
          <input
            type="file"
            className="sr"
            accept={ACCEPT[accept]}
            multiple={multiple}
            disabled={busy}
            onChange={upload}
          />
        </label>
        <input
          type="search"
          placeholder="Rechercher"
          aria-label="Rechercher"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {items === null && !error && <p>Chargement…</p>}
      {items !== null && visible.length === 0 && (
        <p className="empty">Rien ici pour le moment. Envoie un fichier pour commencer.</p>
      )}
      <div className="media-grid">
        {visible.map((media) => (
          <button
            type="button"
            key={media.id}
            className="media-item"
            aria-pressed={multiple ? selected.some((item) => item.id === media.id) : undefined}
            onClick={() => choose(media)}
          >
            <MediaThumb media={media} />
            <span>{media.name}</span>
            <small>{fileSize(media.size)}</small>
          </button>
        ))}
      </div>
      {multiple && (
        <div className="dialog-actions">
          <button
            type="button"
            className="primary"
            disabled={selected.length === 0}
            onClick={() => onPick(selected)}
          >
            Ajouter {selected.length > 0 && `(${selected.length})`}
          </button>
        </div>
      )}
    </Dialog>
  )
}
