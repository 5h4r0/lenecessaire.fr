import type { Result } from '@/lib/run'

/** Sans réseau, une action échoue sans réponse : l'écran doit le dire, pas se figer. */
export const orOffline = <T>(work: Promise<Result<T>>): Promise<Result<T>> =>
  work.catch(() => ({ ok: false, error: 'Connexion perdue. Réessaie dans un instant.' }))
