import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react'
import {
  Heart,
  Copy,
  Download,
  LockKeyhole,
  Share2,
  Gift,
  Check,
} from 'lucide-react'
import { Status } from './Layout'
function download(href, filename) {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
}
function LinkField({ title, url, privateLink = false }) {
  const [copied, setCopied] = useState(false),
    [error, setError] = useState('')
  const ref = useRef(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setError('')
    } catch {
      ref.current.select()
      setError('Link selected. Use your device’s Copy command.')
    }
  }
  function save() {
    const blob = new Blob(
      [
        'Mixtape private editing link\n\n' +
          url +
          '\n\nKeep this link private. Anyone who has it can edit or delete your mixtape.',
      ],
      { type: 'text/plain;charset=utf-8' },
    )
    const href = URL.createObjectURL(blob)
    download(href, 'mixtape-private-editing-link.txt')
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }
  return (
    <div className="link-field">
      <label>
        <strong>{title}</strong>
        <input
          readOnly
          ref={ref}
          value={url}
          onFocus={(e) => e.target.select()}
        />
      </label>
      <div className="share-tools">
        <button className="button secondary small" onClick={copy}>
          {copied ? <Check size={15} /> : <Copy size={15} />}{' '}
          {copied
            ? 'Copied'
            : privateLink
              ? 'Copy editing link'
              : 'Copy public link'}
        </button>
        {privateLink && (
          <button className="text-btn" onClick={save}>
            <Download size={15} />
            Save editing link
          </button>
        )}
      </div>
      {error && <p role="status">{error}</p>}
    </div>
  )
}
export default function Success() {
  const { state } = useLocation()
  const canvas = useRef(null)
  const [feedback, setFeedback] = useState('')
  if (!state?.publicPath || !state?.editPath)
    return (
      <Status>Use your saved editing link to return to your mixtape.</Status>
    )
  const url = location.origin + state.publicPath,
    privateUrl = location.origin + state.editPath
  async function share() {
    try {
      await navigator.share({
        title: 'A mixtape for you',
        text: 'Someone made a little collection of songs for you.',
        url,
      })
    } catch (e) {
      if (e.name !== 'AbortError')
        setFeedback('Use the public link or QR code to share your gift.')
    }
  }
  return (
    <main id="main" className="share-shell">
      <div className="work-title">
        <Heart className="success-heart" />
        <h1>
          {state.updated
            ? 'Your mixtape is updated!'
            : 'Your little gift is ready!'}
        </h1>
        <p>
          Send the public link to your person, and keep your editing link
          somewhere safe.
        </p>
      </div>
      <section className="share-panel">
        <div className="qr">
          <QRCodeSVG
            value={url}
            size={152}
            marginSize={4}
            level="M"
            title="Scan to open the mixtape"
          />
          <div hidden>
            <QRCodeCanvas
              ref={canvas}
              value={url}
              size={640}
              marginSize={4}
              level="M"
            />
          </div>
          <button
            className="text-btn"
            onClick={() =>
              download(canvas.current.toDataURL('image/png'), 'mixtape-qr.png')
            }
          >
            <Download size={15} />
            Download QR code
          </button>
        </div>
        <div>
          <LinkField title="Public sharing link" url={url} />
          <div className="share-tools">
            <Link to={state.publicPath} className="button">
              <Gift size={16} />
              Preview Mixtape
            </Link>
            {!!navigator.share && (
              <button className="text-btn" onClick={share}>
                <Share2 size={15} />
                Share
              </button>
            )}
          </div>
          {feedback && <p role="status">{feedback}</p>}
        </div>
      </section>
      <section className="edit-link-panel">
        <div className="eyebrow">
          <LockKeyhole size={15} /> FOR THE CREATOR
        </div>
        <h2>Keep your editing link.</h2>
        <p>
          Save your editing link! Anyone with this link can modify your mixtape.
          We cannot recover it if you lose it.
        </p>
        <LinkField title="Private editing link" url={privateUrl} privateLink />
        <Link className="text-btn edit-later" to={state.editPath}>
          Edit your mixtape
        </Link>
      </section>
    </main>
  )
}
