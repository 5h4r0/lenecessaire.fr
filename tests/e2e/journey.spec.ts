import { expect, type Page, test } from '@playwright/test'
import sharp from 'sharp'
import { totpCode } from '../../src/server/totp'
import { startSmtp } from '../smtp'

test.describe.configure({ mode: 'serial' })

async function login(page: Page, email = 'proprio@test.fr') {
  await page.goto('/manage/login')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Mot de passe').fill(process.env.USER_PASSWORD ?? '')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible()
}

const photo = (name: string, background: string) =>
  sharp({ create: { width: 1600, height: 1200, channels: 3, background } })
    .jpeg()
    .toBuffer()
    .then((buffer) => ({ name, mimeType: 'image/jpeg', buffer }))

let smtp: Awaited<ReturnType<typeof startSmtp>>
test.beforeAll(async () => {
  smtp = await startSmtp(2525)
})
test.afterAll(() => smtp.close())

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('404')) errors.push(message.text())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

test('un visiteur ne peut pas entrer', async ({ page, request }) => {
  for (const path of ['', '/site', '/users', '/content/pages', '/messages']) {
    await page.goto(`/manage${path}`)
    await expect(page).toHaveURL(/\/manage\/login$/)
  }
  const upload = await request.post('/manage/upload', {
    headers: { origin: 'http://localhost:3101' },
    multipart: { file: await photo('a.jpg', '#fff') },
  })
  expect(upload.status()).toBe(401)
  const foreign = await request.post('/api/contact', {
    headers: { origin: 'https://evil.test' },
    data: {},
  })
  expect(foreign.status()).toBe(403)
})

test('geste 1 : changer ses horaires, sans effacer le reste', async ({ page }) => {
  await login(page)
  await page.goto('/manage/activity')
  const team = page.locator('section', { has: page.getByRole('heading', { name: 'Équipe' }) })
  await team.getByRole('button', { name: 'Personne' }).click()
  await team.getByLabel('Nom').fill('Camille Martin')
  await team.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(team.getByText('Enregistré, déjà visible')).toBeVisible()

  const hours = page.locator('section', { has: page.getByRole('heading', { name: 'Horaires' }) })
  await hours.getByRole('button', { name: 'Ajouter un créneau le Lundi' }).click()
  await hours.getByLabel('Lundi, début').fill('08:30')
  await hours.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(hours.getByText('Enregistré, déjà visible')).toBeVisible()

  await page.goto('/contact')
  await expect(page.getByText('08:30 – 12:00')).toBeVisible()
  await page.goto('/a-propos')
  await expect(page.getByText('Camille Martin')).toBeVisible()
})

test('geste 2 : ajouter une réalisation avec trois photos', async ({ page }) => {
  await login(page)
  await page.goto('/manage/content/realisations')
  await page.getByRole('button', { name: 'Nouvelle réalisation' }).click()
  await page.getByLabel('Titre').fill('Extension à Chartres')
  await page.getByRole('button', { name: 'Créer' }).click()
  await page.waitForURL('**/manage/edit/**')
  await page.getByRole('button', { name: 'Ajouter un bloc' }).click()
  await page.getByRole('button', { name: /^Galerie/ }).click()
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await page
    .locator('dialog input[type=file]')
    .setInputFiles([
      await photo('un.jpg', '#2c5140'),
      await photo('deux.jpg', '#4f7d3a'),
      await photo('trois.jpg', '#c3dc7a'),
    ])
  await page.getByRole('button', { name: 'Ajouter (3)' }).click()
  await expect(page.locator('.canvas .gallery img')).toHaveCount(3)
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page.getByText('C’est en ligne.')).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: 'Extension à Chartres' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Extension à Chartres')
  const images = page.locator('.gallery img')
  await expect(images).toHaveCount(3)
  await expect
    .poll(() => images.first().evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
})

test('une page avec trois photos reste rapide sur un mobile lent', async ({ page, context }) => {
  await page.setViewportSize({ width: 412, height: 839 })
  // Une première visite crée les tailles d'image ; la mesure porte sur les suivantes.
  await page.goto('/realisations/extension-a-chartres', { waitUntil: 'networkidle' })
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 200_000,
    uploadThroughput: 90_000,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const scripts = new Set<string>()
  let scriptBytes = 0
  cdp.on('Network.responseReceived', (event) => {
    if (event.type === 'Script') scripts.add(event.requestId)
  })
  cdp.on('Network.loadingFinished', (event) => {
    if (scripts.has(event.requestId)) scriptBytes += event.encodedDataLength
  })
  await page.reload({ waitUntil: 'networkidle' })
  const lcp = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) =>
          resolve(list.getEntries().at(-1)?.startTime ?? Number.POSITIVE_INFINITY),
        ).observe({ type: 'largest-contentful-paint', buffered: true })
      }),
  )
  console.log(`LCP ${Math.round(lcp)} ms, JavaScript ${Math.round(scriptBytes / 1024)} Ko`)
  expect(lcp).toBeLessThan(2500)
  expect(scriptBytes).toBeGreaterThan(0)
  expect(scriptBytes).toBeLessThan(150 * 1024)
})

