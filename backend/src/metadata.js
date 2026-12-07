import { artPattern } from './validation.js'
import { catalog, configured, trackDetails } from './spotify.js'
const cache = new Map()
export async function metadata(id) {
  const hit = cache.get(id)
  if (hit?.until > Date.now()) return hit.value
  let value = { title: '', artist: '', albumArt: '' }
  if (configured()) {
    try {
      const t = await catalog('/tracks/' + id)
      if (t.id === id) value = trackDetails(t) || value
    } catch {}
  }
  if (!value.title) {
    try {
      const response = await fetch(
        'https://open.spotify.com/oembed?url=' +
          encodeURIComponent('https://open.spotify.com/track/' + id),
        { signal: AbortSignal.timeout(3500) },
      )
      if (!response.ok) throw Error()
      const m = await response.json()
      value.title = m.title || ''
      value.albumArt = m.thumbnail_url || ''
    } catch {}
  }
  if (!artPattern.test(value.albumArt)) value.albumArt = ''
  if (cache.size >= 500) cache.delete(cache.keys().next().value)
  cache.set(id, { value, until: Date.now() + (value.title ? 3600000 : 30000) })
  return value
}
