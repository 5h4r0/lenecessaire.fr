import 'server-only'
import { z } from 'zod'
import { UserError } from '@/core/errors'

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

export function errorMessage(error: unknown): string {
  if (error instanceof UserError) return error.message
  if (error instanceof z.ZodError) return error.issues[0]?.message ?? 'Saisie invalide.'
  console.error(error)
  return 'Une erreur est survenue. Réessaie.'
}
