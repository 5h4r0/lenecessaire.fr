'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { ADMIN_THEME_COOKIE, type AdminTheme } from '@/core/admin-theme'

const CHOICES = [
  { theme: 'light', label: 'Thème clair', icon: Sun },
  { theme: 'dark', label: 'Thème sombre', icon: Moon },
  { theme: 'system', label: 'Comme l’appareil', icon: Monitor },
] as const

export function ThemeSwitch({ initial }: { initial: AdminTheme }) {
  const [current, setCurrent] = useState(initial)
  const choose = (theme: AdminTheme) => {
    // biome-ignore lint/suspicious/noDocumentCookie: cookieStore manque encore à des navigateurs récents ; simple préférence, rien de secret.
    document.cookie = `${ADMIN_THEME_COOKIE}=${theme}; path=/manage; max-age=31536000; samesite=lax`
    document.documentElement.dataset.theme = theme
    setCurrent(theme)
  }
  return (
    <fieldset className="theme-switch">
      <legend className="sr">Apparence</legend>
      {CHOICES.map(({ theme, label, icon: Icon }) => (
        <button
          key={theme}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={current === theme}
          onClick={() => choose(theme)}
        >
          <Icon size={17} aria-hidden="true" />
        </button>
      ))}
    </fieldset>
  )
}
