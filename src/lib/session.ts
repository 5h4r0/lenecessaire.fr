import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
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

/** À appeler dans chaque page : une mise en page parente ne protège pas ses pages. */
export async function requirePage(role: CurrentUser['role'] = 'EDITOR'): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/manage/login')
  if (role === 'OWNER' && user.role !== 'OWNER') redirect('/manage')
  return user
}

/** À appeler dans chaque action : elle est joignable sans passer par la page. */
export async function requireAction(role: CurrentUser['role']): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) throw new UserError('Ta session a expiré. Reconnecte-toi.')
  if (role === 'OWNER' && user.role !== 'OWNER')
    throw new UserError('Seul le propriétaire du site peut faire cela.')
  return user
}
