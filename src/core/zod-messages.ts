import { z } from 'zod'

type Issue = Parameters<z.core.$ZodErrorMap>[0]

const SIZES: Record<string, (issue: { maximum?: unknown; minimum?: unknown }) => string> = {
  string: ({ maximum, minimum }) =>
    maximum === undefined
      ? `Texte trop court : ${minimum} caractères minimum.`
      : `Texte trop long : ${maximum} caractères maximum.`,
  array: ({ maximum, minimum }) =>
    maximum === undefined
      ? `Il en faut au moins ${minimum}.`
      : `Trop d’éléments : ${maximum} maximum.`,
}

/** Choix entre « vide » et un vrai format : c'est l'erreur du second qui aide. */
const unionMessage = (errors: readonly z.core.$ZodIssue[][]) => errors.at(-1)?.[0]?.message

export function describeIssue(issue: Issue): string {
  if (issue.code === 'too_big' || issue.code === 'too_small') {
    const size = SIZES[issue.origin]
    if (size) return size(issue)
    return 'maximum' in issue ? `${issue.maximum} au maximum.` : `${issue.minimum} au minimum.`
  }
  if (issue.code === 'invalid_format' && issue.format === 'date') return 'Choisis une date.'
  if (issue.code === 'invalid_format' && issue.format === 'email') return 'E-mail invalide.'
  if (issue.code === 'invalid_union')
    return unionMessage(issue.errors as z.core.$ZodIssue[][]) ?? 'Saisie invalide.'
  return 'Saisie invalide.'
}

// `customError` et non `localeError` : Zod remet l'anglais dans le second à chaque
// fois qu'il est chargé. Un message écrit dans un schéma garde la priorité.
z.config({ customError: describeIssue })
