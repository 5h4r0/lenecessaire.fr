import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { z } from 'zod'
import { openMedia } from '@/server/media'

type Params = { params: Promise<{ id: string; file: string }> }

export async function GET(request: Request, { params }: Params) {
  const { id, file } = await params
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 })
  const media = await openMedia(id, file)
  if (!media) return new Response(null, { status: 404 })

  const headers = new Headers({
    'content-type': media.mime,
    // Un fichier ne change jamais sous le même identifiant.
    'cache-control': 'public, max-age=31536000, immutable',
    'accept-ranges': 'bytes',
    'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(media.name)}`,
  })

  // Lecture par morceaux : indispensable à Safari et pour avancer dans un son.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '')
  let start = 0
  let end = media.size - 1
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, media.size - Number(range[2]))
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]))
    if (start > end)
      return new Response(null, {
        status: 416,
        headers: { 'content-range': `bytes */${media.size}` },
      })
    headers.set('content-range', `bytes ${start}-${end}/${media.size}`)
  }
  headers.set('content-length', String(end - start + 1))
  const stream = Readable.toWeb(createReadStream(media.path, { start, end })) as ReadableStream
  return new Response(stream, { status: headers.has('content-range') ? 206 : 200, headers })
}
