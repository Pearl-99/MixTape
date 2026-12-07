import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { configured, searchTracks } from './spotify.js'
import { fail } from './validation.js'
export function spotifyRoutes() {
  const router = Router()
  router.use(
    rateLimit({
      windowMs: 60000,
      limit: 100,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { message: 'Please wait a minute before trying again.' },
    }),
  )
  router.get('/capabilities', (_req, res) => {
    res.json({ data: { catalog: configured() } })
  })
  // The official SDK uses dynamic evaluation. Scope its script policy to
  // this player document; gift, editor and API pages retain the default CSP.
  router.get('/player', (_req, res) => {
    res.set({
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': [
        "default-src 'none'",
        "frame-ancestors 'self'",
        "base-uri 'none'",
        "script-src 'unsafe-eval' https://open.spotify.com/embed/iframe-api/ https://embed-cdn.spotifycdn.com",
        'frame-src https://open.spotify.com',
        'connect-src https://open.spotify.com',
        "style-src 'unsafe-inline'",
      ].join('; '),
    })
    res
      .type('html')
      .send(
        '<!doctype html><html lang="en"><title>Spotify player</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{display:block}</style><div id="spotify-player"></div></html>',
      )
  })
  router.get('/search', async (req, res) => {
    const q = req.query.q
    if (typeof q !== 'string' || q.trim().length < 2 || q.length > 120)
      throw fail(400, 'Enter 2 to 120 characters.')
    res.json({ data: await searchTracks(q.trim()) })
  })
  return router
}
