/**
 * Polices installées sur les appareils : aucun téléchargement, donc aucune
 * requête vers Google et un affichage immédiat.
 */
export const FONT_KEYS = ['system', 'humanist', 'geometric', 'serif', 'slab', 'rounded'] as const
export type FontKey = (typeof FONT_KEYS)[number]

export const FONTS: Record<FontKey, { label: string; stack: string }> = {
  system: { label: 'Moderne', stack: 'system-ui, sans-serif' },
  humanist: {
    label: 'Chaleureuse',
    stack: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  },
  geometric: {
    label: 'Géométrique',
    stack: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif",
  },
  serif: {
    label: 'Classique',
    stack: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, Georgia, serif",
  },
  slab: {
    label: 'Solide',
    stack: "Rockwell, 'Rockwell Nova', 'Roboto Slab', 'DejaVu Serif', 'Sitka Small', serif",
  },
  rounded: {
    label: 'Arrondie',
    stack:
      "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, 'Arial Rounded MT', Calibri, sans-serif",
  },
}

function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Rapport de contraste WCAG entre deux couleurs #rrggbb (de 1 à 21). */
export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (high + 0.05) / (low + 0.05)
}

/** Noir ou blanc, selon ce qui se lit le mieux sur la couleur donnée. */
export const readableOn = (hex: string): string =>
  contrast(hex, '#ffffff') >= contrast(hex, '#111111') ? '#ffffff' : '#111111'

type Theme = {
  primary: string
  accent: string
  background: string
  text: string
  headingFont: FontKey
  bodyFont: FontKey
  radius: number
}

export const themeVariables = (theme: Theme): Record<string, string> => ({
  '--primary': theme.primary,
  '--on-primary': readableOn(theme.primary),
  '--accent': theme.accent,
  '--on-accent': readableOn(theme.accent),
  '--bg': theme.background,
  '--text': theme.text,
  '--radius': `${theme.radius}px`,
  '--font-heading': FONTS[theme.headingFont].stack,
  '--font-body': FONTS[theme.bodyFont].stack,
})

export function themeWarnings(theme: Theme): string[] {
  const warnings: string[] = []
  if (contrast(theme.text, theme.background) < 4.5)
    warnings.push('Le texte se lit mal sur le fond : fonce le texte ou éclaircis le fond.')
  if (contrast(theme.primary, theme.background) < 3)
    warnings.push('La couleur principale ressort peu sur le fond.')
  return warnings
}
