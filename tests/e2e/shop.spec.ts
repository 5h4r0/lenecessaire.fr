import { expect, type Page, test } from '@playwright/test'
import { startFakeStripe } from '../fake-stripe'
import { startSmtp } from '../smtp'

// Utilise son propre compte : `journey.spec.ts` change le mot de passe de l'autre.
test.describe.configure({ mode: 'serial' })

let smtp: Awaited<ReturnType<typeof startSmtp>>
let stripe: Awaited<ReturnType<typeof startFakeStripe>>
test.beforeAll(async () => {
  smtp = await startSmtp(2525)
  stripe = await startFakeStripe({
    port: 3112,
    webhookUrl: 'http://localhost:3101/api/stripe',
    secret: 'whsec_test',
  })
})
test.afterAll(async () => {
  await smtp.close()
  await stripe.close()
})

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('404')) errors.push(message.text())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

async function login(page: Page, email = 'shop@test.fr') {
  await page.goto('/manage/login')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Mot de passe').fill('motdepasse-de-test')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible()
}

async function fillAndPay(page: Page) {
  await page.getByLabel('Nom').fill('Dominique')
  await page.getByLabel('E-mail').fill('dominique@test.fr')
  await page.getByLabel(/J'accepte les/).check()
  await page.getByRole('button', { name: 'Commander et payer' }).click()
  await expect(page.getByRole('heading', { name: 'Faux paiement' })).toBeVisible()
}

test('la boutique est invisible tant qu’elle est fermée', async ({ page }) => {
  await login(page)
  await page.goto('/manage/starter')
  await page.getByLabel('Maçon').check()
  await page.getByRole('button', { name: 'Remplacer la démonstration' }).click()
  await page.waitForURL(/\/manage$/)
  expect((await page.request.get('/boutique')).status()).toBe(404)
  expect((await page.request.get('/panier')).status()).toBe(404)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Boutique' })).toHaveCount(0)
})

test('le vendeur ouvre sa boutique et ajoute un produit', async ({ page }) => {
  await login(page)
  await page.goto('/manage/shop/settings')
  await page.getByLabel('Ouvrir la boutique').check()
  await page.getByLabel('Proposer la livraison').check()
  await page.getByLabel('Prix de la livraison en euros').fill('5,90')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Enregistré, déjà visible')).toBeVisible()
  await page.goto('/manage/shop/products')
  await page.getByRole('link', { name: 'Nouveau produit' }).click()
  await page.getByLabel('Nom').fill('Nichoir en brique')
  await page.getByLabel('Prix TTC en euros').fill('24,90')
  await page.getByLabel('Stock').fill('1')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.locator('.list a', { hasText: 'Nichoir en brique' })).toBeVisible()
  await page.goto('/boutique')
  await expect(page.getByRole('link', { name: 'Nichoir en brique' })).toBeVisible()
  await page.goto('/')
  await page.locator('.nav-wide').getByRole('link', { name: 'Boutique' }).click()
  await expect(page).toHaveURL(/\/boutique$/)
  await page.locator('.nav-wide').getByRole('link', { name: 'Panier' }).click()
  await expect(page.getByText('Votre panier est vide.')).toBeVisible()
})

