import { request as httpRequest } from 'node:http'
import { expect, type Page, test } from '@playwright/test'

// Ce qu'un visiteur pressé, une connexion coupée ou un robot malveillant provoquent.

// Son propre compte, au mot de passe fixe : `journey.spec.ts` change celui de l'autre.
async function login(page: Page) {
  await page.goto('/manage/login')
  await page.getByLabel('E-mail').fill('shop@test.fr')
  await page.getByLabel('Mot de passe').fill('motdepasse-de-test')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible()
}

async function openNewPost(page: Page, title: string) {
  await login(page)
  await page.goto('/manage/content/actualites')
  await page.getByRole('button', { name: 'Nouvelle actualité' }).click()
  await page.getByLabel('Titre').fill(title)
  await page.getByRole('button', { name: 'Créer' }).click()
  await page.waitForURL('**/manage/edit/**')
}

const title = (page: Page) => page.getByLabel('Titre de la page')
const saved = (page: Page) => expect(page.getByText('Enregistré', { exact: true })).toBeVisible()

test('quitter l’éditeur juste après une frappe ne perd rien', async ({ page }) => {
  await openNewPost(page, 'Avant')
  const url = page.url()
  await title(page).fill('Tapé au dernier moment')
  await page.getByRole('link', { name: 'Retour à la liste' }).click()
  await page.waitForURL('**/manage/content/actualites')
  await expect(async () => {
    await page.goto(url)
    await expect(title(page)).toHaveValue('Tapé au dernier moment', { timeout: 1000 })
  }).toPass({ timeout: 10_000 })
})

test('revenir dans l’éditeur avec « Précédent » montre le dernier texte', async ({ page }) => {
  await openNewPost(page, 'Ancien titre')
  await title(page).fill('Nouveau titre')
  await page.waitForTimeout(1200)
  await saved(page)
  await page.getByRole('link', { name: 'Retour à la liste' }).click()
  await page.waitForURL('**/manage/content/actualites')
  await page.goBack()
  await expect(title(page)).toHaveValue('Nouveau titre')
  await title(page).fill('Encore modifié')
  await page.waitForTimeout(1200)
  await saved(page)
})

test('une connexion coupée s’affiche, et l’enregistrement reprend ensuite', async ({
  page,
  context,
}) => {
  await login(page)
  await page.goto('/manage/activity')
  const hours = page.locator('section', { has: page.getByRole('heading', { name: 'Horaires' }) })
  await hours.getByLabel('Précision').fill('Sur rendez-vous le samedi')
  await context.setOffline(true)
  await hours.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(hours.getByRole('alert')).toContainText('Connexion perdue')
  await context.setOffline(false)
  await hours.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(hours.getByText('Enregistré, déjà visible')).toBeVisible()
  // Ajouter un créneau après coup : ce n'est plus enregistré, et l'écran le dit.
  await hours.getByRole('button', { name: 'Ajouter un créneau le Dimanche' }).click()
  await expect(hours.getByText('Enregistré, déjà visible')).toHaveCount(0)
})

test('une saisie trop longue est expliquée en français', async ({ page }) => {
  await login(page)
  await page.goto('/manage/activity')
  const hours = page.locator('section', { has: page.getByRole('heading', { name: 'Horaires' }) })
  await hours.getByLabel('Précision').fill('a'.repeat(301))
  await hours.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(hours.getByRole('alert')).toHaveText('Texte trop long : 300 caractères maximum.')
})

test('une adresse malformée répond « introuvable », pas « erreur »', async ({ baseURL }) => {
  // Le client de Playwright corrigerait ces adresses : requête brute.
  const status = (path: string) =>
    new Promise<number | undefined>((resolve, reject) =>
      httpRequest(`${baseURL}/`, { path }, (response) => {
        response.resume()
        resolve(response.statusCode)
      })
        .on('error', reject)
        .end(),
    )
  for (const path of ['/a%00b', '/%25E0%25A4', '/boutique/%00', '/media/%00/640.webp'])
    expect(await status(path), path).toBe(404)
  // Refusée par Next.js avant notre code.
  expect(await status('/%E0%A4%A')).toBeGreaterThanOrEqual(400)
})

test('un envoi géant sans taille annoncée est coupé', async ({ baseURL }) => {
  const send = (path: string) =>
    new Promise<{ status: number | undefined; sent: number }>((resolve, reject) => {
      let sent = 0
      const chunk = Buffer.alloc(64 * 1024, 97)
      const request = httpRequest(`${baseURL}${path}`, {
        method: 'POST',
        headers: { origin: baseURL, 'transfer-encoding': 'chunked' },
      })
      request.on('response', (response) => {
        response.resume()
        resolve({ status: response.statusCode, sent })
        request.destroy()
      })
      request.on('error', reject)
      const write = () => {
        if (request.destroyed) return
        sent += chunk.length
        if (sent > 100 * 1024 * 1024) return request.end()
        request.write(chunk, () => setImmediate(write))
      }
      write()
    })
  for (const path of ['/api/contact', '/api/stripe']) {
    const { status, sent } = await send(path)
    expect(status, path).toBe(413)
    expect(sent, path).toBeLessThan(20 * 1024 * 1024)
  }
})
