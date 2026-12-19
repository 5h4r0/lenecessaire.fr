import sharp from 'sharp'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBlock } from '@/blocks/registry'
import { documentContentSchema } from '@/blocks/schema'
import { DIFFICULTY_BITS, solves } from '@/core/challenge'
import { todo } from '@/core/placeholders'
import { createUser, login, userFromToken } from '@/server/auth'
import { createChallenge, receiveMessage } from '@/server/contact'
import { db } from '@/server/db'
import * as documents from '@/server/documents'
import { openMedia, storeMedia, trashMedia } from '@/server/media'
import { saveSettings } from '@/server/settings'
import { applyStarter } from '@/server/starter'
import { TRADES } from '@/starters/trades'
import { resetDatabase } from '../reset'

const content = (title: string) =>
  documentContentSchema.parse({ blocks: [createBlock('cta', { title })] })

const heading = (resolved: documents.Resolved) => {
  if (resolved.kind !== 'document') return resolved.kind
  const [block] = resolved.document.content.blocks
  return block?.type === 'cta' ? block.title : null
}

beforeEach(async () => {
  await resetDatabase()
  await saveSettings({ name: 'Test' })
})

describe('documents', () => {
  it('un brouillon ne change pas le site avant publication', async () => {
    const doc = await documents.createDocument({
      type: 'PAGE',
      title: 'Page',
      content: content('v1'),
    })
    expect(heading(await documents.resolvePath(['page']))).toBe('missing')
    await documents.publishDocument(doc.id, null)
    await documents.saveDraft(doc.id, 1, { title: 'Page', content: content('v2') })
    expect(heading(await documents.resolvePath(['page']))).toBe('v1')
    await documents.publishDocument(doc.id, null)
    expect(heading(await documents.resolvePath(['page']))).toBe('v2')
  })

  it('refuse d’écraser le travail d’une autre personne', async () => {
    const doc = await documents.createDocument({ type: 'PAGE', title: 'Page' })
    await documents.saveDraft(doc.id, 1, { title: 'A', content: content('A') })
    await expect(
      documents.saveDraft(doc.id, 1, { title: 'B', content: content('B') }),
    ).rejects.toThrow('modifiée ailleurs')
  })

  it('restaure une version et la remet en ligne', async () => {
    const doc = await documents.createDocument({
      type: 'PAGE',
      title: 'Page',
      content: content('v1'),
    })
    const first = await documents.publishDocument(doc.id, null)
    await documents.saveDraft(doc.id, 1, { title: 'Page', content: content('v2') })
    await documents.publishDocument(doc.id, null)
    await documents.restoreVersion(doc.id, first.id, null)
    expect(heading(await documents.resolvePath(['page']))).toBe('v1')
    expect((await documents.getDocument(doc.id))?.versions).toHaveLength(3)
  })

  it('une publication programmée garde l’ancienne version jusqu’à l’heure', async () => {
    const doc = await documents.createDocument({
      type: 'PAGE',
      title: 'Page',
      content: content('v1'),
    })
    await documents.publishDocument(doc.id, null)
    await documents.saveDraft(doc.id, 1, { title: 'Page', content: content('v2') })
    const planned = await documents.publishDocument(doc.id, null, new Date(Date.now() + 3_600_000))
    expect(heading(await documents.resolvePath(['page']))).toBe('v1')
    await db.version.update({ where: { id: planned.id }, data: { publishedAt: new Date() } })
    expect(heading(await documents.resolvePath(['page']))).toBe('v2')
  })

  it('bloque les textes d’exemple, sauf en démonstration', async () => {
    const doc = await documents.createDocument({
      type: 'PAGE',
      title: 'Page',
      content: content(todo('titre')),
    })
    await expect(documents.publishDocument(doc.id, null)).rejects.toThrow("texte(s) d'exemple")
    await saveSettings({ name: 'Test', demo: true })
    await documents.publishDocument(doc.id, null)
    expect((await documents.resolvePath(['page'])).kind).toBe('document')
  })

  it('redirige l’ancienne adresse, y compris après un aller-retour', async () => {
    const doc = await documents.createDocument({ type: 'PAGE', title: 'Un' })
    await documents.publishDocument(doc.id, null)
    await documents.changeSlug(doc.id, 'deux')
    expect(await documents.resolvePath(['un'])).toEqual({ kind: 'redirect', to: '/deux' })
    await documents.changeSlug(doc.id, 'un')
    expect((await documents.resolvePath(['un'])).kind).toBe('document')
    expect(await documents.resolvePath(['deux'])).toEqual({ kind: 'redirect', to: '/un' })
  })

  it('corriger un texte en ligne garde sa date et sa place', async () => {
    const [old, recent] = [new Date('2026-01-01'), new Date('2026-06-01')]
    const ids: string[] = []
    for (const [title, date] of [
      ['Ancienne', old],
      ['Récente', recent],
    ] as const) {
      const doc = await documents.createDocument({ type: 'POST', title })
      await documents.publishDocument(doc.id, null)
      await db.version.updateMany({ where: { documentId: doc.id }, data: { publishedAt: date } })
      ids.push(doc.id)
    }
    await documents.publishDocument(ids[0] as string, null)
    const [first, second] = await documents.listPublicDocuments()
    expect([first?.title, second?.title]).toEqual(['Récente', 'Ancienne'])
    expect(second?.publishedAt).toEqual(old)
    expect(second?.updatedAt.getTime()).toBeGreaterThan(recent.getTime())
    const resolved = await documents.resolvePath(['actualites', 'ancienne'])
    expect(resolved.kind === 'document' && resolved.document.publishedAt).toEqual(old)
  })

  it('demander une traduction mise à la corbeille la fait revenir', async () => {
    const doc = await documents.createDocument({ type: 'PAGE', title: 'Page' })
    const english = await documents.createTranslation(doc.id, 'en')
    await documents.trashDocument(english.id)
    expect((await documents.createTranslation(doc.id, 'en')).id).toBe(english.id)
    expect((await documents.getDocument(english.id))?.deletedAt).toBeNull()
  })

  it('ne prend pas une adresse réservée', async () => {
    const doc = await documents.createDocument({ type: 'PAGE', title: 'Manage' })
    expect(doc.slug).toBe('manage-2')
  })

  it('protège l’accueil et vide ce qui est en corbeille du site', async () => {
    const home = await documents.createDocument({ type: 'PAGE', title: 'Accueil', isHome: true })
    await expect(documents.trashDocument(home.id)).rejects.toThrow('accueil')
    const doc = await documents.createDocument({ type: 'PAGE', title: 'Page' })
    await documents.publishDocument(doc.id, null)
    await documents.trashDocument(doc.id)
    expect((await documents.resolvePath(['page'])).kind).toBe('missing')
  })
})

