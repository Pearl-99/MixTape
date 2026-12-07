const { test, expect } = require('@playwright/test')
const id = '3AJwUDP919kvQ9QcozQPxg',
  second = '0ofHAoxe9vBkTCp2UQIavz'
const track = {
  spotifyTrackId: id,
  spotifyUrl: 'https://open.spotify.com/track/' + id,
  title: 'Yellow',
  artist: 'Coldplay',
  album: 'Parachutes',
  albumArt: '',
}
async function studio(page, catalog = true) {
  await page.route(
    '**/api/spotify/capabilities',
    (r) => r.fulfill({ json: { data: { catalog } } }),
    { times: 1 },
  )
  await page.goto('/create')
  await page.getByLabel('Mixtape title').fill('Sunday drive')
  await page.getByLabel('Recipient’s name').fill('Jamie')
  await page.getByLabel('Sender’s name').fill('Alex')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
}
test('debounced catalog, added indicator, repeats, notes and credential-free track entry', async ({
  page,
}) => {
  const queries = []
  await page.route('**/api/spotify/search?*', async (route) => {
    queries.push(new URL(route.request().url()).searchParams.get('q'))
    await route.fulfill({ json: { data: [track] } })
  })
  await page.route('**/api/tracks/*', (route) => route.abort())
  await studio(page)
  const search = page.getByPlaceholder('Search songs or artists...')
  await search.pressSequentially('Yellow Coldplay', { delay: 15 })
  await page.getByRole('button', { name: 'Add Song', exact: true }).click()
  expect(queries).toEqual(['Yellow Coldplay'])
  await expect(
    page.getByRole('button', { name: 'Added', exact: true }),
  ).toBeDisabled()
  await page.getByLabel('Personal note').fill('Sunday mornings.')
  await page
    .getByRole('button', { name: 'Add another copy of this track' })
    .click()
  await page
    .getByPlaceholder('https://open.spotify.com/track/…')
    .fill('https://open.spotify.com/track/' + second)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.locator('.song-edit')).toHaveCount(3)
  await expect(page.getByLabel('Song title', { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Artist', { exact: true })).toHaveValue('')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.listen-track')).toHaveCount(3)
  await expect(page.locator('.first-listen a')).toHaveAttribute(
    'href',
    track.spotifyUrl,
  )
  await expect(page.getByText('“Sunday mornings.”')).toBeVisible()
  await expect(page.locator('audio,video,iframe')).toHaveCount(0)
})
test('studio and final preview switch between a single track and the full cassette', async ({
  page,
}) => {
  await mockPlayer(page)
  await studio(page, false)
  const search = page.getByPlaceholder('Search songs or artists...')
  for (const query of ['yellow', 'dreams']) {
    await search.fill(query)
    await page.getByRole('button', { name: 'Add Song', exact: true }).click()
  }
  const frame = () =>
    page.frames().find((f) => f.url().endsWith('/api/spotify/player'))
  async function playing(trackID) {
    await expect
      .poll(async () => {
        try {
          return await frame()?.evaluate(() => window.plays?.at(-1))
        } catch {
          return null
        }
      })
      .toBe('spotify:track:' + trackID)
    await expect(page.locator('.player-host iframe')).toHaveCount(1)
  }
  for (const step of ['Songs', 'Preview']) {
    if (step === 'Preview')
      await page.getByRole('button', { name: '5 Preview' }).click()
    await page
      .getByRole('button', { name: 'Play only Dreams - 2004 Remaster' })
      .click()
    await playing(second)
    await finishTrack(page)
    await expect(page.getByText('End of the song.')).toBeVisible()
    await page
      .getByRole('button', { name: 'Play cassette', exact: true })
      .click()
    await playing(id)
    if (step === 'Songs') {
      await page.getByLabel('Personal note').fill('A note while listening')
      await expect
        .poll(() => frame().evaluate(() => window.plays.length))
        .toBe(1)
    }
    await page
      .getByRole('button', { name: 'Play only Dreams - 2004 Remaster' })
      .click()
    await playing(second)
    await expect(
      page.getByRole('link', { name: 'Open in Spotify', exact: true }),
    ).toHaveCount(0)
  }
})
test('empty results and quota errors keep direct entry available', async ({
  page,
}) => {
  await page.route('**/api/spotify/search?*', (route) =>
    route.request().url().includes('nomatch')
      ? route.fulfill({ json: { data: [] } })
      : route.fulfill({
          status: 429,
          json: { message: 'Spotify is busy. Try again later.' },
        }),
  )
  await studio(page)
  const search = page.getByPlaceholder('Search songs or artists...')
  await search.fill('nomatch')
  await expect(page.getByRole('status')).toContainText('No tracks found')
  await search.fill('busy')
  await expect(
    page.getByText('Spotify is busy. Try again later.'),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Search on Spotify/ }),
  ).toHaveAttribute('href', 'https://open.spotify.com/search/busy')
  await expect(
    page.getByPlaceholder('https://open.spotify.com/track/…'),
  ).toBeEnabled()
})
test('without credentials, sample search and link entry both add real tracks', async ({
  page,
}) => {
  let searches = 0
  page.on('request', (req) => {
    if (req.url().includes('/spotify/search?')) searches++
  })
  await page.route('**/api/tracks/*', (r) => r.fulfill({ json: { data: {} } }))
  await studio(page, false)
  const search = page.getByPlaceholder('Search songs or artists...')
  await search.fill('coldplay yellow')
  await page.getByRole('button', { name: 'Add Song', exact: true }).click()
  await expect(page.locator('.song-edit')).toHaveCount(1)
  await search.fill('Unlisted title')
  await expect(page.getByText(/No matching sample songs/)).toBeVisible()
  await search.fill('https://open.spotify.com/track/' + second)
  await page.getByRole('button', { name: 'Add linked song' }).click()
  await expect(page.locator('.song-edit')).toHaveCount(2)
  expect(searches).toBe(0)
})
async function mockPlayer(page) {
  await page.route('https://open.spotify.com/embed/iframe-api/v1', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: `window.onSpotifyIframeApiReady({createController(node, options, done) {
      const events = {}; let uri = options.uri;
      window.plays = []; window.tick = (position, isPaused) => events.playback_update({data:{
        playingURI:uri, duration:30000, position, isPaused, isBuffering:false}});
      done({addListener(name, fn){events[name]=fn}, loadEntity(next){uri=next},
        play(){window.plays.push(uri)}, pause(){}, destroy(){window.destroyed=true}});
      events.ready();
    }})`,
    }),
  )
}
async function finishTrack(page) {
  // Finishing the last song synchronously removes the widget frame.
  await page.evaluate(() => {
    const player = document.querySelector('.player-host iframe').contentWindow
    player.tick(1000, false)
    player.tick(30000, true)
  })
}
test('one Spotify controller plays in order, respects pauses and ends the queue (mock provider)', async ({
  page,
}) => {
  await mockPlayer(page)
  await page.goto('/sample')
  await page
    .getByRole('button', { name: 'Turn the tape', exact: true })
    .last()
    .click()
  await expect(
    page.getByRole('button', { name: 'Play cassette', exact: true }),
  ).toHaveCount(0)
  const widget = () =>
    page.frames().find((f) => f.url().endsWith('/api/spotify/player'))
  await expect
    .poll(() => widget()?.evaluate(() => window.plays?.length))
    .toBe(1)
  const status = page.locator('.mixtape-player [role=status]')
  await widget().evaluate(() => {
    window.tick(11000, false)
    window.tick(11000, true)
  })
  await expect(status).toContainText('1 of 3')
  await widget().evaluate(() => window.tick(30000, true))
  await expect(status).toContainText('2 of 3')
  await widget().evaluate(() => {
    window.tick(29600, false)
    window.tick(0, true)
  })
  await expect(status).toContainText('3 of 3')
  expect(await widget().evaluate(() => window.plays)).toEqual(
    [id, second, '6habFhsOp2NvshLv26DqMb'].map((s) => 'spotify:track:' + s),
  )
  await finishTrack(page)
  await expect(status).toContainText('End of the cassette')
  await expect(page.locator('.player-host iframe')).toHaveCount(0)
  await page.getByRole('button', { name: 'Wrap it again' }).click()
  await expect(page.locator('.player-host iframe')).toHaveCount(0)
})
test('blocked player can be retried while the gift and tracks remain accessible', async ({
  page,
}) => {
  await page.route('https://open.spotify.com/embed/iframe-api/v1', (route) =>
    route.abort(),
  )
  await page.goto('/sample')
  await page.getByRole('button', { name: 'Skip opening' }).click()
  await page.getByRole('button', { name: 'Play cassette', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Retry player' })).toBeVisible()
  await expect(page.locator('.listen-track .single-play')).toHaveCount(3)
})
test('a sample opens with its first listening action in the mobile viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/sample')
  await page.getByRole('button', { name: 'Skip opening' }).click()
  await expect(
    page.getByRole('button', { name: 'Play cassette', exact: true }),
  ).toBeInViewport()
  await expect(page.locator('.listen-track .single-play')).toHaveCount(3)
})
test('legacy gifts without usable tracks keep the letter', async ({ page }) => {
  const slug = 'z'.repeat(22)
  for (const songs of [
    [],
    [{ spotifyTrackId: 'bad', title: 'Unavailable song' }],
  ]) {
    await page.route(
      '**/api/mixtapes/' + slug,
      (r) =>
        r.fulfill({
          json: {
            data: {
              title: 'A letter',
              senderName: 'Alex',
              recipientName: 'Jamie',
              designType: 'cd',
              theme: 'Soft Pink',
              introMessage: 'Thinking of you.',
              songs,
            },
          },
        }),
      { times: 1 },
    )
    await page.goto('/m/' + slug)
    await page.getByRole('button', { name: 'Skip opening' }).click()
    await expect(page.getByText('Thinking of you.')).toBeVisible()
    await expect(page.locator('.single-play,iframe,audio')).toHaveCount(0)
  }
})
