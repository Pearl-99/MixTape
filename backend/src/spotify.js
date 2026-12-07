import { fail, artPattern, idPattern } from './validation.js'

export const configured = () =>
  Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET)
let appToken,
  pendingToken,
  blockedUntil = 0

async function send(url, options) {
  let response
  try {
    response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    throw fail(503, 'Spotify could not be reached. Please try again later.')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const wait = Number(response.headers.get('Retry-After')) || 30
    if (response.status === 429) blockedUntil = Date.now() + wait * 1000
    const reasons = {
      401: 'Spotify rejected the app credentials. Check the server configuration.',
      403: 'Spotify denied access. Check the app’s catalog access in Spotify for Developers.',
      404: 'This item is unavailable on Spotify.',
      429:
        body?.error?.reason === 'QUOTA_EXCEEDED'
          ? 'Spotify’s developer quota is exhausted. Try later.'
          : 'Spotify is busy. Try again in ' + wait + ' seconds.',
    }
    const error = fail(
      response.status,
      reasons[response.status] || 'Spotify could not complete this request.',
    )
    error.spotifyStatus = response.status
    if (response.status === 429) error.retryAfter = wait
    throw error
  }
  return body
}
async function exchange() {
  const credentials = Buffer.from(
    process.env.SPOTIFY_CLIENT_ID + ':' + process.env.SPOTIFY_CLIENT_SECRET,
  ).toString('base64')
  return send('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + credentials,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
  })
}
async function spotify(path, token) {
  if (Date.now() < blockedUntil) {
    const wait = Math.ceil((blockedUntil - Date.now()) / 1000)
    throw Object.assign(
      fail(429, 'Spotify is busy. Try again in ' + wait + ' seconds.'),
      { retryAfter: wait, requestNotSent: true },
    )
  }
  return send('https://api.spotify.com/v1' + path, {
    headers: {
      Authorization: 'Bearer ' + token,
    },
  })
}
async function credentialsToken() {
  if (appToken?.until > Date.now()) return appToken.token
  if (!pendingToken)
    pendingToken = exchange()
      .then((v) => {
        appToken = {
          token: v.access_token,
          until: Date.now() + ((v.expires_in || 3600) - 60) * 1000,
        }
        return appToken.token
      })
      .finally(() => {
        pendingToken = null
      })
  return pendingToken
}
export async function catalog(path) {
  if (!configured())
    throw fail(
      503,
      'Song search is unavailable here. You can still paste a Spotify track link.',
    )
  try {
    return await spotify(path, await credentialsToken())
  } catch (e) {
    if (e.spotifyStatus !== 401) throw e
    appToken = null
    return spotify(path, await credentialsToken())
  }
}
export function trackDetails(t) {
  if (!t || !idPattern.test(t.id) || t.type !== 'track') return null
  const art = t.album?.images?.at(-1)?.url || ''
  return {
    spotifyTrackId: t.id,
    spotifyUrl: 'https://open.spotify.com/track/' + t.id,
    title: (t.name || '').slice(0, 160),
    artist: (t.artists || [])
      .map((a) => a.name)
      .filter(Boolean)
      .join(', ')
      .slice(0, 160),
    album: t.album?.name || '',
    albumArt: artPattern.test(art) ? art : '',
  }
}
export async function searchTracks(query) {
  const market = process.env.SPOTIFY_MARKET || 'US'
  const result = await catalog(
    '/search?' +
      new URLSearchParams({ q: query, type: 'track', limit: '8', market }),
  )
  return (result.tracks?.items || [])
    .filter((t) => t && t.is_playable !== false && !t.restrictions?.reason)
    .map(trackDetails)
    .filter(Boolean)
}
