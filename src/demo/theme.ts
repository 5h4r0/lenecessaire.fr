import type { SiteSettingsData } from '@/core/settings'

/** Charte commune aux démonstrations : papier, encre, vert et terre cuite, style « Plan ». */
export const BLUEPRINT_THEME: Partial<SiteSettingsData['theme']> = {
  style: 'blueprint',
  primary: '#3f5140',
  accent: '#b5522b',
  background: '#f6f5f0',
  text: '#161614',
  headingFont: 'grotesk',
  bodyFont: 'grotesk',
  radius: 8,
}
