/**
 * Deux tailles d'image, une petite et une grande : une liste fermée, sinon
 * n'importe qui remplirait le disque. La grande est l'original, plafonné à
 * l'envoi ; elle suffit à un téléphone à écran dense en pleine largeur.
 */
export const SMALL_IMAGE = 640
export const LARGE_IMAGE = 1600
export const IMAGE_WIDTHS = [SMALL_IMAGE, LARGE_IMAGE] as const

export type MediaInfo = {
  id: string
  kind: 'IMAGE' | 'AUDIO' | 'VIDEO' | 'PDF'
  name: string
  alt: string
  ext: string
  mime: string
  size: number
  width: number | null
  height: number | null
}

export const mediaUrl = (media: Pick<MediaInfo, 'id' | 'ext'>): string =>
  `/media/${media.id}/original.${media.ext}`

export const imageUrl = (id: string, width: number): string => `/media/${id}/${width}.webp`

export function imageSrcSet(media: MediaInfo): string {
  const natural = media.width ?? LARGE_IMAGE
  const widths = IMAGE_WIDTHS.filter((width) => width < natural)
  const next = IMAGE_WIDTHS.find((width) => width >= natural)
  return [...widths, ...(next ? [next] : [])]
    .map((width) => `${imageUrl(media.id, width)} ${Math.min(width, natural)}w`)
    .join(', ')
}

export const fileSize = (bytes: number): string =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`
