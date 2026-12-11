import { z } from 'zod'
import { linkSchema } from './links'
import { FONT_KEYS, STYLE_KEYS } from './theme'

const line = z.string().max(300).default('')
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Couleur attendue au format #rrggbb.')
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure attendue, par exemple 09:00.')

export const DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const

const slotSchema = z
  .object({ from: time, to: time })
  .refine((slot) => slot.from !== slot.to, "L'heure de fin doit être différente du début.")

const weekSchema = z.array(z.array(slotSchema).max(3)).length(7)

const periodSchema = z
  .object({
    label: z.string().trim().min(1, 'Donne un nom à cette période.').max(80),
    from: z.iso.date(),
    to: z.iso.date(),
    closed: z.boolean().default(false),
    week: weekSchema,
  })
  .refine((period) => period.from <= period.to, 'La fin doit suivre le début.')

const menuItemSchema = z.object({
  label: z.string().trim().min(1, 'Chaque lien a besoin d’un nom.').max(60),
  href: linkSchema,
})

const menusSchema = z.object({
  header: z.array(menuItemSchema).max(12).default([]),
  footer: z.array(menuItemSchema).max(20).default([]),
})

export const siteSettingsSchema = z.object({
  name: z.string().trim().min(1, 'Le nom du site est obligatoire.').max(100),
  tagline: line,
  logo: z.uuid().nullable().default(null),
  demo: z.boolean().default(false),
  locales: z
    .array(z.enum(['fr', 'en', 'es']))
    .min(1)
    .default(['fr']),
  business: z
    .object({
      address: line,
      postalCode: z.string().max(12).default(''),
      city: line,
      phone: z.string().max(40).default(''),
      email: z.union([z.literal(''), z.email('E-mail invalide.')]).default(''),
      legalName: line,
      siret: z.string().max(20).default(''),
      schemaType: z
        .string()
        .regex(/^[A-Za-z]{3,40}$/)
        .default('LocalBusiness'),
    })
    .prefault({}),
  theme: z
    .object({
      primary: color.default('#1f5c42'),
      accent: color.default('#b9d36c'),
      background: color.default('#ffffff'),
      text: color.default('#17251e'),
      headingFont: z.enum(FONT_KEYS).default('system'),
      bodyFont: z.enum(FONT_KEYS).default('system'),
      radius: z.number().int().min(0).max(28).default(10),
      style: z.enum(STYLE_KEYS).default('simple'),
    })
    .prefault({}),
  hours: z
    .object({
      week: weekSchema.default([[], [], [], [], [], [], []]),
      note: line,
      periods: z.array(periodSchema).max(20).default([]),
    })
    .prefault({}),
  team: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Le nom est obligatoire.').max(100),
        role: line,
        bio: z.string().max(2000).default(''),
        photo: z.uuid().nullable().default(null),
      }),
    )
    .max(40)
    .default([]),
  reviews: z
    .array(
      z.object({
        author: z.string().trim().min(1, "L'auteur est obligatoire.").max(100),
        text: z.string().trim().min(1, "Le texte de l'avis est obligatoire.").max(2000),
        source: line,
      }),
    )
    .max(60)
    .default([]),
  shop: z
    .object({
      enabled: z.boolean().default(false),
      pickup: z.boolean().default(true),
      pickupNote: line,
      shipping: z.boolean().default(false),
      shippingCents: z.number().int().min(0).max(100_000).default(0),
      /** Livraison offerte à partir de ce montant ; `null` : jamais. */
      freeFromCents: z.number().int().min(1).max(10_000_000).nullable().default(null),
      /** Page des conditions de vente. */
      terms: z.uuid().nullable().default(null),
    })
    .prefault({}),
  menus: z
    .object({
      fr: menusSchema.prefault({}),
      en: menusSchema.prefault({}),
      es: menusSchema.prefault({}),
    })
    .prefault({}),
})

export type SiteSettingsData = z.infer<typeof siteSettingsSchema>
export type Locale = SiteSettingsData['locales'][number]
export type Week = z.infer<typeof weekSchema>

/** Période exceptionnelle en cours à une date donnée (AAAA-MM-JJ). */
export const activePeriod = (hours: SiteSettingsData['hours'], today: string) =>
  hours.periods.find((period) => period.from <= today && today <= period.to) ?? null