describe('médias', () => {
  const photo = () =>
    sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#2c5140' } })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer()

  it('allège, redresse et décline une photo', async () => {
    const media = await storeMedia(await photo(), 'IMG 01.JPG')
    expect(media).toMatchObject({ kind: 'IMAGE', ext: 'webp' })
    expect(media.height).toBeGreaterThan(media.width as number)
    expect((await openMedia(media.id, '640.webp'))?.mime).toBe('image/webp')
    expect(await openMedia(media.id, '641.webp')).toBeNull()
    expect(await openMedia(media.id, '320.webp')).toBeNull()
    expect(await openMedia(media.id, '../../../../.env')).toBeNull()
  })

  it('garde deux tailles, la grande étant l’original', async () => {
    const media = await storeMedia(await photo(), 'a.jpg')
    expect(Math.max(media.width as number, media.height as number)).toBe(1600)
    expect((await openMedia(media.id, '1600.webp'))?.path).toMatch(/original\.webp$/)
    expect((await openMedia(media.id, '640.webp'))?.path).toMatch(/640\.webp$/)
  })

  it('refuse de supprimer un fichier utilisé', async () => {
    const media = await storeMedia(await photo(), 'a.jpg')
    const doc = await documents.createDocument({
      type: 'PAGE',
      title: 'Avec photo',
      content: { blocks: [createBlock('image', { image: media.id })] },
    })
    await expect(trashMedia(media.id)).rejects.toThrow('Avec photo')
    await documents.saveDraft(doc.id, 1, { title: 'Avec photo', content: content('sans') })
    await trashMedia(media.id)
    expect(await openMedia(media.id, 'original.webp')).toBeNull()
  })

  it('refuse un SVG déguisé en image', async () => {
    await expect(storeMedia(Buffer.from('<svg onload="alert(1)"/>'), 'logo.png')).rejects.toThrow(
      'Format non accepté',
    )
  })
})

