import 'server-only'
import type * as auth from '@/server/auth'
import { errorMessage } from './request'
import { requireAction } from './session'

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string }

/** Passage obligé de chaque action : vérifie le rôle et traduit les erreurs. */
export async function run<T>(
  role: auth.CurrentUser['role'],
  work: (user: auth.CurrentUser) => Promise<T>,
): Promise<Result<T>> {
  try {
    return { ok: true, data: await work(await requireAction(role)) }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}
