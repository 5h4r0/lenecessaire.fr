import 'server-only'
import type { CurrentUser } from '@/server/auth'
import { errorMessage } from './request'
import { type Access, requireAction } from './session'

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string }

/** Passage obligé de chaque action : vérifie le rôle et traduit les erreurs. */
export async function run<T>(
  access: Access,
  work: (user: CurrentUser) => Promise<T>,
): Promise<Result<T>> {
  try {
    return { ok: true, data: await work(await requireAction(access)) }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}
