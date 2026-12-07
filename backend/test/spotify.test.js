import { test } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()
const first = 'A'.repeat(22)
process.env.SPOTIFY_CLIENT_ID = 'fixture'
process.env.SPOTIFY_CLIENT_SECRET = 'fixture'

function platform(t) {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    const url = new URL(path)
    calls.push({ url })
    if (url.hostname === 'accounts.spotify.com') {
      assert.equal(options.body.toString(), 'grant_type=client_credentials')
      return Response.json({ access_token: 'test-token', expires_in: 3600 })
    }
    assert.equal(url.pathname, '/v1/search')
    return Response.json({
      tracks: {
        items: [
          {
            id: first,
            type: 'track',
            name: 'Yellow',
            artists: [{ name: 'Coldplay' }],
            album: { name: 'Parachutes' },
          },
        ],
      },
    })
  })
  return calls
}

test('search forwards title, artist and combined queries and projects only supported metadata', async (t) => {
  const calls = platform(t)
  for (const q of ['Yellow', 'Coldplay', 'Yellow Coldplay']) {
    const r = await request(app)
      .get('/api/spotify/search')
      .query({ q })
      .expect(200)
    assert.equal(r.body.data[0].album, 'Parachutes')
    assert.equal(r.body.data[0].spotifyTrackId, first)
    const last = calls.at(-1)
    assert.equal(last.url.searchParams.get('q'), q)
    assert.equal(last.url.searchParams.get('type'), 'track')
    assert.ok(Number(last.url.searchParams.get('limit')) <= 10)
  }
  await request(app).get('/api/spotify/search?q=x').expect(400)
})

test('playlist authorization and export endpoints are absent', async () => {
  await request(app).get('/api/spotify/gifts/sample').expect(404)
  await request(app).post('/api/spotify/gifts/sample').send({}).expect(404)
  await request(app).get('/api/spotify/callback').expect(404)
  await request(app).get('/api/spotify/player').expect(200)
})

test('catalog handles an expired app token and respects provider backoff', async (t) => {
  let attempts = 0
  t.mock.method(globalThis, 'fetch', async (path) => {
    if (new URL(path).hostname === 'accounts.spotify.com')
      return Response.json({ access_token: 'renewed', expires_in: 3600 })
    attempts++
    return Response.json(
      {},
      { status: attempts === 1 ? 401 : 429, headers: { 'Retry-After': '3' } },
    )
  })
  await request(app)
    .get('/api/spotify/search?q=Yellow')
    .expect(429)
    .expect('Retry-After', '3')
  await request(app).get('/api/spotify/search?q=Yellow').expect(429)
  assert.equal(attempts, 2)
})
