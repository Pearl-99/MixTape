const { test, expect } = require('@playwright/test')

test('metadata follows in-app navigation without exposing private URLs', async ({
  page,
}) => {
  const canonical = page.locator('head link[rel="canonical"]')
  const verification = page.locator(
    'head meta[name="google-site-verification"]',
  )
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Open sample mixtape' }).click()
  await expect(canonical).toHaveAttribute(
    'href',
    'https://mixtape-6otb.onrender.com/sample',
  )
  await expect(page).toHaveTitle(/Sample Cassette/)
  await page
    .getByRole('link', { name: 'Create a mixtape', exact: true })
    .first()
    .click()
  await expect(canonical).toHaveAttribute(
    'href',
    'https://mixtape-6otb.onrender.com/create',
  )
  await expect(page.locator('head meta[property="og:url"]')).toHaveAttribute(
    'content',
    /\/create$/,
  )
  await page.goto('/edit/test-private-marker')
  await expect(canonical).toHaveCount(0)
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex, nofollow',
  )
  await page.getByRole('link', { name: 'Mixtape home' }).first().click()
  await expect(canonical).toHaveAttribute(
    'href',
    'https://mixtape-6otb.onrender.com/',
  )
  await expect(verification).toHaveCount(1)
  expect(errors).toEqual([])
})
