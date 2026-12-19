import { expect, type Page, test } from '@playwright/test'

async function login(page: Page) {
  await page.goto('/manage/login')
  await page.getByLabel('E-mail').fill('proprio@test.fr')
  await page.getByLabel('Mot de passe').fill(process.env.USER_PASSWORD ?? '')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible()
}

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor)

test('une fenêtre se ferme avec la croix, Échap ou un clic en dehors', async ({ page }) => {
  await login(page)
  await page.goto('/manage/content/pages')
  const dialog = page.getByRole('dialog')
  const open = async () => {
    await page.getByRole('button', { name: 'Nouvelle page' }).click()
    await expect(dialog).toBeVisible()
  }

  await open()
  await dialog.getByRole('button', { name: 'Fermer' }).click()
  await expect(dialog).toHaveCount(0)

  await open()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)

  await open()
  await page.mouse.click(5, 5)
  await expect(dialog).toHaveCount(0)

  // Ni un clic dans la fenêtre, ni une sélection qui déborde ne la ferment.
  await open()
  const box = await dialog.boundingBox()
  if (!box) throw new Error('fenêtre attendue')
  await page.mouse.click(box.x + 4, box.y + box.height - 4)
  await page.mouse.move(box.x + 60, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(5, 5)
  await page.mouse.up()
  await expect(dialog).toBeVisible()
})

test('le thème suit l’appareil, puis le choix fait dans le menu', async ({ page }) => {
  const [light, dark] = ['rgb(246, 245, 240)', 'rgb(24, 24, 21)']
  await page.emulateMedia({ colorScheme: 'dark' })
  await login(page)
  expect(await background(page)).toBe(dark)

  await page.getByRole('button', { name: 'Thème clair' }).click()
  expect(await background(page)).toBe(light)
  await page.reload()
  expect(await background(page)).toBe(light)

  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('button', { name: 'Thème sombre' }).click()
  await page.reload()
  expect(await background(page)).toBe(dark)
  await page.getByRole('button', { name: 'Comme l’appareil' }).click()
  expect(await background(page)).toBe(light)
})
