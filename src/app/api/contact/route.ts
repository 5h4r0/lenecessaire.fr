import { after } from 'next/server'
import { clientIp, isSameOrigin, parseJson, publicErrorMessage, readBody } from '@/lib/request'
import { notifyMessage, receiveMessage } from '@/server/contact'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Requête refusée.' }, { status: 403 })
  const body = await readBody(request, 20_000)
  if (body === null) return Response.json({ error: 'Message trop long.' }, { status: 413 })
  try {
    const message = await receiveMessage(parseJson(body), clientIp(request.headers))
    // Le message est déjà enregistré : une panne d'e-mail ne le fait pas perdre,
    // et le visiteur n'attend pas l'envoi.
    if (message)
      after(() =>
        notifyMessage(message).catch((error) => console.error('E-mail non envoyé :', error)),
      )
    return Response.json({ ok: true })
  } catch (error) {
    return Response.json({ error: publicErrorMessage(error) }, { status: 400 })
  }
}
