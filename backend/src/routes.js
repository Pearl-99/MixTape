import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { Mixtape } from './model.js'
import {
  hashToken,
  newSlug,
  newToken,
  hashPassword,
  matchesPassword,
} from './secrets.js'
import {
  fail,
  parse,
  mixtapeInput,
  passwordInput,
  revisionInput,
  idPattern,
} from './validation.js'
import { prepareCover, coverURL, removeCover } from './cover.js'
import { spotifyRoutes } from './spotifyRoutes.js'
import { metadata } from './metadata.js'
const limited = (limit, windowMs = 600000) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      message: 'Too many requests. Please try again in a few minutes.',
    },
  })
const giftPath = (slug) => '/m/' + slug
function recipientData(doc) {
  return {
    title: doc.title,
    recipientName: doc.recipientName,
    senderName: doc.senderName,
    introMessage: doc.introMessage,
    designType: doc.designType,
    theme: doc.theme,
    decoration: doc.decoration,
    coverImage: coverURL(doc),
    songs: doc.songs.map((s) => s.toObject()),
  }
}
async function owned(raw) {
  if (!/^[\w-]{43}$/.test(raw))
    throw fail(404, 'This editing link is invalid or the mixtape was deleted.')
  const doc = await Mixtape.findOne({ editTokenHash: hashToken(raw) }).select(
    '+passwordHash +coverAssetId',
  )
  if (!doc)
    throw fail(404, 'This editing link is invalid or the mixtape was deleted.')
  return doc
}
async function bySlug(slug, secrets = false) {
  if (!/^[\w-]{22}$/.test(slug))
    throw fail(404, 'This gift link is invalid or the mixtape was deleted.')
  const doc = await Mixtape.findOne({ shareSlug: slug }).select(
    '+coverAssetId' + (secrets ? ' +passwordHash' : ''),
  )
  if (!doc)
    throw fail(404, 'This gift link is invalid or the mixtape was deleted.')
  return doc
}
async function apply(doc, input) {
  const { password, coverImage, revision, songs, ...fields } = input
  if (fields.isPasswordProtected) {
    if (password) doc.passwordHash = await hashPassword(password)
    else if (!doc.passwordHash)
      throw fail(400, 'Choose a password of at least 8 characters.')
  } else doc.passwordHash = undefined
  Object.assign(doc, fields, {
    songs: songs.map((s, position) => ({
      ...s,
      position,
      spotifyUrl: 'https://open.spotify.com/track/' + s.spotifyTrackId,
    })),
  })
  const previous = doc.coverAssetId
  const changed = coverImage !== undefined
  if (changed) Object.assign(doc, await prepareCover(coverImage))
  try {
    await doc.save()
  } catch (error) {
    if (changed) await removeCover(doc.coverAssetId)
    throw error
  }
  if (changed) await removeCover(previous)
}
export function routes() {
  const router = Router()
  router.use('/spotify', spotifyRoutes())
  router.get('/tracks/:id', limited(120), async (req, res) => {
    if (!idPattern.test(req.params.id))
      throw fail(400, 'Invalid Spotify track.')
    res.json({ data: await metadata(req.params.id) })
  })
  router.post('/mixtapes', limited(25), async (req, res) => {
    const input = parse(mixtapeInput, req.body)
    const token = newToken()
    const doc = new Mixtape({
      shareSlug: newSlug(),
      editTokenHash: hashToken(token),
    })
    await apply(doc, input)
    res.status(201).json({
      data: {
        publicPath: giftPath(doc.shareSlug),
        editPath: '/edit/' + token,
      },
    })
  })
  router.use('/mixtapes/edit', limited(100))
  router.get('/mixtapes/edit/:token', async (req, res) => {
    const doc = await owned(req.params.token)
    res.json({
      data: {
        ...recipientData(doc),
        revision: doc.__v,
        isPasswordProtected: doc.isPasswordProtected,
      },
    })
  })
  router.put('/mixtapes/edit/:token', async (req, res) => {
    const doc = await owned(req.params.token),
      input = parse(mixtapeInput, req.body)
    if (input.revision !== doc.__v)
      throw fail(
        409,
        'This mixtape changed in another tab. Reload before saving.',
      )
    await apply(doc, input)
    res.json({ data: { publicPath: giftPath(doc.shareSlug) } })
  })
  router.delete('/mixtapes/edit/:token', async (req, res) => {
    const doc = await owned(req.params.token)
    const { revision } = parse(revisionInput, req.body)
    const result = await Mixtape.deleteOne({ _id: doc._id, __v: revision })
    if (!result.deletedCount)
      throw fail(409, 'This mixtape changed. Reload before deleting.')
    await removeCover(doc.coverAssetId)
    res.json({ data: { deleted: true } })
  })
  router.get('/mixtapes/:slug', async (req, res) => {
    const doc = await bySlug(req.params.slug)
    if (doc.isPasswordProtected)
      return res
        .status(401)
        .json({ message: 'This gift is password protected.' })
    res.json({ data: recipientData(doc) })
  })
  router.post(
    '/mixtapes/:slug/verify-password',
    limited(12),
    async (req, res) => {
      const { password } = parse(passwordInput, req.body)
      const doc = await bySlug(req.params.slug, true)
      if (
        doc.isPasswordProtected &&
        !(await matchesPassword(password, doc.passwordHash))
      )
        throw fail(401, 'That password didn’t match. Try again.')
      res.json({ data: recipientData(doc) })
    },
  )
  return router
}
