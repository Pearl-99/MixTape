import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import mongoose from 'mongoose'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { routes } from './routes.js'
import { pageFor } from '../../shared/seo.mjs'
export function createApp() {
  const app = express()
  const production = process.env.NODE_ENV === 'production'
  const origin = process.env.PUBLIC_ORIGIN
  if (production && (!origin || new URL(origin).protocol !== 'https:'))
    throw Error('Set PUBLIC_ORIGIN to the HTTPS origin for your deployment.')
  app.disable('x-powered-by')
  const hops = Number(process.env.TRUST_PROXY_HOPS || 0)
  if (hops > 0) app.set('trust proxy', hops)
  app.use(
    helmet({
      referrerPolicy: { policy: 'no-referrer' },
      strictTransportSecurity: production ? undefined : false,
      contentSecurityPolicy: {
        directives: {
          'img-src': [
            "'self'",
            'data:',
            'https://i.scdn.co',
            'https://*.spotifycdn.com',
            'https://*.spotifycdn.net',
            'https://api.cloudinary.com',
            'https://res.cloudinary.com',
          ],
          'frame-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'frame-ancestors': ["'none'"],
          'upgrade-insecure-requests': production ? [] : null,
        },
      },
    }),
  )
  app.use(
    ['/api', '/m', '/edit', '/success', '/deleted'],
    (_req, res, next) => {
      res.set('X-Robots-Tag', 'noindex, nofollow')
      res.set('Cache-Control', 'no-store')
      next()
    },
  )
  app.use((req, res, next) => {
    if (production && !req.secure)
      return res.status(400).json({ message: 'Open Mixtape using HTTPS.' })
    next()
  })
  app.use(
    '/api',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      next()
    },
    cors({
      origin: (requestOrigin, done) =>
        done(
          null,
          !requestOrigin ||
            requestOrigin === origin ||
            (!production &&
              ['http://localhost:5173', 'http://127.0.0.1:5173'].includes(
                requestOrigin,
              )),
        ),
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    }),
    express.json({ limit: '2mb' }),
  )
  app.get('/api/health', (_req, res) => {
    const ready = mongoose.connection.readyState === 1
    res.status(ready ? 200 : 503).json({ data: { ready } })
  })
  app.use('/api', routes())
  app.use('/api', (_req, res) =>
    res.status(404).json({ message: 'This endpoint could not be found.' }),
  )
  const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
  app.get('/index.html', (_req, res) => res.redirect(301, '/'))
  app.use(express.static(dist, { index: false }))
  app.get('/{*path}', (req, res) => {
    const page = pageFor(req.path)
    res.set('Cache-Control', 'no-store')
    if (!page.path) res.set('X-Robots-Tag', 'noindex, nofollow')
    if (page.key === 'missing') res.status(404)
    const file =
      page.path === '/' ? 'index.html' : '.pages/' + page.key + '.html'
    res.sendFile(path.join(dist, file), { dotfiles: 'allow' })
  })
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    if (err.name === 'VersionError' || err.name === 'DocumentNotFoundError')
      return res
        .status(409)
        .json({ message: 'This mixtape changed. Reload before saving.' })
    if (err.retryAfter) res.set('Retry-After', String(err.retryAfter))
    const status = err.status || 500
    if (status >= 500) console.error('Request failed:', err.name)
    const message =
      status === 413
        ? 'The upload is too large. Choose a smaller cover.'
        : err.type === 'entity.parse.failed'
          ? 'The request could not be read.'
          : status === 500
            ? 'Mixtape couldn’t complete that request. Please try again.'
            : err.message
    res.status(status).json({ message })
  })
  return app
}
