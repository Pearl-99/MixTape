import { useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
export function Field({ label, area = false, ...props }) {
  const Control = area ? 'textarea' : 'input'
  return (
    <label className="field">
      <span>{label}</span>
      <Control {...props} />
    </label>
  )
}
export function CoverUploader({ value, onChange, onBusy }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function select(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError('Choose a JPG, PNG, or WebP photo under 5 MB.')
      return
    }
    setBusy(true)
    onBusy(true)
    let img
    try {
      img = await createImageBitmap(file)
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      onChange(canvas.toDataURL('image/webp', 0.82))
    } catch {
      setError('This photo couldn’t be opened. Try a different image.')
    } finally {
      img?.close()
      setBusy(false)
      onBusy(false)
    }
  }
  return (
    <div className="field">
      <span>
        Cover photograph <small>(optional)</small>
      </span>
      <label className="upload">
        {value ? <img src={value} alt="Selected cover" /> : <ImagePlus />}
        <span>
          {busy
            ? 'Preparing photo…'
            : value
              ? 'Replace cover photograph'
              : 'Choose a cover photograph'}
          <small>JPG, PNG or WebP · up to 5 MB</small>
        </span>
        <input
          aria-label="Cover photograph"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={select}
        />
      </label>
      {value && (
        <button type="button" className="text-btn" onClick={() => onChange('')}>
          <Trash2 size={14} />
          Remove photo
        </button>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
