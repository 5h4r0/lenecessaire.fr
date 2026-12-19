'use client'

import { type CSSProperties, useState } from 'react'
import { saveSiteAction } from '@/app/manage/actions'
import type { Field } from '@/blocks/registry'
import { LOCALE_LABELS } from '@/core/paths'
import type { Locale, SiteSettingsData } from '@/core/settings'
import {
  FONT_KEYS,
  FONTS,
  STYLE_KEYS,
  STYLES,
  siteClass,
  themeVariables,
  themeWarnings,
} from '@/core/theme'
import { FieldsForm } from './fields'
import { SaveSection } from './save-section'

const IDENTITY: Field[] = [
  { kind: 'text', name: 'name', label: 'Nom du site' },
  { kind: 'text', name: 'tagline', label: 'Phrase de présentation' },
  { kind: 'media', name: 'logo', label: 'Logo', accept: 'IMAGE' },
]
const BUSINESS: Field[] = [
  { kind: 'text', name: 'address', label: 'Adresse' },
  { kind: 'text', name: 'postalCode', label: 'Code postal' },
  { kind: 'text', name: 'city', label: 'Ville' },
  { kind: 'text', name: 'phone', label: 'Téléphone' },
  { kind: 'text', name: 'email', label: 'E-mail' },
  { kind: 'text', name: 'legalName', label: 'Raison sociale' },
  { kind: 'text', name: 'siret', label: 'SIRET' },
]
const MENU_ITEM: Field[] = [
  { kind: 'text', name: 'label', label: 'Nom du lien' },
  { kind: 'link', name: 'href', label: 'Vers' },
]
const MENUS: Field[] = [
  {
    kind: 'list',
    name: 'header',
    label: 'Menu principal',
    item: 'Lien',
    max: 12,
    fields: MENU_ITEM,
  },
  { kind: 'list', name: 'footer', label: 'Pied de page', item: 'Lien', max: 20, fields: MENU_ITEM },
]
const THEME: Field[] = [
  {
    kind: 'select',
    name: 'style',
    label: 'Style',
    hint: 'Artisan : titres en capitales, chiffres clés, étapes numérotées, dernier lien du menu en bouton. Plan : cotes d’architecte, sections numérotées et béton.',
    options: STYLE_KEYS.map((key) => [key, STYLES[key]]),
  },
  {
    kind: 'select',
    name: 'headingFont',
    label: 'Police des titres',
    options: FONT_KEYS.map((key) => [key, FONTS[key].label]),
  },
  {
    kind: 'select',
    name: 'bodyFont',
    label: 'Police du texte',
    options: FONT_KEYS.map((key) => [key, FONTS[key].label]),
  },
  { kind: 'number', name: 'radius', label: 'Arrondi des angles (0 à 28)', min: 0, max: 28 },
]
const COLORS = [
  ['primary', 'Couleur principale'],
  ['accent', "Couleur d'accent"],
  ['background', 'Fond'],
  ['text', 'Texte'],
] as const

const LOCALES: Locale[] = ['fr', 'en', 'es']

export function SiteForm({ initial }: { initial: SiteSettingsData }) {
  const [data, setData] = useState(initial)
  const patch = (value: Partial<SiteSettingsData>) =>
    setData((current) => ({ ...current, ...value }))
  const warnings = themeWarnings(data.theme)
  return (
    <>
      <SaveSection
        title="Identité"
        save={() => saveSiteAction({ name: data.name, tagline: data.tagline, logo: data.logo })}
      >
        <FieldsForm fields={IDENTITY} values={data} onChange={patch} />
      </SaveSection>

      <SaveSection title="Coordonnées" save={() => saveSiteAction({ business: data.business })}>
        <FieldsForm
          fields={BUSINESS}
          values={data.business}
          onChange={(business) => patch({ business: business as SiteSettingsData['business'] })}
        />
      </SaveSection>

      <SaveSection title="Charte" save={() => saveSiteAction({ theme: data.theme })}>
        <div className="colors">
          {COLORS.map(([key, label]) => (
            <label className="field" key={key}>
              {label}
              <input
                type="color"
                value={data.theme[key]}
                onChange={(e) => patch({ theme: { ...data.theme, [key]: e.target.value } })}
              />
            </label>
          ))}
        </div>
        <FieldsForm
          fields={THEME}
          values={data.theme}
          onChange={(theme) => patch({ theme: theme as SiteSettingsData['theme'] })}
        />
        {warnings.map((warning) => (
          <p className="warning" key={warning}>
            {warning}
          </p>
        ))}
        <div
          className={`${siteClass(data.theme)} theme-preview`}
          style={themeVariables(data.theme) as CSSProperties}
        >
          <div className="wrap">
            <h2>Un titre de votre site</h2>
            <p>Un paragraphe pour juger de la lisibilité du texte sur le fond choisi.</p>
            <div className="buttons">
              <span className="btn">Bouton</span>
              <span className="btn btn-ghost">Second bouton</span>
            </div>
          </div>
        </div>
      </SaveSection>

      <SaveSection
        title="Langues"
        help="Retirer une langue masque ses liens, sans supprimer ses pages."
        save={() => saveSiteAction({ locales: data.locales })}
      >
        {LOCALES.map((locale) => (
          <label className="toggle" key={locale}>
            <input
              type="checkbox"
              checked={data.locales.includes(locale)}
              disabled={locale === 'fr'}
              onChange={(e) =>
                patch({
                  locales: LOCALES.filter((other) =>
                    other === locale ? e.target.checked : data.locales.includes(other),
                  ),
                })
              }
            />
            {LOCALE_LABELS[locale]}
          </label>
        ))}
      </SaveSection>

      {data.locales.map((locale) => (
        <SaveSection
          key={locale}
          title={data.locales.length > 1 ? `Menus (${LOCALE_LABELS[locale]})` : 'Menus'}
          help="Un lien vers une page hors ligne reste caché."
          save={() => saveSiteAction({ menus: data.menus })}
        >
          <FieldsForm
            fields={MENUS}
            values={data.menus[locale]}
            onChange={(menu) =>
              patch({ menus: { ...data.menus, [locale]: menu } as SiteSettingsData['menus'] })
            }
          />
        </SaveSection>
      ))}

      <SaveSection
        title="Démonstration"
        help="Affiche un bandeau, reste invisible pour Google et autorise les textes d'exemple."
        save={() => saveSiteAction({ demo: data.demo })}
      >
        <label className="toggle">
          <input
            type="checkbox"
            checked={data.demo}
            onChange={(e) => patch({ demo: e.target.checked })}
          />
          Ce site est une démonstration
        </label>
        {initial.demo && <a href="/manage/starter">Changer de métier pour cette démonstration</a>}
      </SaveSection>
    </>
  )
}