test('un client abandonne, revient, puis paie le dernier article', async ({ page, request }) => {
  await page.goto('/boutique')
  await page.getByRole('link', { name: 'Nichoir en brique' }).click()
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await expect(page).toHaveURL(/\/panier$/)
  await expect(page.getByText(/Total TTC : 24,90/)).toBeVisible()
  await fillAndPay(page)
  await page.getByRole('button', { name: 'Revenir sans payer' }).click()
  await expect(page).toHaveURL(/\/panier$/)
  // Sa propre réservation ne doit pas lui cacher le dernier article.
  await expect(page.getByText(/Il en reste/)).toHaveCount(0)
  await page.getByLabel(/^Livraison/).check()
  await page.getByLabel('Nom').fill('Camille')
  const updated = page.waitForResponse((response) => response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Mettre à jour' }).click()
  await (await updated).finished()
  await page.waitForTimeout(500)
  // Changer une quantité ne fait pas perdre ce qui est déjà saisi.
  await expect(page.getByLabel('Nom')).toHaveValue('Camille')
  await expect(page.getByText(/Total TTC : 30,80/)).toBeVisible()
  await page.getByLabel('Adresse').fill('1 rue du Four')
  await page.getByLabel('Code postal').fill('28000')
  await page.getByLabel('Ville').fill('Chartres')
  await fillAndPay(page)
  await expect(page.getByText('30,80 €')).toBeVisible()
  const before = smtp.received.length
  // L'onglet se ferme juste après le paiement : seul Stripe prévient la boutique.
  const paid = await request.post(page.url(), { form: { choice: 'pay' }, maxRedirects: 0 })
  expect(paid.status()).toBe(303)
  await expect.poll(() => smtp.received.length).toBe(before + 2)
  // Revenu plus tard à son panier, il voit que sa commande est payée.
  await page.goto('/panier')
  await expect(page.getByRole('heading', { name: /Merci, commande n° \d+/ })).toBeVisible()
  expect(page.url()).toBe('http://localhost:3101/commande')
  expect(smtp.received.length).toBe(before + 2)

  await page.goto('/panier')
  await expect(page.getByText('Votre panier est vide.')).toBeVisible()
  await page.goto('/boutique')
  await expect(page.getByText('Épuisé')).toBeVisible()
})

test('personne d’autre ne voit la commande, et une fausse notification est refusée', async ({
  page,
  request,
}) => {
  await page.goto('/commande')
  await expect(page.getByRole('heading', { name: 'Aucune commande' })).toBeVisible()
  const forged = await request.post('/api/stripe', {
    headers: { 'stripe-signature': 't=1,v1=00' },
    data: { type: 'checkout.session.completed' },
  })
  expect(forged.status()).toBe(400)
})

test('le vendeur traite la commande et le client est prévenu', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: /Commandes/ }).click()
  const order = page.locator('article').first()
  await expect(order).toContainText('1 × Nichoir en brique')
  await expect(order).toContainText('1 rue du Four, 28000 Chartres')
  await order.getByRole('button', { name: 'Marquer comme préparée' }).click()
  await order.getByRole('button', { name: 'Expédiée : prévenir le client' }).click()
  await expect(order.locator('.badge')).toHaveText('Expédiée')
  await expect.poll(() => smtp.received.at(-1)?.text ?? '').toContain('est partie')
  expect(smtp.received.at(-1)?.to).toEqual(['dominique@test.fr'])

  await page.getByRole('link', { name: 'Clients' }).click()
  const customer = page.locator('article').filter({ hasText: 'dominique@test.fr' })
  await expect(customer).toHaveCount(1)
  await customer
    .getByRole('link', { name: /n° \d+/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/orders#commande-\d+$/)
})

test('le métier « Boutique » arrive avec ses produits et tient sur mobile', async ({ page }) => {
  await login(page)
  await page.goto('/manage/starter')
  await page.getByLabel('Boutique', { exact: true }).check()
  await page.getByRole('button', { name: 'Remplacer la démonstration' }).click()
  await page.waitForURL(/\/manage$/)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/boutique/tasse-en-gres')
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await expect(page).toHaveURL(/\/panier$/)
  for (const path of ['/panier', '/boutique', '/boutique/tasse-en-gres']) {
    await page.goto(path)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0)
  }

  // Retour normal : le panier se vide une fois, et le suivant n'y perd rien.
  await page.goto('/panier')
  await fillAndPay(page)
  await page.getByRole('button', { name: 'Simuler un paiement réussi' }).click()
  await expect(page.getByRole('heading', { name: /Merci, commande n° \d+/ })).toBeVisible()
  expect(page.url()).toBe('http://localhost:3101/commande')
  await page.goto('/boutique/tasse-en-gres')
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await expect(page.getByLabel(/^Quantité de/)).toHaveValue('1')
  await page.goto('/commande')
  await expect(page.getByRole('heading', { name: /Merci, commande n° \d+/ })).toBeVisible()
  await page.goto('/panier')
  await expect(page.getByLabel(/^Quantité de/)).toHaveValue('1')
})
