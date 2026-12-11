import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { type Access, canAccess } from '@/core/access'
import { UserError } from '@/core/errors'
import { type CurrentUser, userFromToken } from '@/server/auth'

const COOKIE = 'session'

export const readToken = async () => (await cookies()).get(COOKIE)?.value

export const currentUser = cache(async () => userFromToken(await readToken()))

export async function setSessionCookie(token: string, expires: Date) {
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    expires,
  })
}

export const clearSessionCookie = async () => (await cookies()).delete(COOKIE)

export type { Access }

/** À appeler dans chaque page : une mise en page parente ne protège pas ses pages. */
export async function requirePage(access: Access = 'EDITOR'): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/manage/login')
  if (!canAccess(user, access)) redirect('/manage')
  return user
}

/** À appeler dans chaque action : elle est joignable sans passer par la page. */
export async function requireAction(access: Access): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) throw new UserError('Ta session a expiré. Reconnecte-toi.')
  if (canAccess(user, access)) return user
  throw new UserError(
    access === 'OWNER'
      ? 'Seul le propriétaire du site peut faire cela.'
      : 'Le compte de démonstration ne peut pas faire cela.',
  )
}
