import { z } from 'zod'

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const DOCUMENT_LINK = new RegExp(`^doc:(${UUID})$`)
const MEDIA_LINK = new RegExp(`^media:(${UUID})$`)

/**
 * Un lien interne vise l'identifiant de la page (`doc:…`) et non son adresse :
 * renommer une page ou changer de domaine ne casse donc rien.
 * Tout autre protocole que ceux listés (javascript:, data:…) est refusé.
 */
export function isSafeLink(value: string): boolean {
  if (value === '') return true
  if (DOCUMENT_LINK.test(value) || MEDIA_LINK.test(value)) return true
  if (/^#[\w-]*$/.test(value)) return true
  if (/^mailto:[^\s<>"]+@[^\s<>"]+$/i.test(value)) return true
  if (/^tel:[+\d][\d .()-]*$/i.test(value)) return true
  if (!/^https?:\/\//i.test(value)) return false
  return URL.canParse(value)
}

export const linkSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(isSafeLink, 'Lien non autorisé. Utilise une adresse https://, un e-mail ou une page.')

export const documentIdFromLink = (href: string): string | null =>
  DOCUMENT_LINK.exec(href)?.[1] ?? null
export const mediaIdFromLink = (href: string): string | null => MEDIA_LINK.exec(href)?.[1] ?? null

/** Seuls les liens de paiement hébergés par Stripe sont acceptés. */
export function isStripePaymentLink(value: string): boolean {
  if (value === '') return true
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  return url.protocol === 'https:' && url.hostname === 'buy.stripe.com'
}

export type Embed = { provider: 'youtube' | 'soundcloud' | 'vimeo'; src: string }

/** Transforme une adresse collée en lecteur autorisé, ou `null`. */
export function parseEmbed(value: string): Embed | null {
  if (!URL.canParse(value)) return null
  const url = new URL(value)
  if (url.protocol !== 'https:') return null
  const host = url.hostname.replace(/^(www|m)\./, '')

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be'
        ? url.pathname.slice(1)
        : (url.searchParams.get('v') ?? /^\/(?:embed|shorts|live)\/([^/]+)/.exec(url.pathname)?.[1])
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null
    return { provider: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = /(\d{6,12})/.exec(url.pathname)?.[1]
    return id
      ? { provider: 'vimeo', src: `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1` }
      : null
  }
  if (host === 'soundcloud.com') {
    const track = encodeURIComponent(`https://soundcloud.com${url.pathname}`)
    return {
      provider: 'soundcloud',
      src: `https://w.soundcloud.com/player/?url=${track}&auto_play=true`,
    }
  }
  return null
}
