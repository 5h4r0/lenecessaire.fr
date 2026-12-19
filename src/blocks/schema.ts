import { z } from 'zod'
import { isStripePaymentLink, linkSchema, parseEmbed } from '@/core/links'
import { richTextSchema } from '@/core/rich-text'

const line = z.string().max(300).default('')
const paragraph = z.string().max(5000).default('')
const mediaId = z.uuid().nullable().default(null)
const button = z
  .object({ label: z.string().max(80).default(''), href: linkSchema.default('') })
  .default({ label: '', href: '' })
const background = z.enum(['plain', 'soft', 'strong']).default('plain')

/** Deux blocs « half » qui se suivent se placent côte à côte sur grand écran. */
const width = z.enum(['full', 'half']).default('full')

const common = { id: z.uuid(), hidden: z.boolean().default(false), background, width }
const list = <T extends z.ZodType>(item: T, max = 40) => z.array(item).max(max).default([])

export const blockSchema = z.discriminatedUnion('type', [
  z.object({
    ...common,
    type: z.literal('hero'),
    eyebrow: line,
    title: line,
    text: paragraph,
    image: mediaId,
    primary: button,
    secondary: button,
    layout: z.enum(['split', 'cover', 'center']).default('split'),
    facts: list(z.object({ value: z.string().max(40).default(''), label: line }), 4),
  }),
  z.object({ ...common, type: z.literal('text'), body: richTextSchema }),
  z.object({
    ...common,
    type: z.literal('image'),
    image: mediaId,
    caption: line,
    size: z.enum(['normal', 'wide', 'full']).default('normal'),
  }),
  z.object({
    ...common,
    type: z.literal('gallery'),
    title: line,
    images: list(z.uuid(), 60),
  }),
  z.object({ ...common, type: z.literal('slider'), title: line, images: list(z.uuid(), 30) }),
  z.object({
    ...common,
    type: z.literal('columns'),
    title: line,
    columns: z
      .array(z.object({ image: mediaId, body: richTextSchema }))
      .min(1)
      .max(3),
  }),
  z.object({
    ...common,
    type: z.literal('cta'),
    title: line,
    text: paragraph,
    primary: button,
    secondary: button,
    form: z.boolean().default(false),
  }),
  z.object({ ...common, type: z.literal('video'), media: mediaId, caption: line }),
  z.object({ ...common, type: z.literal('audio'), title: line, media: mediaId }),
  z.object({
    ...common,
    type: z.literal('embed'),
    url: z
      .string()
      .trim()
      .max(500)
      .default('')
      .refine(
        (v) => v === '' || parseEmbed(v) !== null,
        'Adresse YouTube, Vimeo ou SoundCloud attendue.',
      ),
    caption: line,
  }),
  z.object({ ...common, type: z.literal('pdf'), media: mediaId, title: line, text: paragraph }),
  z.object({
    ...common,
    type: z.literal('faq'),
    title: line,
    items: list(z.object({ question: line, answer: paragraph })),
  }),
  z.object({
    ...common,
    type: z.literal('steps'),
    title: line,
    items: list(z.object({ title: line, text: paragraph, image: mediaId }), 12),
  }),
  z.object({
    ...common,
    type: z.literal('cards'),
    title: line,
    intro: paragraph,
    items: list(z.object({ title: line, text: paragraph, image: mediaId, button })),
  }),
  z.object({
    ...common,
    type: z.literal('offers'),
    title: line,
    intro: paragraph,
    items: list(
      z.object({
        name: line,
        price: z.string().max(60).default(''),
        text: paragraph,
        features: paragraph,
        highlighted: z.boolean().default(false),
        button,
      }),
    ),
  }),
  z.object({
    ...common,
    type: z.literal('collection'),
    title: line,
    source: z.enum(['SERVICE', 'PROJECT', 'POST']).default('SERVICE'),
    limit: z.number().int().min(1).max(60).default(6),
  }),
  z.object({
    ...common,
    type: z.literal('products'),
    title: line,
    limit: z.number().int().min(1).max(24).default(8),
  }),
  z.object({ ...common, type: z.literal('team'), title: line }),
  z.object({ ...common, type: z.literal('reviews'), title: line }),
  z.object({ ...common, type: z.literal('hours'), title: line }),
  z.object({
    ...common,
    type: z.literal('contact'),
    title: line,
    showMapLink: z.boolean().default(true),
  }),
  z.object({ ...common, type: z.literal('form'), title: line, text: paragraph }),
  z.object({
    ...common,
    type: z.literal('buy'),
    name: line,
    price: z.string().max(60).default(''),
    text: paragraph,
    image: mediaId,
    label: z.string().max(80).default('Acheter'),
    url: z
      .string()
      .trim()
      .max(500)
      .default('')
      .refine(isStripePaymentLink, 'Colle un lien de paiement Stripe (https://buy.stripe.com/…).'),
  }),
])

export type Block = z.infer<typeof blockSchema>
export type BlockType = Block['type']
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>

export const documentContentSchema = z.object({
  blocks: z.array(blockSchema).max(100).default([]),
  excerpt: z.string().max(600).default(''),
  cover: mediaId,
  seoTitle: z.string().max(120).default(''),
  seoDescription: z.string().max(320).default(''),
  noindex: z.boolean().default(false),
})

export type DocumentContent = z.infer<typeof documentContentSchema>
