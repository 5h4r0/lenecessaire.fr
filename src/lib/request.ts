import 'server-only'
import { z } from 'zod'
import { UserError } from '@/core/errors'
import '@/core/zod-messages'

export const siteUrl = (): string =>
  (process.env.SITE_URL ?? 'http://localhost:3100').replace(/\/$/, '')

/**
 * Adresse du visiteur. Le proxy doit remplacer `x-real-ip`, sinon un visiteur
 * pourrait l'inventer pour contourner les limites.
 */
export const clientIp = (headers: Headers): string => headers.get('x-real-ip') ?? 'inconnue'

/** Refuse une écriture lancée depuis un autre site. */
export function isSameOrigin(request: Request): boolean {
  // « null » (page locale, cadre isolé) n'est pas une adresse : refusé aussi.
  const origin = URL.parse(request.headers.get('origin') ?? '')
  return origin !== null && origin.host === request.headers.get('host')
}

/**
 * Corps de la requête en texte, ou `null` s'il dépasse la limite. La taille annoncée
 * ne suffit pas : un envoi par morceaux n'en donne pas, et le lire en entier
 * remplissait la mémoire du serveur.
 */
export async function readBody(request: Request, maxBytes: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) return null
  if (!request.body) return ''
  const chunks: Uint8Array[] = []
  let size = 0
  // Sortir de la boucle ferme le flux : la suite n'est pas lue.
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength
    if (size > maxBytes) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** Morceaux d'adresse lisibles, ou `null`. PostgreSQL refuse le caractère nul. */
export function decodeSegments(segments: string[]): string[] | null {
  try {
    const decoded = segments.map(decodeURIComponent)
    return decoded.some((segment) => segment.includes('\0')) ? null : decoded
  } catch {
    return null
  }
}

/** Le back-office tutoie son utilisateur, le site public vouvoie ses visiteurs. */
export const publicErrorMessage = (error: unknown): string =>
  errorMessage(error, 'Une erreur est survenue. Réessayez.')

export function errorMessage(
  error: unknown,
  unexpected = 'Une erreur est survenue. Réessaie.',
): string {
  if (error instanceof UserError) return error.message
  if (error instanceof z.ZodError) return error.issues[0]?.message ?? 'Saisie invalide.'
  console.error(error)
  return unexpected
}
