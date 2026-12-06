import { beforeEach, describe, expect, it } from 'vitest'
import { documentContentSchema } from '@/blocks/schema'
import { htmlToBlocks } from '@/import/html-to-blocks'
import { importWordpress, mediaKey, parseExport } from '@/import/wordpress'
import { db } from '@/server/db'
import { saveDraft } from '@/server/documents'
import { resetDatabase } from '../reset'

const ID = '11111111-1111-4111-8111-111111111111'

const convert = (html: string) => {
  const problems: string[] = []
  const blocks = htmlToBlocks(html, {
    media: (url) => (url.includes('connue') ? ID : null),
    link: (url) => url,
    report: (problem) => problems.push(problem),
  })
  return { blocks, problems }
}

const item = (id: number, title: string, html: string, extra = '') => `<item>
  <title><![CDATA[${title}]]></title><link>http://wp.test/page-${id}/</link>
  <wp:post_id>${id}</wp:post_id><wp:post_name>page-${id}</wp:post_name>
  <wp:post_type>page</wp:post_type><wp:status>publish</wp:status>
  <content:encoded><![CDATA[${html}]]></content:encoded>${extra}</item>`

const wxr = (items: string) => `<?xml version="1.0"?><rss><channel>
  <wp:base_site_url>http://wp.test</wp:base_site_url><wp:base_blog_url>http://wp.test</wp:base_blog_url>${items}</channel></rss>`

describe('conversion HTML', () => {
  it('garde la structure et coupe le texte autour des images', () => {
    const { blocks } = convert(
      '<h2>Titre</h2><p>Un <strong>mot</strong></p><figure><img src="connue.jpg"><figcaption>Lég</figcaption></figure><ul><li>a<ul><li>b</li></ul></li></ul>',
    )
    expect(blocks.map((block) => block.type)).toEqual(['text', 'image', 'text'])
    expect(blocks[1]).toMatchObject({ image: ID, caption: 'Lég' })
    expect(JSON.stringify(blocks[2])).toContain('"b"')
  })
  it('élimine les scripts et les liens dangereux', () => {
    const { blocks } = convert(
      '<script>alert(1)</script><p onclick="x()"><a href="javascript:alert(1)">clic</a></p>',
    )
    const json = JSON.stringify(blocks)
    expect(json).toContain('clic')
    expect(json).not.toMatch(/javascript|alert|onclick/)
  })
  it('signale ce qu’il ne reprend pas', () => {
    const { problems } = convert(
      '<!-- wp:acme/slider /--><p>[gallery ids="1"]</p>[contact-form-7 id="1"]<img src="perdue.jpg"><iframe src="https://evil.test"></iframe>',
    )
    expect(problems.join()).toMatch(/acme\/slider/)
    expect(problems.join()).toMatch(/contact-form-7/)
    expect(problems.join()).toMatch(/perdue\.jpg/)
    expect(problems.join()).toMatch(/evil\.test/)
  })
})

describe('import', () => {
  beforeEach(resetDatabase)

  it('relie les pages entre elles et ne crée pas de doublon', async () => {
    const xml = wxr(
      item(1, 'Une', '<p><a href="http://wp.test/page-2/">voir</a></p>') +
        item(2, 'Deux &amp; trois', '<p>ok</p>'),
    )
    expect(await importWordpress({ xml })).toMatchObject({ created: 2, updated: 0 })
    expect(await importWordpress({ xml })).toMatchObject({ created: 0, updated: 2 })
    const docs = await db.document.findMany({
      orderBy: { slug: 'asc' },
      select: { id: true, title: true, draft: true, online: true },
    })
    expect(docs.map((doc) => doc.title)).toEqual(['Une', 'Deux & trois'])
    expect(JSON.stringify(docs[0]?.draft)).toContain(`doc:${docs[1]?.id}`)
    expect(docs.every((doc) => !doc.online)).toBe(true)
  })

  it('ne touche pas à une page retravaillée ici', async () => {
    const xml = wxr(item(1, 'Une', '<p>ancien</p>'))
    await importWordpress({ xml })
    const doc = await db.document.findFirstOrThrow({ select: { id: true } })
    await saveDraft(doc.id, 1, { title: 'Retravaillée', content: documentContentSchema.parse({}) })
    expect((await importWordpress({ xml })).unchanged).toEqual(['Une'])
    expect((await db.document.findFirstOrThrow({ select: { title: true } })).title).toBe(
      'Retravaillée',
    )
  })

  it('refuse les déclarations d’entités', () => {
    expect(() => parseExport('<!DOCTYPE x [<!ENTITY a "b">]><rss/>')).toThrow('DOCTYPE')
  })
  it('reconnaît une image sous toutes ses tailles', () => {
    expect(mediaKey('http://wp.test/a/photo-300x200.jpg')).toBe(mediaKey('/a/photo-scaled.jpg?x=1'))
  })
})
