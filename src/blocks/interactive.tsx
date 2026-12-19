'use client'

import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { DIFFICULTY_BITS, solves } from '@/core/challenge'
import type { Embed } from '@/core/links'
import type { Labels } from './labels'

export function Slider({ children, labels }: { children: ReactNode; labels: Labels }) {
  const track = useRef<HTMLDivElement>(null)
  const move = (direction: number) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth, behavior: 'smooth' })
  return (
    <div className="slider">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: zone défilante, à atteindre au clavier */}
      <div className="slider-track" ref={track} tabIndex={0}>
        {children}
      </div>
      <div className="slider-nav">
        <button type="button" onClick={() => move(-1)} aria-label={labels.previous}>
          ←
        </button>
        <button type="button" onClick={() => move(1)} aria-label={labels.next}>
          →
        </button>
      </div>
    </div>
  )
}

const PROVIDERS: Record<Embed['provider'], string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  soundcloud: 'SoundCloud',
}

/** Le service externe n'est contacté qu'après un clic. */
export function EmbedPlayer({
  embed,
  title,
  labels,
}: {
  embed: Embed
  title: string
  labels: Labels
}) {
  const [playing, setPlaying] = useState(false)
  const name = PROVIDERS[embed.provider]
  if (playing)
    return (
      <iframe
        className={`embed embed-${embed.provider}`}
        src={embed.src}
        title={title || name}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  return (
    <button
      type="button"
      className={`embed embed-${embed.provider} embed-poster`}
      onClick={() => setPlaying(true)}
    >
      <span className="embed-play" aria-hidden="true">
        ▶
      </span>
      <strong>
        {labels.play} {name}
      </strong>
      <small>{labels.playNote}</small>
    </button>
  )
}

async function solveChallenge(): Promise<{ challenge: string; answer: number }> {
  const response = await fetch('/api/challenge', { cache: 'no-store' })
  const { challenge } = (await response.json()) as { challenge: string }
  for (let answer = 0; ; answer++)
    if (await solves(challenge, answer, DIFFICULTY_BITS)) return { challenge, answer }
}

type ContactFormProps = {
  labels: Labels
  disabled: boolean
  /** Sans téléphone et sur peu de hauteur, pour un appel à l'action. */
  short?: boolean
  /** Texte du bouton d'envoi, s'il diffère de « Envoyer ». */
  submit?: string
}

export function ContactForm({ labels, disabled, short = false, submit: action }: ContactFormProps) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setState('sending')
    setError('')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...fields, ...(await solveChallenge()) }),
      })
      const result = (await response.json()) as { error?: string }
      if (response.ok) return setState('sent')
      setError(result.error ?? labels.failed)
    } catch {
      setError(labels.failed)
    }
    setState('idle')
  }

  if (state === 'sent') return <output className="form-done">{labels.sent}</output>
  return (
    <form className="form" onSubmit={submit}>
      <label>
        {labels.name}
        <input name="name" autoComplete="name" required maxLength={100} />
      </label>
      <label>
        {labels.email}
        <input name="email" type="email" autoComplete="email" required maxLength={200} />
      </label>
      {!short && (
        <label>
          {labels.phone}
          <input name="phone" type="tel" autoComplete="tel" maxLength={40} />
        </label>
      )}
      <label className="form-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label className="form-wide">
        {labels.message}
        <textarea name="message" rows={short ? 2 : 5} required minLength={5} maxLength={5000} />
      </label>
      {error && (
        <p className="form-error form-wide" role="alert">
          {error}
        </p>
      )}
      <div className="form-wide">
        <button type="submit" className="btn" disabled={state === 'sending'}>
          {state === 'sending' ? labels.sending : action || labels.send}
        </button>
        <small>{labels.privacy}</small>
      </div>
    </form>
  )
}