test('geste 3 : corriger une erreur en revenant en arrière', async ({ page }) => {
  await login(page)
  await page.goto('/')
  const original = await page.getByRole('heading', { level: 1 }).textContent()
  await page.goto('/manage/content/pages')
  await page.locator('.list a', { hasText: 'Accueil' }).click()
  await page.locator('[data-block=hero]').click()
  await page.getByLabel('Titre', { exact: true }).fill('Une grosse erreur')
  await expect(page.locator('.canvas h1')).toHaveText('Une grosse erreur')
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page.getByText('C’est en ligne.')).toBeVisible()
  const editor = page.url()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Une grosse erreur')

  await page.goto(editor)
  await page.getByRole('tab', { name: 'Versions' }).click()
  await page
    .locator('.versions li', { hasText: 'Version 1' })
    .getByRole('button', { name: 'Revenir à cette version' })
    .click()
  await page.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.locator('.canvas h1')).toHaveText(original ?? '')
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(original ?? '')
})

test('éditer : texte riche, déplacement au clavier, annulation', async ({ page }) => {
  await login(page)
  await page.goto('/manage/content/actualites')
  await page.getByRole('button', { name: 'Nouvelle actualité' }).click()
  await page.getByLabel('Titre').fill('Portes ouvertes')
  await page.getByRole('button', { name: 'Créer' }).click()
  await page.waitForURL('**/manage/edit/**')
  const add = async (name: RegExp) => {
    await page.getByRole('button', { name: 'Ajouter un bloc' }).click()
    await page.getByRole('button', { name }).click()
  }
  await add(/^Texte/)
  const editor = page.getByRole('textbox', { name: 'Texte' })
  await editor.click()
  await page.keyboard.type('Venez nous voir ')
  await page.getByRole('button', { name: 'Gras' }).click()
  await page.keyboard.type('samedi')
  await expect(page.locator('.canvas .rich strong')).toHaveText('samedi')
  await add(/^Étapes/)
  const order = () =>
    page
      .locator('.canvas-block')
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-block')))
  expect(await order()).toEqual(['text', 'steps'])

  await page.getByRole('button', { name: 'Déplacer Étapes' }).focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  await page.keyboard.press('ArrowUp')
  await page.waitForTimeout(300)
  await page.keyboard.press('Space')
  await expect.poll(order).toEqual(['steps', 'text'])
  await page.getByRole('button', { name: 'Supprimer Étapes' }).click()
  await expect.poll(order).toEqual(['text'])
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect.poll(order).toEqual(['steps', 'text'])
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible()
  await page.reload()
  expect(await order()).toEqual(['steps', 'text'])
  await expect(page.locator('.canvas .rich')).toContainText('Venez nous voir samedi')
})

test('le formulaire arrive dans les messages', async ({ page }) => {
  await page.goto('/contact')
  await page.getByLabel('Nom').fill('Dominique')
  await page.getByLabel('E-mail').fill('dominique@test.fr')
  await page.getByLabel('Message').fill('Bonjour, je voudrais un devis.')
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await expect(page.getByText('votre message est bien arrivé')).toBeVisible()
  await login(page)
  await page.goto('/manage/messages')
  await expect(page.getByText('je voudrais un devis')).toBeVisible()
  await expect.poll(() => smtp.received.at(-1)?.text ?? '').toContain('je voudrais un devis')
  expect(smtp.received.at(-1)?.to).toContain('proprio@test.fr')
})

test('traduire une page et passer d’une langue à l’autre', async ({ page }) => {
  await login(page)
  await page.goto('/manage/site')
  const section = page.locator('section', { has: page.getByRole('heading', { name: 'Langues' }) })
  await section.getByLabel('English').check()
  await section.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(section.getByText('Enregistré, déjà visible')).toBeVisible()
  await page.goto('/manage/content/pages')
  await page.locator('.list a', { hasText: 'Accueil' }).click()
  await page.waitForURL('**/manage/edit/**')
  const french = page.url()
  await page.getByRole('button', { name: 'Créer la version English' }).click()
  await page.waitForURL((url) => url.href !== french && url.pathname.includes('/edit/'))
  await expect(page.locator('.canvas h1')).toBeVisible()
  await page.locator('[data-block=hero]').click()
  await page.getByLabel('Titre', { exact: true }).fill('Build, extend, renovate')
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page.getByText('C’est en ligne.')).toBeVisible()
  await page.goto('/')
  await page.locator('.nav-wide').getByRole('link', { name: 'EN' }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build, extend, renovate')
})

