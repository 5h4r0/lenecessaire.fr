/** Apparence du back-office, gardée dans un cookie : le serveur l'applique avant l'affichage. */
export const ADMIN_THEMES = ['system', 'light', 'dark'] as const
export type AdminTheme = (typeof ADMIN_THEMES)[number]

export const ADMIN_THEME_COOKIE = 'admin_theme'

/** `system` si la valeur manque ou n'est pas connue. */
export const parseAdminTheme = (value: string | undefined): AdminTheme =>
  ADMIN_THEMES.find((theme) => theme === value) ?? 'system'
