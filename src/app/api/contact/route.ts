import { after } from 'next/server'
import { clientIp, errorMessage, isSameOrigin } from '@/lib/request'
import { notifyMessage, receiveMessage } from '@/server/contact'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Requête refusée.' }, { status: 403 })
  if (Number(request.headers.get('content-length') ?? 0) > 20_000)
    return Response.json({ error: 'Message trop long.' }, { status: 413 })
  try {
    const message = await receiveMessage(
      await request.json().catch(() => null),
      clientIp(request.headers),
    )
    // Le message est déjà enregistré : une panne d'e-mail ne le fait pas perdre,
    // et le visiteur n'attend pas l'envoi.
    if (message)
      after(() =>
        notifyMessage(message).catch((error) => console.error('E-mail non envoyé :', error)),
      )
    return Response.json({ ok: true })
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 400 })
  }
}
