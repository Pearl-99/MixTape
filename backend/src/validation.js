import { z } from 'zod'
export const designs = ['cd', 'cassette', 'vinyl', 'gift']
export const themes = [
  'Vintage Romance',
  'Cherry Red',
  'Soft Pink',
  'Lavender Dreams',
  'Midnight Blue',
  'Warm Memories',
]
export const decorations = ['hearts', 'stars', 'notes', 'none']
export const idPattern = /^[a-zA-Z0-9]{22}$/
export const artPattern =
  /^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z0-9-]+\.spotifycdn\.com|image-cdn-[a-z0-9-]+\.spotifycdn\.net)\/[a-zA-Z0-9/_.-]+$/
const line = (max) => z.string().trim().min(1).max(max)
function urlTrackId(value) {
  try {
    const u = new URL(value)
    if (
      u.protocol === 'https:' &&
      u.host === 'open.spotify.com' &&
      !u.username &&
      !u.password
    )
      return u.pathname.match(
        /^\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]{22})\/?$/,
      )?.[1]
  } catch {}
}
export const songSchema = z
  .object({
    spotifyTrackId: z.string().regex(idPattern).optional(),
    spotifyUrl: z.string().max(512).optional(),
    title: z.string().trim().max(160).default(''),
    artist: z.string().trim().max(160).default(''),
    repeat: z.boolean().optional(),
    albumArt: z
      .union([z.literal(''), z.string().max(512).regex(artPattern)])
      .default(''),
    personalNote: z.string().trim().max(600).default(''),
    position: z.number().int().min(0).max(14).optional(),
  })
  .strict()
  .transform((song, ctx) => {
    const fromURL = urlTrackId(song.spotifyUrl)
    if (
      (song.spotifyUrl !== undefined && !fromURL) ||
      (!fromURL && !song.spotifyTrackId) ||
      (fromURL && song.spotifyTrackId && fromURL !== song.spotifyTrackId)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['spotifyUrl'],
        message: 'Choose a valid Spotify track link or ID.',
      })
      return z.NEVER
    }
    return { ...song, spotifyTrackId: song.spotifyTrackId || fromURL }
  })
export function uniqueOriginals(songs) {
  const originals = songs.filter((s) => !s.repeat)
  return (
    new Set(originals.map((s) => s.spotifyTrackId)).size === originals.length
  )
}
export const mixtapeInput = z
  .object({
    title: line(100),
    recipientName: line(64),
    senderName: line(64),
    introMessage: z.string().trim().max(1600).default(''),
    designType: z.enum(designs),
    theme: z.enum(themes),
    decoration: z.enum(decorations).default('hearts'),
    coverImage: z.string().max(1500000).optional(),
    songs: z
      .array(songSchema)
      .min(1)
      .max(15)
      .refine(
        (arr) => uniqueOriginals(arr),
        'Use the repeat-track action for an intentional second copy.',
      ),
    isPasswordProtected: z.boolean().default(false),
    password: z.string().min(8).max(128).optional(),
    revision: z.number().int().nonnegative().optional(),
  })
  .strict()
export function fail(status, message) {
  return Object.assign(new Error(message), { status })
}
export function parse(schema, input) {
  const result = schema.safeParse(input)
  if (!result.success) {
    const issue = result.error.issues[0]
    throw fail(400, (issue.path.join('.') || 'Mixtape') + ' — ' + issue.message)
  }
  return result.data
}
export const passwordInput = z
  .object({ password: z.string().min(1).max(128) })
  .strict()
export const revisionInput = z
  .object({ revision: z.number().int().nonnegative() })
  .strict()
