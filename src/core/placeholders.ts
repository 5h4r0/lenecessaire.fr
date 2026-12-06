/** Repère des textes d'exemple fournis par les démarrages par métier. */
export const todo = (what: string): string => `[À compléter : ${what}]`

const PATTERN = /\[À compléter : [^\]]+\]/g

/** Textes d'exemple encore présents, où qu'ils soient dans le contenu. */
export function findPlaceholders(value: unknown): string[] {
  if (typeof value === 'string') return value.match(PATTERN) ?? []
  if (Array.isArray(value)) return value.flatMap(findPlaceholders)
  if (value && typeof value === 'object') return Object.values(value).flatMap(findPlaceholders)
  return []
}
