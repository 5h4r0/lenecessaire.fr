import { z } from 'zod'
import { linkSchema } from './links'

/**
 * Texte riche : un arbre fermé, jamais de HTML. Un nœud inconnu est refusé, et
 * le rendu passe par React, qui échappe le texte.
 */
const markSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }),
  z.object({ type: z.literal('italic') }),
  z.object({ type: z.literal('underline') }),
  z.object({ type: z.literal('strike') }),
  z.object({ type: z.literal('link'), attrs: z.object({ href: linkSchema }) }),
])

export type RichMark = z.infer<typeof markSchema>

const CONTAINERS = [
  'paragraph',
  'bulletList',
  'orderedList',
  'listItem',
  'blockquote',
  'heading',
] as const

export type RichNode =
  | { type: 'text'; text: string; marks?: RichMark[] }
  | { type: 'hardBreak' | 'horizontalRule' }
  | { type: (typeof CONTAINERS)[number]; attrs?: { level?: number }; content?: RichNode[] }

const nodeSchema: z.ZodType<RichNode> = z.lazy(() =>
  z.union([
    z.object({
      type: z.literal('text'),
      text: z.string().max(20_000),
      marks: z.array(markSchema).max(6).optional(),
    }),
    z.object({ type: z.enum(['hardBreak', 'horizontalRule']) }),
    z.object({
      type: z.enum(CONTAINERS),
      attrs: z.object({ level: z.number().int().min(2).max(4).optional() }).optional(),
      content: z.array(nodeSchema).max(1000).optional(),
    }),
  ]),
)

export const richTextSchema = z.object({
  type: z.literal('doc'),
  content: z.array(nodeSchema).max(1000).default([]),
})

export type RichText = z.infer<typeof richTextSchema>

export const emptyRichText = (): RichText => ({ type: 'doc', content: [{ type: 'paragraph' }] })

/** Paragraphes simples à partir de texte brut. */
export const richTextFrom = (...paragraphs: string[]): RichText => ({
  type: 'doc',
  content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
})

export function plainText(doc: RichText): string {
  const walk = (node: RichNode): string => {
    if (node.type === 'text') return node.text
    if (!('content' in node)) return ' '
    return `${(node.content ?? []).map(walk).join('')} `
  }
  return doc.content.map(walk).join('').replace(/\s+/g, ' ').trim()
}
