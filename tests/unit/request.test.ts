import { describe, expect, it } from 'vitest'
import { isSameOrigin } from '@/lib/request'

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