describe('connexion', () => {
  const account = {
    name: 'A',
    email: 'a@test.fr',
    password: 'motdepasse-solide',
    role: 'OWNER' as const,
  }

  it('ouvre une session et refuse un mauvais mot de passe', async () => {
    await createUser(account)
    const result = await login({ email: 'A@test.fr', password: account.password, code: '' }, '1')
    if (result.status !== 'ok') throw new Error('connexion attendue')
    expect((await userFromToken(result.token))?.email).toBe('a@test.fr')
    expect(await userFromToken('faux')).toBeNull()
    await expect(login({ email: 'a@test.fr', password: 'non', code: '' }, '1')).rejects.toThrow(
      'incorrect',
    )
  })

  it('bloque après dix échecs, même avec le bon mot de passe', async () => {
    await createUser(account)
    for (let i = 0; i < 10; i++)
      await expect(
        login({ email: account.email, password: 'non', code: '' }, `ip${i}`),
      ).rejects.toThrow('incorrect')
    await expect(login({ ...account, code: '' }, 'autre')).rejects.toThrow('Trop d’essais')
  })
})

describe('formulaire', () => {
  const message = { name: 'Client', email: 'client@test.fr', message: 'Bonjour, un devis ?' }

  it('accepte une réponse juste une seule fois', async () => {
    const challenge = createChallenge()
    let answer = 0
    while (!(await solves(challenge, answer, DIFFICULTY_BITS))) answer++
    await receiveMessage({ ...message, challenge, answer }, 'ip')
    await expect(receiveMessage({ ...message, challenge, answer }, 'ip')).rejects.toThrow('expiré')
    expect(await db.contactMessage.count()).toBe(1)
  })

  it('refuse un défi fabriqué et ignore un robot', async () => {
    await expect(
      receiveMessage({ ...message, challenge: 'a.9999999999999.b', answer: 0 }, 'ip'),
    ).rejects.toThrow('expiré')
    await receiveMessage({ ...message, website: 'spam', challenge: '', answer: 0 }, 'ip')
    expect(await db.contactMessage.count()).toBe(0)
  })
})

describe('métiers', () => {
  it.each(TRADES.map((trade) => trade.id))('%s donne un site complet', async (trade) => {
    await applyStarter({ trade, name: 'Démo', demo: true, authorId: null })
    const pages = await documents.listPublicDocuments()
    expect(pages.filter((page) => page.isHome)).toHaveLength(1)
    const ids = new Set(pages.map((page) => page.id))
    const links = JSON.stringify(pages.map((page) => page.content)).matchAll(/doc:([0-9a-f-]{36})/g)
    for (const [, id] of links) expect(ids.has(id as string)).toBe(true)
  })

  it('ne remplace jamais un vrai site', async () => {
    await documents.createDocument({ type: 'PAGE', title: 'Mon travail' })
    await expect(
      applyStarter({ trade: 'macon', name: 'x', demo: true, authorId: null }),
    ).rejects.toThrow('déjà des pages')
    expect(await db.document.count()).toBe(1)
  })
})
