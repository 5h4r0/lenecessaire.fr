import { clientIp, errorMessage, isSameOrigin } from '@/lib/request'
import { receiveMessage } from '@/server/contact'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Requête refusée.' }, { status: 403 })
  if (Number(request.headers.get('content-length') ?? 0) > 20_000)
    return Response.json({ error: 'Message trop long.' }, { status: 413 })
  try {
    await receiveMessage(await request.json().catch(() => null), clientIp(request.headers))
    return Response.json({ ok: true })
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 400 })
  }
}
