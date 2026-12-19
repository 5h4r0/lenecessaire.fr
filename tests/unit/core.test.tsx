import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { RenderContext } from '@/blocks/context'
import { BLOCK_TYPES, createBlock } from '@/blocks/registry'
import { BlockView, pairBlocks } from '@/blocks/views'
import { canAccess } from '@/core/access'
import { hasLeadingZeroBits } from '@/core/challenge'
import { isDemoAccount } from '@/core/demo-account'
import { isSafeLink, isStripePaymentLink, parseEmbed } from '@/core/links'
import { documentPath, parsePath } from '@/core/paths'
import { findPlaceholders, todo } from '@/core/placeholders'
import { richTextSchema } from '@/core/rich-text'
import { activePeriod, siteSettingsSchema } from '@/core/settings'
import { slugify } from '@/core/slug'
import { contrast } from '@/core/theme'
import { detectType } from '@/server/media'
import { totpCode, verifyTotp } from '@/server/totp'

const ctx: RenderContext = {
  locale: 'fr',
  settings: siteSettingsSchema.parse({ name: 'Test' }),
  media: {},
  links: {},
  items: [],
  products: [],
  editing: false,
}

describe('liens', () => {
  it.each([
    'javascript:alert(1)',
    ' javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    '//evil.test',
  ])('refuse %s', (value) => expect(isSafeLink(value)).toBe(false))
  it.each(['https://exemple.fr/a?b=c', 'mailto:a@b.fr', 'tel:+33 6 12', '#contact', ''])(
    'accepte %s',
    (value) => expect(isSafeLink(value)).toBe(true),
  )
  it('n’accepte que les vrais liens de paiement Stripe', () => {
    expect(isStripePaymentLink('https://buy.stripe.com/abc')).toBe(true)
    expect(isStripePaymentLink('https://buy.stripe.com.evil.test/abc')).toBe(false)
    expect(isStripePaymentLink('http://buy.stripe.com/abc')).toBe(false)
  })
  it('reconnaît les lecteurs autorisés', () => {
    expect(parseEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')?.src).toContain(
      'youtube-nocookie.com/embed/dQw4w9WgXcQ',
    )
    expect(parseEmbed('https://youtu.be/dQw4w9WgXcQ')?.provider).toBe('youtube')
    expect(parseEmbed('https://soundcloud.com/a/b')?.provider).toBe('soundcloud')
    expect(parseEmbed('https://evil.test/watch?v=dQw4w9WgXcQ')).toBeNull()
  })
})

describe('texte riche', () => {
  it('échappe le HTML saisi comme texte', () => {
    const body = richTextSchema.parse({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '<script>alert(1)</script> & <img onerror=x>' }],
        },
      ],
    })
    const html = renderToStaticMarkup(<BlockView block={createBlock('text', { body })} ctx={ctx} />)
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })
  it('refuse un lien dangereux et un nœud inconnu', () => {
    const withLink = (href: string) => ({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href } }] }],
        },
      ],
    })
    expect(richTextSchema.safeParse(withLink('javascript:alert(1)')).success).toBe(false)
    expect(richTextSchema.safeParse(withLink('https://ok.fr')).success).toBe(true)
    expect(richTextSchema.safeParse({ type: 'doc', content: [{ type: 'iframe' }] }).success).toBe(
      false,
    )
  })
})

describe('blocs', () => {
  it.each(BLOCK_TYPES)('%s s’affiche à vide, sur le site et dans l’éditeur', (type) => {
    const block = createBlock(type)
    for (const editing of [true, false])
      expect(() =>
        renderToStaticMarkup(<BlockView block={block} ctx={{ ...ctx, editing }} />),
      ).not.toThrow()
  })
  it('un bloc masqué reste absent du site', () => {
    const block = createBlock('cta', { title: 'Secret', hidden: true })
    expect(renderToStaticMarkup(<BlockView block={block} ctx={ctx} />)).toBe('')
  })
  it('un lien vers une page hors ligne ne s’affiche pas', () => {
    const href = 'doc:00000000-0000-4000-8000-000000000000'
    const block = createBlock('cta', { title: 'T', primary: { label: 'Aller', href } })
    expect(renderToStaticMarkup(<BlockView block={block} ctx={ctx} />)).not.toContain('Aller')
  })
})

