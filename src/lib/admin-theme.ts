import { cookies } from 'next/headers'
import { ADMIN_THEME_COOKIE, type AdminTheme, parseAdminTheme } from '@/core/admin-theme'

export const readAdminTheme = async (): Promise<AdminTheme> =>
  parseAdminTheme((await cookies()).get(ADMIN_THEME_COOKIE)?.value)
