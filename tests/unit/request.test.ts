import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { priceSchema } from '@/core/shop'
import {
  decodeSegments,
  errorMessage,
  isSameOrigin,
  publicErrorMessage,
  readBody,
} from '@/lib/request'

describe('origine d’une écriture', () => {
  const from = (origin?: string) =>
    isSameOrigin(
      new Request('http://localhost/api/contact', {
        headers: { host: 'site.test', ...(origin === undefined ? {} : { origin }) },
      }),
    )
  it('accepte le site lui-même', () => {
    expect(from('https://site.test')).toBe(true)
  })
  it('refuse un autre site, une origine absente, « null » ou illisible', () => {
    for (const origin of ['https://autre.test', 'https://site.test.autre.test', 'null', '%%', ''])
      expect(from(origin)).toBe(false)
    expect(from()).toBe(false)
  })
})

describe('corps d’une requête', () => {
  const post = (body: BodyInit, headers: HeadersInit = {}) =>
    new Request('http://localhost/', {
      method: 'POST',
      body,
      headers,
      duplex: 'half',
    } as RequestInit)

  it('rend le texte, accents compris', async () => {
    expect(await readBody(post('été'), 5)).toBe('été')
    expect(await readBody(new Request('http://localhost/'), 5)).toBe('')
  })

  it('refuse une taille annoncée trop grande sans rien lire', async () => {
    expect(await readBody(post('a', { 'content-length': '99' }), 5)).toBeNull()
  })

  it('coupe un envoi par morceaux dès que la limite est passée', async () => {
    let sent = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent++
        controller.enqueue(new Uint8Array(1000))
      },
    })
    expect(await readBody(post(endless), 10_000)).toBeNull()
    expect(sent).toBeLessThan(20)
  })
})

describe('adresses reçues', () => {
  it('lit les accents et refuse l’illisible', () => {
    expect(decodeSegments(['caf%C3%A9', 'a'])).toEqual(['café', 'a'])
    for (const bad of ['%E0%A4', 'a%00b']) expect(decodeSegments([bad])).toBeNull()
  })
})

describe('messages d’erreur', () => {
  const message = (schema: z.ZodType, value: unknown) => errorMessage(schema.safeParse(value).error)

  it('explique en français ce que le schéma ne précise pas', () => {
    expect(message(z.string().max(3), 'abcd')).toBe('Texte trop long : 3 caractères maximum.')
    expect(message(z.string().min(3), 'a')).toBe('Texte trop court : 3 caractères minimum.')
    expect(message(z.array(z.string()).max(1), ['a', 'b'])).toBe('Trop d’éléments : 1 maximum.')
    expect(message(z.iso.date(), '')).toBe('Choisis une date.')
    expect(message(z.string(), undefined)).toBe('Saisie invalide.')
  })

  it('garde le message du schéma, même derrière un choix', () => {
    expect(message(z.string().min(1, 'Le nom manque.'), '')).toBe('Le nom manque.')
    expect(message(z.union([z.literal(''), priceSchema]), 'x')).toBe(
      'Prix attendu, par exemple 12,50.',
    )
  })

  it('vouvoie les visiteurs et ne montre jamais une erreur interne', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const inner = new Error('mot de passe de la base')
    expect(publicErrorMessage(inner)).toBe('Une erreur est survenue. Réessayez.')
    expect(errorMessage(inner)).toBe('Une erreur est survenue. Réessaie.')
    log.mockRestore()
  })
})
