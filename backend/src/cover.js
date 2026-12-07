import sharp from 'sharp'
import { v2 as cloud } from 'cloudinary'
import { fail } from './validation.js'
function cloudReady() {
  return !!process.env.CLOUDINARY_URL
}
export async function prepareCover(input) {
  if (!input) return { coverImage: '', coverAssetId: null }
  const match =
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(input)
  if (!match) throw fail(400, 'Choose a JPG, PNG, or WebP photograph.')
  let bytes
  try {
    const image = sharp(Buffer.from(match[2], 'base64'), {
      limitInputPixels: 16000000,
      failOn: 'warning',
    })
    const metadata = await image.metadata()
    if (metadata.format !== match[1] || (metadata.pages || 1) > 1) throw Error()
    bytes = await image
      .rotate()
      .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
  } catch {
    throw fail(400, 'This photograph could not be read. Choose another image.')
  }
  const coverImage = 'data:image/webp;base64,' + bytes.toString('base64')
  if (!cloudReady()) return { coverImage, coverAssetId: null }
  try {
    const asset = await cloud.uploader.upload(coverImage, {
      folder: 'mixtape/covers',
      resource_type: 'image',
      type: 'authenticated',
      timeout: 20000,
    })
    return { coverImage: '', coverAssetId: asset.public_id }
  } catch {
    throw fail(
      503,
      'Your photo could not be uploaded. Try again or remove the photo.',
    )
  }
}
export function coverURL(doc) {
  return doc.coverAssetId
    ? cloud.utils.private_download_url(doc.coverAssetId, 'webp', {
        type: 'authenticated',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        attachment: false,
      })
    : doc.coverImage || ''
}
export async function removeCover(id) {
  if (!id) return
  try {
    await cloud.uploader.destroy(id, {
      type: 'authenticated',
      invalidate: true,
    })
  } catch {
    console.error('Cloudinary cover cleanup needs attention.')
  }
}
