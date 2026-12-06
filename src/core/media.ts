/** Largeurs servies : une liste fermée, sinon n'importe qui remplirait le disque. */
export const IMAGE_WIDTHS = [320, 640, 960, 1440, 2200] as const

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
  const natural = media.width ?? 2200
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
