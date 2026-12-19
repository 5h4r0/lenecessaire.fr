import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as shopActions from '@/app/(shop)/actions'
import * as manage from '@/app/manage/actions'
import * as manageShop from '@/app/manage/shop-actions'
import { DEMO_ACCOUNT } from '@/core/demo-account'
import { createUser, login } from '@/server/auth'
import { db } from '@/server/db'
import { saveProduct } from '@/server/products'
import { getSettings, saveSettings } from '@/server/settings'
import { startFakeStripe } from '../fake-stripe'
import { resetDatabase } from '../reset'

// Next.js est remplacé par un simple pot à cookies : ce sont les vraies actions, avec
// les vrais droits, appelées comme le ferait quelqu'un qui contourne l'interface.
const jar = vi.hoisted(() => new Map<string, string>())
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }))
vi.mock('next/server', () => ({ after: () => undefined }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('introuvable')
  },
  redirect: (to: string) => {
    throw new Error(`vers ${to}`)
  },
}))

const password = 'motdepasse-de-test'
type Role = 'anonyme' | 'visiteur' | 'rédacteur' | 'propriétaire'
const tokens = new Map<Role, string>()

const signIn = async (role: Role, email: string) => {
  const result = await login({ email, password, code: '' }, role)
  if (result.status === 'ok') tokens.set(role, result.token)
}
const become = (role: Role) => {
  const token = tokens.get(role)
  jar.clear()
  if (token) jar.set('session', token)
}

const REFUSED = /session a expiré|Seul le propriétaire|compte de démonstration/

// Chaque action et le premier compte qui y a droit. Une action ajoutée sans être
// classée ici fait échouer le test : un droit oublié ne passe pas inaperçu.
const ACCESS: Record<string, Exclude<Role, 'anonyme'>> = {
  createDocumentAction: 'visiteur',
  saveDraftAction: 'visiteur',
  publishAction: 'visiteur',
  unpublishAction: 'visiteur',
  restoreVersionAction: 'visiteur',
  trashAction: 'visiteur',
  untrashAction: 'visiteur',
  changeSlugAction: 'visiteur',
  translateAction: 'visiteur',
  setTermsAction: 'visiteur',
  listMediaAction: 'visiteur',
  updateAltAction: 'visiteur',
  trashMediaAction: 'visiteur',
  saveActivityAction: 'visiteur',
  saveProductAction: 'visiteur',
  trashProductAction: 'visiteur',
  readMessageAction: 'rédacteur',
  trashMessageAction: 'rédacteur',
  changePasswordAction: 'rédacteur',
  startTotpAction: 'rédacteur',
  enableTotpAction: 'rédacteur',
  disableTotpAction: 'rédacteur',
  advanceOrderAction: 'rédacteur',
  saveSiteAction: 'propriétaire',
  applyStarterAction: 'propriétaire',
  createUserAction: 'propriétaire',
  removeUserAction: 'propriétaire',
  saveShopAction: 'propriétaire',
}
const PUBLIC = ['loginAction', 'logoutAction', 'forgotPasswordAction', 'resetPasswordAction']
const RANK: Role[] = ['anonyme', 'visiteur', 'rédacteur', 'propriétaire']
type Action = (input: unknown) => Promise<{ ok: boolean; error?: string }>
const actions = { ...manage, ...manageShop } as unknown as Record<string, Action>

