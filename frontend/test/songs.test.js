import test from 'node:test'
import assert from 'node:assert/strict'
import { trackId, trackURL, sample, styles, palettes } from '../src/data.js'
const id = '3AJwUDP919kvQ9QcozQPxg',
  url = 'https://open.spotify.com/track/' + id
test('accepts canonical links, localized sharing links, URI and bare ID', () => {
  for (const s of [
    url,
    url + '?si=abc',
    'https://open.spotify.com/intl-fr/track/' + id,
    'spotify:track:' + id,
    id,
  ])
    assert.equal(trackId(s), id)
})
test('rejects malformed links and non-track resources', () => {
  for (const s of [
    '',
    null,
    {},
    'https://example.com/track/' + id,
    'https://open.spotify.com/album/' + id,
    'http://open.spotify.com/track/' + id,
    'https://user@open.spotify.com/track/' + id,
  ])
    assert.ok(!trackId(s))
})
test('old songs and identifier-only songs open canonical links without metadata', () => {
  assert.equal(trackURL({ spotifyUrl: url }), url)
  assert.equal(trackURL({ spotifyTrackId: id }), url)
  assert.equal(trackURL({}), null)
  assert.equal(trackURL({ spotifyUrl: 'invalid' }), null)
})
test('sample tracks, four formats and six palettes are still available', () => {
  assert.equal(styles.length, 4)
  assert.equal(Object.keys(palettes).length, 6)
  for (const song of sample.songs) assert.equal(trackURL(song), song.spotifyUrl)
})
