import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
const derive = promisify(scrypt)
export const newSlug = () => randomBytes(16).toString('base64url')
export const newToken = () => randomBytes(32).toString('base64url')
export const hashToken = (token) =>
  createHash('sha256').update(token).digest('hex')
const options = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
export async function hashPassword(value) {
  const salt = randomBytes(16).toString('hex')
  const digest = await derive(value, salt, 64, options)
  return salt + '.' + digest.toString('hex')
}
export async function matchesPassword(value, hash) {
  if (!hash) return false
  const [salt, hex] = hash.split('.')
  const digest = await derive(value, salt, 64, options)
  return timingSafeEqual(digest, Buffer.from(hex, 'hex'))
}
