import 'server-only'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { UserError } from '@/core/errors'
import { IMAGE_WIDTHS, LARGE_IMAGE, type MediaInfo } from '@/core/media'
import { db } from './db'

// Une image à la fois, sans cache : la mémoire du serveur est comptée.
sharp.concurrency(1)
sharp.cache(false)

const MB = 1024 * 1024
export const MAX_UPLOAD = 60 * MB
const MAX_IMAGE = 25 * MB
const MAX_PIXELS = 60_000_000

const root = () =>
  path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? './data', 'media')
const originalPath = (id: string, ext: string) => path.join(root(), id, `original.${ext}`)

const select = {
  id: true,
  kind: true,
  name: true,
  alt: true,
  ext: true,
  mime: true,
  size: true,
  width: true,
  height: true,
} as const

type FileType = { kind: MediaInfo['kind']; mime: string; ext: string }

/** Le type est lu dans le contenu : le nom et le type annoncés ne prouvent rien. */
export function detectType(bytes: Buffer): FileType | null {
  const ascii = (start: number, end: number) => bytes.toString('latin1', start, end)
  const image: FileType = { kind: 'IMAGE', mime: 'image/webp', ext: 'webp' }
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return image
  if (ascii(1, 4) === 'PNG' || ascii(0, 4) === 'GIF8') return image
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return image
  if (ascii(0, 5) === '%PDF-') return { kind: 'PDF', mime: 'application/pdf', ext: 'pdf' }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE')
    return { kind: 'AUDIO', mime: 'audio/wav', ext: 'wav' }
  if (ascii(0, 4) === 'OggS') return { kind: 'AUDIO', mime: 'audio/ogg', ext: 'ogg' }
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12)
    if (brand.startsWith('avif')) return image
    if (/^(heic|heix|mif1|hevc)/.test(brand)) return null
    if (brand.startsWith('M4A')) return { kind: 'AUDIO', mime: 'audio/mp4', ext: 'm4a' }
    return { kind: 'VIDEO', mime: 'video/mp4', ext: 'mp4' }
  }
  if (bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])))
    return { kind: 'VIDEO', mime: 'video/webm', ext: 'webm' }
  if (ascii(0, 3) === 'ID3' || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0))
    return { kind: 'AUDIO', mime: 'audio/mpeg', ext: 'mp3' }
  return null
}

export async function storeMedia(bytes: Buffer, fileName: string, alt = ''): Promise<MediaInfo> {
  if (bytes.length > MAX_UPLOAD) throw new UserError('Fichier trop lourd (60 Mo maximum).')
  const type = detectType(bytes)
  if (!type)
    throw new UserError('Format non accepté. Utilise JPG, PNG, WebP, GIF, PDF, MP3, WAV ou MP4.')

  let content = bytes
  let size: { width: number; height: number } | null = null
  if (type.kind === 'IMAGE') {
    if (bytes.length > MAX_IMAGE) throw new UserError('Image trop lourde (25 Mo maximum).')
    try {
      // autoOrient applique le sens de prise de vue ; les données EXIF, dont la
      // position GPS, ne sont pas conservées.
      const output = await sharp(bytes, { limitInputPixels: MAX_PIXELS })
        .autoOrient()
        .resize({
          width: LARGE_IMAGE,
          height: LARGE_IMAGE,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true })
      content = output.data
      size = { width: output.info.width, height: output.info.height }
    } catch {
      throw new UserError('Cette image est illisible ou trop grande.')
    }
  }

  const id = randomUUID()
  await mkdir(path.join(root(), id), { recursive: true })
  await writeFile(originalPath(id, type.ext), content)
  return db.media.create({
    data: {
      id,
      ...type,
      ...(size ?? {}),
      name: path.basename(fileName).slice(0, 200) || 'fichier',
      alt: alt.slice(0, 300),
      size: content.length,
    },
    select,
  })
}

export const listMedia = (kind?: MediaInfo['kind']): Promise<MediaInfo[]> =>
  db.media.findMany({
    where: { deletedAt: null, ...(kind ? { kind } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 500,
    select,
  })

export const findMedia = (ids: string[]): Promise<MediaInfo[]> =>
  ids.length === 0
    ? Promise.resolve([])
    : db.media.findMany({ where: { id: { in: ids }, deletedAt: null }, select })

export const updateAlt = (id: string, alt: string) =>
  db.media.update({ where: { id }, data: { alt: alt.slice(0, 300) }, select: { id: true } })

/** Pages et réglages qui utilisent un fichier, brouillons compris. */
export async function mediaUsage(id: string): Promise<{ id: string | null; title: string }[]> {
  const documents = await db.$queryRaw<{ id: string; title: string }[]>`
    SELECT DISTINCT d.id, d.title FROM documents d
    LEFT JOIN versions v ON v.document_id = d.id AND d.online
      AND v.number = (SELECT max(number) FROM versions WHERE document_id = d.id AND published_at <= now())
    WHERE d.deleted_at IS NULL
      AND (position(${id} in d.draft::text) > 0 OR position(${id} in v.content::text) > 0)`
  const settings = await db.$queryRaw<{ used: boolean }[]>`
    SELECT position(${id} in data::text) > 0 AS used FROM site_settings`
  const products = await db.product.findMany({
    where: { photos: { has: id }, deletedAt: null },
    select: { name: true },
  })
  return [
    ...documents,
    ...products.map((product) => ({ id: null, title: product.name })),
    ...(settings[0]?.used ? [{ id: null, title: 'Réglages du site' }] : []),
  ]
}

export async function trashMedia(id: string) {
  const usage = await mediaUsage(id)
  if (usage.length > 0)
    throw new UserError(`Fichier utilisé par : ${usage.map((item) => item.title).join(', ')}.`)
  await db.media.update({ where: { id }, data: { deletedAt: new Date() } })
}

export type MediaFile = { path: string; mime: string; size: number; name: string }

const building = new Map<string, Promise<void>>()

/** Fichier original, ou taille d'image créée à la première demande. */
export async function openMedia(id: string, file: string): Promise<MediaFile | null> {
  const media = await db.media.findFirst({ where: { id, deletedAt: null }, select })
  if (!media) return null
  const original = originalPath(id, media.ext)

  if (file === `original.${media.ext}`)
    return { path: original, mime: media.mime, size: (await stat(original)).size, name: media.name }

  const width = Number(/^(\d+)\.webp$/.exec(file)?.[1])
  if (media.kind !== 'IMAGE' || !IMAGE_WIDTHS.some((allowed) => allowed === width)) return null

  // La grande taille est l'original, sauf pour une image envoyée avant le
  // plafond actuel : on n'enregistre pas deux fois le même fichier.
  if (width >= (media.width ?? 0))
    return { path: original, mime: media.mime, size: (await stat(original)).size, name: media.name }

  const target = path.join(root(), id, `${width}.webp`)
  const exists = await stat(target).catch(() => null)
  if (!exists) {
    // Deux visiteurs simultanés partagent le même calcul.
    const job =
      building.get(target) ??
      (async () => {
        const data = await sharp(await readFile(original))
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer()
        const temporary = `${target}.${randomUUID()}.tmp`
        await writeFile(temporary, data)
        await rename(temporary, target)
      })().finally(() => building.delete(target))
    building.set(target, job)
    await job
  }
  return { path: target, mime: 'image/webp', size: (await stat(target)).size, name: media.name }
}
