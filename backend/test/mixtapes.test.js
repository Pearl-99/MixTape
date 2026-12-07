import { test as nodeTest, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { atlasConnection } from '../src/atlas.js'
import mongoose from 'mongoose'
import request from 'supertest'
import sharp from 'sharp'
import { createApp } from '../src/app.js'
import { Mixtape } from '../src/model.js'
import { hashToken } from '../src/secrets.js'
const app = createApp(),
  client = request(app),
  createdSlugs = []
const uri = process.env.TEST_MONGODB_URI
const test = uri
  ? nodeTest
  : (name, run) =>
      nodeTest(
        name,
        { skip: 'Set TEST_MONGODB_URI for Atlas integration tests.' },
        run,
      )
const id = '3AJwUDP919kvQ9QcozQPxg'
const input = {
  title: 'Evening drive',
  recipientName: 'Jamie',
  senderName: 'Alex',
  designType: 'cd',
  theme: 'Cherry Red',
  songs: [
    {
      spotifyTrackId: id,
      spotifyUrl: 'https://open.spotify.com/track/' + id,
      title: 'Yellow',
      artist: 'Coldplay',
      personalNote: 'Our summer song.',
    },
  ],
}
before(async () => {
  if (!uri) return
  const { uri: testUri, ...options } = atlasConnection(uri, 'TEST_MONGODB_URI')
  if (options.dbName !== 'mixtape_test')
    throw Error('Use the dedicated mixtape_test database for TEST_MONGODB_URI.')
  await mongoose.connect(testUri, {
    ...options,
    serverSelectionTimeoutMS: 10000,
  })
  await Mixtape.init()
})
after(async () => {
  if (createdSlugs.length && mongoose.connection.name === 'mixtape_test')
    await Mixtape.deleteMany({ shareSlug: { $in: createdSlugs } })
  await mongoose.disconnect()
})
async function create(extra = {}) {
  const res = await client
    .post('/api/mixtapes')
    .send({ ...input, ...extra })
    .expect(201)
  const { publicPath, editPath } = res.body.data
  createdSlugs.push(publicPath.split('/').pop())
  return {
    view: '/api/mixtapes/' + publicPath.split('/').pop(),
    edit: '/api/mixtapes' + editPath,
    token: editPath.split('/').pop(),
    slug: publicPath.split('/').pop(),
  }
}
test('creation stores separate random credentials and exposes only recipient fields', async () => {
  const a = await create(),
    b = await create()
  assert.notEqual(a.slug, b.slug)
  assert.notEqual(a.token, b.token)
  const doc = await Mixtape.findOne({ shareSlug: a.slug })
    .select('+editTokenHash')
    .lean()
  assert.equal(doc.editTokenHash, hashToken(a.token))
  assert.ok(!JSON.stringify(doc).includes(a.token))
  const res = await client.get(a.view).expect(200)
  assert.equal(res.body.data.songs[0].position, 0)
  assert.equal(res.headers['cache-control'], 'no-store')
  assert.deepEqual(
    Object.keys(res.body.data).sort(),
    [
      'title',
      'recipientName',
      'senderName',
      'introMessage',
      'designType',
      'theme',
      'decoration',
      'coverImage',
      'songs',
    ].sort(),
  )
  await client.get('/api/mixtapes/edit/' + a.slug).expect(404)
  await client.put(a.view).send(input).expect(404)
  await client.delete(a.view).expect(404)
})
test('only the edit link updates and deletes; stale edits cannot replace newer data', async () => {
  const a = await create()
  const own = (await client.get(a.edit).expect(200)).body.data
  await client
    .put(a.edit)
    .send({ ...input, title: 'Updated', revision: own.revision })
    .expect(200)
  await client
    .put(a.edit)
    .send({ ...input, revision: own.revision })
    .expect(409)
  await client.delete(a.edit).send({ revision: own.revision }).expect(409)
  assert.equal((await client.get(a.view)).body.data.title, 'Updated')
  const revision = (await client.get(a.edit)).body.data.revision
  await client.delete(a.edit).send({ revision }).expect(200)
  await client.get(a.view).expect(404)
  await client.get(a.edit).expect(404)
})
test('protected gifts reveal content only after verification; owners can change or remove a password', async () => {
  const password = 'evening-star-123'
  const a = await create({ password, isPasswordProtected: true })
  const doc = await Mixtape.findOne({ shareSlug: a.slug })
    .select('+passwordHash')
    .lean()
  assert.ok(doc.passwordHash && !JSON.stringify(doc).includes(password))
  const locked = await client.get(a.view).expect(401)
  assert.ok(!locked.body.data)
  await client
    .post(a.view + '/verify-password')
    .send({ password: 'wrong' })
    .expect(401)
  const open = await client
    .post(a.view + '/verify-password')
    .send({ password })
    .expect(200)
  assert.equal(open.body.data.title, input.title)
  assert.ok(!JSON.stringify(open.body).includes('Hash'))
  const rev = async () => (await client.get(a.edit)).body.data.revision
  await client
    .put(a.edit)
    .send({ ...input, isPasswordProtected: true, revision: await rev() })
    .expect(200)
  await client
    .post(a.view + '/verify-password')
    .send({ password })
    .expect(200)
  await client
    .put(a.edit)
    .send({
      ...input,
      isPasswordProtected: true,
      password: 'a-new-password',
      revision: await rev(),
    })
    .expect(200)
  await client
    .post(a.view + '/verify-password')
    .send({ password })
    .expect(401)
  await client
    .put(a.edit)
    .send({ ...input, isPasswordProtected: false, revision: await rev() })
    .expect(200)
  await client.get(a.view).expect(200)
})
test('invalid, duplicate, excessive or empty tracks, invalid photos and mass assignment are rejected', async () => {
  for (const bad of [
    { songs: [] },
    { songs: [input.songs[0], input.songs[0]] },
    { songs: Array(16).fill(input.songs[0]) },
    {
      songs: [
        { ...input.songs[0], spotifyUrl: 'https://example.org/track/' + id },
      ],
    },
    { coverImage: 'data:image/png;base64,YWJj' },
    { coverImage: 'https://example.org/a.png' },
    { editTokenHash: 'test' },
    { introMessage: 'x'.repeat(1601) },
    { password: 'short', isPasswordProtected: true },
    { isPasswordProtected: true },
  ])
    await client
      .post('/api/mixtapes')
      .send({ ...input, ...bad })
      .expect(400)
})
test('a photo is decoded, normalized and preserved on a text-only edit', async () => {
  const bytes = await sharp({
    create: { height: 10, width: 10, channels: 3, background: 'pink' },
  })
    .png()
    .toBuffer()
  const a = await create({
    coverImage: 'data:image/png;base64,' + bytes.toString('base64'),
  })
  const original = (await client.get(a.view)).body.data.coverImage
  assert.match(original, /^data:image\/webp;base64,/)
  await client
    .put(a.edit)
    .send({ ...input, revision: 0 })
    .expect(200)
  assert.equal((await client.get(a.view)).body.data.coverImage, original)
})
test('password endpoint throttles repeated attempts and error responses omit gift content', async () => {
  const a = await create({
    password: 'only-for-jamie',
    isPasswordProtected: true,
  })
  let res
  for (let n = 0; n < 13; n++) {
    res = await client
      .post(a.view + '/verify-password')
      .send({ password: 'incorrect' })
    if (res.status === 429) break
  }
  assert.equal(res.status, 429)
  assert.ok(!res.body.data)
})
test('production requires HTTPS, sets privacy headers and restricts cross-origin reads', async () => {
  const saved = { ...process.env }
  try {
    Object.assign(process.env, {
      NODE_ENV: 'production',
      PUBLIC_ORIGIN: 'https://mixtape.example.com',
      TRUST_PROXY_HOPS: '1',
    })
    const secure = request(createApp())
    await secure.get('/api/health').expect(400)
    const allowed = await secure
      .get('/api/health')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', process.env.PUBLIC_ORIGIN)
      .expect(200)
    assert.equal(
      allowed.headers['access-control-allow-origin'],
      process.env.PUBLIC_ORIGIN,
    )
    assert.equal(allowed.headers['referrer-policy'], 'no-referrer')
    assert.ok(allowed.headers['strict-transport-security'])
    assert.ok(
      allowed.headers['content-security-policy']
        .split(';')
        .includes("frame-src 'self'"),
    )
    const other = await secure
      .get('/api/health')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', 'https://another.example')
      .expect(200)
    assert.equal(other.headers['access-control-allow-origin'], undefined)
  } finally {
    for (const k of ['NODE_ENV', 'PUBLIC_ORIGIN', 'TRUST_PROXY_HOPS']) {
      if (saved[k] === undefined) delete process.env[k]
      else process.env[k] = saved[k]
    }
  }
})

test('stores URL-only and ID-only tracks without metadata, supports 15 slots and all six themes', async () => {
  const songs = Array.from({ length: 15 }, (_, i) => ({
    spotifyUrl: 'https://open.spotify.com/track/' + String(i).padStart(22, '0'),
  }))
  for (const theme of [
    'Vintage Romance',
    'Cherry Red',
    'Soft Pink',
    'Lavender Dreams',
    'Midnight Blue',
    'Warm Memories',
  ]) {
    const g = await create({ songs, theme })
    const data = (await client.get(g.view)).body.data
    assert.equal(data.theme, theme)
    assert.equal(data.songs.length, 15)
    assert.equal(data.songs[0].title, '')
    assert.equal(data.songs[0].artist, '')
  }
  await request(app)
    .post('/api/mixtapes')
    .send({ ...input, songs: [...songs, songs[0]] })
    .expect(400)
})
