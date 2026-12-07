const { test, expect } = require('@playwright/test')
const template = {
  title: 'For the evening drive',
  recipientName: 'Jamie',
  senderName: 'Alex',
  introMessage: 'A little memory in every track.',
  designType: 'cassette',
  theme: 'Vintage Romance',
  songs: [
    {
      spotifyTrackId: '3AJwUDP919kvQ9QcozQPxg',
      spotifyUrl: 'https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg',
      title: 'Yellow',
      artist: 'Coldplay',
      personalNote: 'For the long way home.',
    },
  ],
}
async function cleanup(request, editPath) {
  if (!editPath) return
  const res = await request.get('/api/mixtapes' + editPath)
  if (res.ok()) {
    const { data } = await res.json()
    await request.delete('/api/mixtapes' + editPath, {
      data: { revision: data.revision },
    })
  }
}
test('a guest builds, protects, downloads, opens, edits and deletes a gift', async ({
  page,
  browser,
  request,
  baseURL,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let editPath, other
  try {
    await page.goto('/')
    await page
      .getByRole('link', { name: 'Create Your Mixtape', exact: true })
      .first()
      .click()
    await page.getByLabel('Mixtape title').fill(template.title)
    await page.getByLabel('Recipient’s name').fill('Jamie')
    await page.getByLabel('Sender’s name').fill('Alex')
    await page.getByLabel('Personal message').fill(template.introMessage)
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.getByRole('button', { name: /Vinyl Record/ }).click()
    await page.getByRole('button', { name: 'Continue' }).click()
    await page
      .getByPlaceholder('https://open.spotify.com/track/…')
      .fill('wrong')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByRole('status')).toContainText('Paste a Spotify')
    await page
      .getByPlaceholder('https://open.spotify.com/track/…')
      .fill(template.songs[0].spotifyUrl)
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await page
      .getByLabel('Song title', { exact: true })
      .fill('Yellow', { timeout: 15000 })
    await page.getByLabel('Artist', { exact: true }).fill('Coldplay')
    await page.getByLabel('Personal note').fill('For the long way home.')
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.getByRole('button', { name: 'Lavender Dreams' }).click()
    await page.getByLabel('Password-protect this gift').check()
    await page.getByLabel('Gift password').fill('evening-drive')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(
      page.getByRole('heading', { name: template.title }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Create My Mixtape' }).click()
    await expect(
      page.getByRole('heading', { name: 'Your little gift is ready!' }),
    ).toBeVisible()
    const publicUrl = await page.getByLabel('Public sharing link').inputValue()
    editPath = new URL(
      await page.getByLabel('Private editing link').inputValue(),
    ).pathname
    for (const [name, file] of [
      ['Download QR code', 'mixtape-qr.png'],
      ['Save editing link', 'mixtape-private-editing-link.txt'],
    ]) {
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name }).click()
      expect((await download).suggestedFilename()).toBe(file)
    }
    other = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
    })
    const mobile = await other.newPage()
    await mobile.goto(publicUrl)
    await expect(mobile.getByText(template.title)).toHaveCount(0)
    await mobile.getByLabel('Gift password').fill('nope')
    await mobile.getByRole('button', { name: 'Unlock gift' }).click()
    await expect(mobile.getByRole('alert')).toContainText('didn’t match')
    await mobile.getByLabel('Gift password').fill('evening-drive')
    await mobile.getByRole('button', { name: 'Unlock gift' }).click()
    await mobile
      .getByRole('button', { name: 'Slide out the record', exact: true })
      .last()
      .click()
    await expect(
      mobile.getByRole('heading', { name: template.title }),
    ).toBeVisible()
    await expect(
      mobile.getByRole('button', { name: 'Play only Yellow' }),
    ).toBeVisible()
    await expect(
      mobile.getByRole('button', { name: 'Play record', exact: true }),
    ).toHaveCount(0)
    await expect(mobile.getByText('“For the long way home.”')).toBeVisible()
    await mobile.goto(editPath)
    await mobile.getByLabel('Mixtape title').fill('Our updated gift')
    await mobile.getByRole('button', { name: '5 Preview' }).click()
    await mobile.getByRole('button', { name: 'Save changes' }).click()
    await expect(
      mobile.getByRole('heading', { name: 'Your mixtape is updated!' }),
    ).toBeVisible()
    await mobile.goto(editPath)
    await mobile
      .getByRole('button', { name: 'Delete mixtape', exact: true })
      .click()
    await mobile.getByRole('button', { name: 'Keep mixtape' }).click()
    await mobile
      .getByRole('button', { name: 'Delete mixtape', exact: true })
      .click()
    await mobile.getByRole('button', { name: 'Yes, delete mixtape' }).click()
    await expect(
      mobile.getByRole('heading', { name: 'Your mixtape has been deleted.' }),
    ).toBeVisible()
    await mobile.goto(publicUrl)
    await expect(
      mobile.getByRole('heading', {
        name: /invalid or the mixtape was deleted/,
      }),
    ).toBeVisible()
    expect(errors).toEqual([])
  } finally {
    await other?.close()
    await cleanup(request, editPath)
  }
})
for (const [designType, prompt] of [
  ['cd', 'Open the jewel case'],
  ['cassette', 'Turn the tape'],
  ['vinyl', 'Slide out the record'],
  ['gift', 'Open your gift'],
]) {
  test(
    designType + ' opens a personalized gift on a small screen',
    async ({ page, request }) => {
      const response = await request.post('/api/mixtapes', {
        data: { ...template, designType },
      })
      expect(response.status()).toBe(201)
      const { data } = await response.json()
      try {
        await page.setViewportSize({ width: 320, height: 720 })
        await page.goto(data.publicPath)
        await expect(
          page.getByRole('heading', { name: 'The song collection' }),
        ).toHaveCount(0)
        await page
          .getByRole('button', { name: prompt, exact: true })
          .last()
          .click()
        await expect(
          page.getByRole('heading', { name: 'The song collection' }),
        ).toBeVisible()
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true)
        await page.getByRole('button', { name: 'Wrap it again' }).click()
        await page.getByRole('button', { name: 'Skip opening' }).click()
        await expect(page.getByText('“For the long way home.”')).toBeVisible()
      } finally {
        await cleanup(request, data.editPath)
      }
    },
  )
}
test('landing, studio and sample adapt to small and large screens', async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['/', '/create', '/sample']) {
      await page.goto(route)
      await expect(page.locator('h1')).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('link', { name: 'Mixtape styles', exact: true }).click()
  await expect(page).toHaveURL(/#styles$/)
})