describe('blocs côte à côte', () => {
  const half = (values = {}) => createBlock('cta', { width: 'half', ...values })
  const sides = (blocks: ReturnType<typeof half>[], context = ctx) => {
    const pairs = pairBlocks(blocks, context)
    return blocks.map((block) => pairs.get(block.id))
  }
  it('place les demi-largeurs deux par deux, sans laisser de moitié vide', () => {
    expect(sides([half(), half(), half()])).toEqual(['left', 'right', undefined])
    expect(sides([half(), createBlock('cta'), half()])).toEqual([undefined, undefined, undefined])
  })
  it('ignore un bloc masqué ou vide', () => {
    const hidden = half({ hidden: true })
    const empty = createBlock('products', { width: 'half' })
    expect(sides([half(), hidden, half()])).toEqual(['left', undefined, 'right'])
    expect(sides([empty, half()])).toEqual([undefined, undefined])
    expect(sides([empty, half()], { ...ctx, editing: true })).toEqual(['left', 'right'])
  })
})

describe('adresses', () => {
  it('un chemin relu redonne le même document', () => {
    for (const type of ['PAGE', 'POST', 'SERVICE', 'PROJECT'] as const)
      for (const locale of ['fr', 'en', 'es'] as const) {
        const path = documentPath({ type, locale, slug: 'mon-texte', isHome: false })
        expect(parsePath(path.slice(1).split('/'))).toEqual({ type, locale, slug: 'mon-texte' })
      }
    expect(parsePath([])).toEqual({ type: 'PAGE', locale: 'fr', slug: null })
    expect(parsePath(['en'])).toEqual({ type: 'PAGE', locale: 'en', slug: null })
  })
  it('crée des noms lisibles', () =>
    expect(slugify(' L’Œuvre d’été : 50 % ! ')).toBe('l-oeuvre-d-ete-50'))
})

describe('divers', () => {
  it('retrouve les textes d’exemple en profondeur', () => {
    expect(findPlaceholders({ a: [{ b: `Maçon à ${todo('ville')}` }], c: '[autre]' })).toEqual([
      '[À compléter : ville]',
    ])
  })
  it('choisit la période en cours, bornes comprises', () => {
    const week = [[], [], [], [], [], [], []]
    const { hours } = siteSettingsSchema.parse({
      name: 'x',
      hours: { week, periods: [{ label: 'Été', from: '2026-07-01', to: '2026-08-31', week }] },
    })
    expect(activePeriod(hours, '2026-07-01')?.label).toBe('Été')
    expect(activePeriod(hours, '2026-08-31')?.label).toBe('Été')
    expect(activePeriod(hours, '2026-09-01')).toBeNull()
  })
  it('calcule le contraste', () => expect(contrast('#000000', '#ffffff')).toBeCloseTo(21))
  it('compte les zéros de tête', () => {
    expect(hasLeadingZeroBits(new Uint8Array([0, 0b00000011]), 14)).toBe(true)
    expect(hasLeadingZeroBits(new Uint8Array([0, 0b00000111]), 14)).toBe(false)
  })
  it('suit la RFC 6238 et refuse un code rejoué', () => {
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
    expect(totpCode(secret, 1)).toBe('287082')
    const step = verifyTotp(secret, '287082', 0, 59_000)
    expect(step).toBe(1)
    expect(verifyTotp(secret, '287082', 1, 59_000)).toBeNull()
  })
  it('lit le vrai type d’un fichier', () => {
    expect(detectType(Buffer.from('%PDF-1.7'))?.kind).toBe('PDF')
    expect(detectType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull()
    expect(detectType(Buffer.from('<html><script>'))).toBeNull()
    expect(detectType(Buffer.from('MZ executable'))).toBeNull()
  })
})

describe('droits', () => {
  const owner = { role: 'OWNER', visitor: false } as const
  const editor = { role: 'EDITOR', visitor: false } as const
  const visitor = { role: 'EDITOR', visitor: true } as const

  it('réserve au propriétaire ce qui est à lui', () => {
    expect([owner, editor, visitor].map((user) => canAccess(user, 'OWNER'))).toEqual([
      true,
      false,
      false,
    ])
  })

  it('tient le compte de démonstration à l’écart des données des visiteurs', () => {
    expect([owner, editor, visitor].map((user) => canAccess(user, 'STAFF'))).toEqual([
      true,
      true,
      false,
    ])
    expect(canAccess(visitor, 'EDITOR')).toBe(true)
  })

  it('reconnaît le compte de démonstration quelle que soit la casse', () => {
    expect(isDemoAccount(' Visite@LeNecessaire.fr ')).toBe(true)
    expect(isDemoAccount('visite@exemple.fr')).toBe(false)
  })
})