test('un rédacteur n’accède pas aux réglages', async ({ page }) => {
  await login(page, 'redac@test.fr')
  await expect(page.getByRole('link', { name: 'Réglages du site' })).toHaveCount(0)
  await page.goto('/manage/site')
  await expect(page).toHaveURL(/\/manage$/)
  await page.goto('/manage/users')
  await expect(page).toHaveURL(/\/manage$/)
})

test('une démonstration reste invisible pour Google et tient sur mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of [
    '/',
    '/contact',
    '/nos-travaux',
    '/nos-realisations',
    '/a-propos',
    '/mentions-legales',
  ]) {
    await page.goto(path)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0)
  }
  await page.getByText('Menu', { exact: true }).click()
  // Style Artisan : le lien vers le contact porte l'action du métier.
  await page.locator('.nav-small').getByRole('link', { name: 'Demander un devis' }).click()
  await expect(page).toHaveURL(/\/contact$/)
})

test('la double authentification demande un code, et un code ne sert qu’une fois', async ({
  page,
}) => {
  await login(page, 'redac@test.fr')
  await page.goto('/manage/account')
  await page.getByRole('button', { name: 'Activer' }).click()
  await expect(page.getByAltText('Code à scanner')).toBeVisible()
  const secret = (await page.locator('code').textContent()) ?? ''
  const step = Math.floor(Date.now() / 30_000)
  await page.getByLabel('Code à 6 chiffres').fill(totpCode(secret, step))
  await page.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText('Double authentification active.')).toBeVisible()
  await expect(page.locator('.recovery-codes li')).toHaveCount(8)
  const recovery = (await page.locator('.recovery-codes li').first().textContent()) ?? ''

  await page.context().clearCookies()
  await page.goto('/manage/login')
  const submit = async (code?: string) => {
    await page.getByLabel('E-mail').fill('redac@test.fr')
    await page.getByLabel('Mot de passe', { exact: true }).fill(process.env.USER_PASSWORD ?? '')
    if (code) await page.getByLabel('Code de ton application').fill(code)
    await page.getByRole('button', { name: 'Se connecter' }).click()
  }
  await submit()
  await expect(page.getByLabel('Code de ton application')).toBeVisible()
  await submit(totpCode(secret, step))
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible()
  await expect(page).toHaveURL(/login/)
  await submit(totpCode(secret, step + 1))
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible()

  // Téléphone perdu : un code de secours ouvre la session.
  await page.context().clearCookies()
  await page.goto('/manage/login')
  await submit()
  await expect(page.getByLabel('Code de ton application')).toBeVisible()
  await submit(recovery)
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible()
  await page.goto('/manage/account')
  await expect(page.getByText('Codes de secours restants : 7')).toBeVisible()
})

test('mot de passe oublié : un code par e-mail, sans révéler les comptes', async ({ page }) => {
  const ask = async (email: string) => {
    await page.goto('/manage/login')
    await page.getByRole('link', { name: 'Mot de passe oublié ?' }).click()
    await page.waitForURL('**/manage/forgot')
    await page.getByLabel('E-mail').fill(email)
    await page.getByRole('button', { name: 'Recevoir un code' }).click()
    await expect(page.getByText(`Si un compte existe pour ${email}`)).toBeVisible()
  }
  const before = smtp.received.length
  await ask('inconnu@test.fr')
  await ask('proprio@test.fr')
  await expect.poll(() => smtp.received.length).toBe(before + 1)
  const mail = smtp.received.at(-1)
  expect(mail?.to).toEqual(['proprio@test.fr'])
  expect(mail?.text).not.toContain('http')
  const code = /Ton code : (\d{5} \d{5})/.exec(mail?.text ?? '')?.[1] ?? ''
  const next = 'un-nouveau-motdepasse'
  await page.getByLabel('Nouveau mot de passe').fill(next)
  await page.getByLabel('Code reçu par e-mail').fill('00000 00000')
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
  await expect(page.getByText('Code incorrect ou expiré.')).toBeVisible()
  await page.getByLabel('Code reçu par e-mail').fill(code)
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
  await expect(page.getByText('Ton mot de passe est changé.')).toBeVisible()
  process.env.USER_PASSWORD = next
  await page.getByRole('link', { name: 'Se connecter' }).click()
  await login(page)
})

test('remplacer la démonstration par un autre métier', async ({ page }) => {
  await login(page)
  const old = '/realisations/extension-a-chartres'
  expect((await page.request.get(old)).status()).toBe(200)
  await page.goto('/manage/starter')
  await page.getByLabel('Boulangerie').check()
  await page.getByLabel('Nom du site').fill('Le Fournil')
  await page.getByRole('button', { name: 'Remplacer la démonstration' }).click()
  await page.waitForURL(/\/manage$/)
  await page.goto('/')
  await expect(page.getByRole('banner').getByText('Le Fournil')).toBeVisible()
  expect((await page.request.get(old)).status()).toBe(404)
})