describe('droits des actions du back-office', () => {
  beforeAll(async () => {
    await resetDatabase()
    await saveSettings({ name: 'Test', demo: true })
    await createUser({ name: 'P', email: 'p@test.fr', role: 'OWNER', password })
    await createUser({ name: 'R', email: 'r@test.fr', role: 'EDITOR', password })
    await createUser({ name: 'V', email: DEMO_ACCOUNT.email, role: 'EDITOR', password })
    await signIn('propriétaire', 'p@test.fr')
    await signIn('rédacteur', 'r@test.fr')
    await signIn('visiteur', DEMO_ACCOUNT.email)
  })
  afterAll(() => jar.clear())

  it('classe toutes les actions', () => {
    expect(Object.keys(actions).sort()).toEqual([...Object.keys(ACCESS), ...PUBLIC].sort())
  })

  it.each(Object.entries(ACCESS))('%s : à partir du compte « %s »', async (name, minimum) => {
    for (const role of RANK) {
      become(role)
      // Saisie volontairement invalide : passé le contrôle des droits, rien ne change.
      const result = await actions[name]?.(undefined)
      const refused = !result?.ok && REFUSED.test(result?.error ?? '')
      expect(refused, role).toBe(RANK.indexOf(role) < RANK.indexOf(minimum))
    }
  })

  it('un rédacteur ne crée pas de page et un propriétaire ne se supprime pas', async () => {
    become('rédacteur')
    expect(await manage.createDocumentAction({ type: 'PAGE', title: 'X' })).toMatchObject({
      ok: false,
    })
    become('propriétaire')
    const owner = await db.user.findUniqueOrThrow({
      where: { email: 'p@test.fr' },
      select: { id: true },
    })
    expect(await manage.removeUserAction(owner.id)).toMatchObject({ ok: false })
  })

  it('un jeton inventé ou une session expirée n’ouvre rien', async () => {
    jar.set('session', 'invente')
    expect(await manage.listMediaAction(undefined)).toMatchObject({ ok: false })
    become('rédacteur')
    await db.session.updateMany({ data: { expiresAt: new Date(0) } })
    expect(await manage.listMediaAction(undefined)).toMatchObject({ ok: false })
  })
})

describe('panier', () => {
  const form = (product: string, quantity: number) => {
    const data = new FormData()
    data.set('product', product)
    data.set('quantity', String(quantity))
    return data
  }
  const cart = () => JSON.parse(jar.get('cart') ?? '{}')
  let mug = ''

  beforeEach(async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_local')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test')
    vi.stubEnv('STRIPE_API_BASE', 'http://127.0.0.1:3112')
    jar.clear()
    await resetDatabase()
    await saveSettings({ name: 'Boutique', demo: true, shop: { enabled: true } })
    mug = (
      await saveProduct(
        null,
        {
          name: 'Tasse',
          category: '',
          description: '',
          price: '12,50',
          stock: '2',
          previousStock: '',
          photos: [],
          online: true,
        },
        true,
      )
    ).id
  })
  afterAll(() => vi.unstubAllEnvs())

  it('plafonne au stock et ignore une quantité ou un produit trafiqués', async () => {
    await expect(shopActions.addToCartAction(form(mug, 5))).rejects.toThrow('vers /panier')
    expect(cart()).toEqual({ [mug]: 2 })
    for (const bad of [form(mug, -3), form(mug, 1e9), form('pas-un-id', 1)])
      await shopActions.setQuantityAction(bad)
    expect(cart()).toEqual({ [mug]: 2 })
    jar.set('cart', '{"x":-1}')
    await shopActions.setQuantityAction(form(mug, 1))
    expect(cart()).toEqual({})
  })

  it('refuse un cookie de commande fabriqué', async () => {
    jar.set('order', `${mug}.${'0'.repeat(64)}`)
    await expect(shopActions.addToCartAction(form(mug, 1))).rejects.toThrow('vers /panier')
    expect(cart()).toEqual({ [mug]: 1 })
  })

  it('garde les articles réservés quand Stripe ne répond plus', async () => {
    const fake = await startFakeStripe({ port: 3112, webhookUrl: null, secret: 'whsec_test' })
    await shopActions.addToCartAction(form(mug, 2)).catch(() => undefined)
    const result = await shopActions.checkoutAction({
      name: 'Zoé',
      email: 'zoe@test.fr',
      delivery: 'PICKUP',
      terms: true,
      expectedCents: 2500,
    })
    expect(result.ok).toBe(true)
    await fake.close()
    await shopActions.setQuantityAction(form(mug, 1))
    expect(cart()).toEqual({ [mug]: 1 })
  })
})

describe('réglages', () => {
  it('deux rubriques enregistrées en même temps sont gardées toutes les deux', async () => {
    await resetDatabase()
    await saveSettings({ name: 'Test' })
    await createUser({ name: 'P', email: 'p@test.fr', role: 'OWNER', password })
    await signIn('propriétaire', 'p@test.fr')
    become('propriétaire')
    const results = await Promise.all([
      manage.saveSiteAction({ tagline: 'Phrase' }),
      manage.saveSiteAction({ name: 'Nouveau nom' }),
      manage.saveActivityAction({ reviews: [{ author: 'A', text: 'Bien' }] }),
    ])
    expect(results.every((result) => result.ok)).toBe(true)
    expect(await getSettings()).toMatchObject({
      name: 'Nouveau nom',
      tagline: 'Phrase',
      reviews: [{ author: 'A' }],
    })
  })
})
