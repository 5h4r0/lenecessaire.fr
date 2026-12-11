import { errorMessage, isSameOrigin } from '@/lib/request'
import { currentUser } from '@/lib/session'
import { MAX_UPLOAD, storeMedia } from '@/server/media'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Requête refusée.' }, { status: 403 })
  const user = await currentUser()
  if (!user)
    return Response.json({ error: 'Ta session a expiré. Reconnecte-toi.' }, { status: 401 })
  // Le site de démonstration est public : un visiteur n'y dépose pas ses fichiers.
  if (user.visitor)
    return Response.json(
      { error: 'Le compte de démonstration n’envoie pas de fichiers : choisis une image déjà là.' },
      { status: 403 },
    )
  // Refusé avant lecture : le corps serait sinon entièrement chargé en mémoire.
  const length = Number(request.headers.get('content-length') ?? Number.POSITIVE_INFINITY)
  if (length > MAX_UPLOAD + 10_000)
    return Response.json({ error: 'Fichier trop lourd (60 Mo maximum).' }, { status: 413 })
  try {
    const file = (await request.formData()).get('file')
    if (!(file instanceof File)) return Response.json({ error: 'Aucun fichier.' }, { status: 400 })
    return Response.json(await storeMedia(Buffer.from(await file.arrayBuffer()), file.name))
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 400 })
  }
}
