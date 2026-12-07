const { test, expect } = require('@playwright/test')
const path = require('node:path')
test('photos, personal notes, song ordering and drafts survive wizard navigation', async ({
  page,
}) => {
  await page.goto('/create')
  await page.getByLabel('Mixtape title').fill('A two-song letter')
  await page.getByLabel('Recipient’s name').fill('Jamie')
  await page.getByLabel('Sender’s name').fill('Alex')
  const photo = page.getByLabel('Cover photograph', { exact: true })
  await photo.setInputFiles({
    name: 'bad.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('test'),
  })
  await expect(page.getByRole('alert')).toContainText('Choose a JPG')
  await photo.setInputFiles(
    path.join(__dirname, '../frontend/public/art/mixtape-hero.webp'),
  )
  await expect(page.getByAltText('Selected cover')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  const input = page.getByPlaceholder('https://open.spotify.com/track/…')
  const first = 'https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg'
  for (const [url, title, artist] of [
    [first, 'Yellow', 'Coldplay'],
    [
      'https://open.spotify.com/track/0ofHAoxe9vBkTCp2UQIavz',
      'Dreams',
      'Fleetwood Mac',
    ],
  ]) {
    await input.fill(url)
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByLabel('Song title', { exact: true }).fill(title)
    await page.getByLabel('Artist', { exact: true }).fill(artist)
    await page.getByLabel('Personal note').fill('A note for ' + title)
  }
  await input.fill(first)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText(
    'This song is already on your mixtape.',
  )
  await page.getByRole('button', { name: 'Move up Dreams' }).click()
  await expect(page.locator('.song-edit').first()).toContainText('Dreams')
  await page
    .locator('.song-edit')
    .first()
    .locator('.drag-handle')
    .dragTo(page.locator('.song-edit').last())
  await expect(page.locator('.song-edit').first()).toContainText('Yellow')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByAltText('Selected cover')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('“A note for Dreams”')).toBeVisible()
  await expect(
    page.getByAltText('Cover photograph for A two-song letter'),
  ).toBeVisible()
  await page
    .getByRole('button', { name: 'Songs', exact: false })
    .first()
    .click()
  await page.getByRole('button', { name: 'Remove song Dreams' }).click()
  await expect(page.locator('.song-edit')).toHaveCount(1)
})
