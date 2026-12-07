import { test } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

const origin = 'https://mixtape-6otb.onrender.com'
Object.assign(process.env, {
  NODE_ENV: 'production',
  PUBLIC_ORIGIN: origin,
  TRUST_PROXY_HOPS: '1',
})
const site = request.agent(createApp()).set('X-Forwarded-Proto', 'https')
const publicPaths = ['/', '/create', '/sample']

test('public responses contain distinct metadata and crawlable page content before JavaScript', async () => {
  const titles = new Set()
  const descriptions = new Set()
  for (const path of publicPaths) {
    const { text, headers } = await site
      .get(path + '?utm_source=test')
      .set('Host', 'untrusted.example')
      .expect(200)
    const head = text.split('</head>')[0]
    assert.equal(headers['x-robots-tag'], undefined)
    titles.add(head.match(/<title[^>]*>([^<]+)<\/title>/)[1])
    descriptions.add(head.match(/name="description" content="([^"]+)"/)[1])
    assert.ok(head.includes('rel="canonical" href="' + origin + path + '"'))
    assert.ok(
      head.includes('property="og:url" content="' + origin + path + '"'),
    )
    assert.match(head, /name="robots" content="index, follow"/)
    assert.match(head, /name="twitter:card" content="summary_large_image"/)
    assert.match(
      head,
      /property="og:image" content="https:\/\/mixtape-6otb.onrender.com\/art\/mixtape-social.jpg"/,
    )
    assert.match(
      head,
      /name="google-site-verification" content="6j7VMlH-OazwMpSWCGj45YElrQRt3S0J5PuH8UdDJ7M"/,
    )
    assert.doesNotMatch(head, /untrusted\.example|utm_source/)
    assert.match(text, /<main[^>]*id="main"/)
    assert.match(text, /<h1[ >]/)
  }
  assert.equal(titles.size, 3)
  assert.equal(descriptions.size, 3)
})

test('private HTML has generic previews and robots headers on GET and HEAD', async () => {
  for (const path of [
    '/m/private-marker',
    '/edit/private-marker',
    '/success',
    '/deleted',
    '/EDIT/private-marker/',
  ]) {
    const { text, headers } = await site
      .get(path + '?note=personal-marker')
      .expect(200)
    assert.equal(headers['x-robots-tag'], 'noindex, nofollow')
    assert.equal(headers['cache-control'], 'no-store')
    assert.match(text, /name="robots" content="noindex, nofollow"/)
    assert.match(text, /property="og:title" content="A Personal Music Gift/)
    assert.doesNotMatch(
      text,
      /private-marker|personal-marker|rel="canonical"|property="og:url"/,
    )
    await site.head(path).expect('X-Robots-Tag', 'noindex, nofollow')
  }
  await site
    .get('/unknown-page')
    .expect(404)
    .expect('X-Robots-Tag', 'noindex, nofollow')
  await site.get('/index.html').expect(301).expect('Location', '/')
})

test('API responses, errors and player document carry robots and existing privacy headers', async () => {
  for (const path of [
    '/api/spotify/capabilities',
    '/api/spotify/player',
    '/api/nonexistent',
  ]) {
    await site
      .get(path)
      .expect('X-Robots-Tag', 'noindex, nofollow')
      .expect('Referrer-Policy', 'no-referrer')
      .expect('Cache-Control', 'no-store')
  }
  await site
    .post('/api/mixtapes')
    .send({})
    .expect(400)
    .expect('X-Robots-Tag', 'noindex, nofollow')
})

test('crawler resources list just the public pages and serve the social image and favicon', async () => {
  const sitemap = await site
    .get('/sitemap.xml')
    .expect(200)
    .expect('Content-Type', /xml/)
  assert.deepEqual(
    [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
    publicPaths.map((p) => origin + p),
  )
  const robots = await site
    .get('/robots.txt')
    .expect(200)
    .expect('Content-Type', /text\/plain/)
  assert.match(robots.text, /^Allow: \/\s*$/m)
  assert.deepEqual(robots.text.match(/^Disallow: .*$/gm), ['Disallow: /api/'])
  assert.ok(robots.text.includes('Sitemap: ' + origin + '/sitemap.xml'))
  await site
    .get('/art/mixtape-social.jpg')
    .expect(200)
    .expect('Content-Type', 'image/jpeg')
  await site.get('/tape.svg').expect(200).expect('Content-Type', /svg/)
})
