import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { LockKeyhole, RotateCcw } from 'lucide-react'
import { Status } from './Layout'
import { Field } from './Fields'
import { api } from './api'
import Wizard from './Wizard'
import { GiftOpening } from './Recipient'
export default function Access({ edit = false }) {
  const { slug, token } = useParams()
  const id = edit ? token : slug
  return <LoadGift key={(edit ? 'edit' : 'view') + id} edit={edit} id={id} />
}
function LoadGift({ edit, id }) {
  const [data, setData] = useState(null),
    [locked, setLocked] = useState(false),
    [error, setError] = useState(''),
    [password, setPassword] = useState(''),
    [feedback, setFeedback] = useState(''),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0)
  useEffect(() => {
    let live = true
    setError('')
    api('/mixtapes/' + (edit ? 'edit/' : '') + encodeURIComponent(id))
      .then((d) => {
        if (live) setData(d)
      })
      .catch((e) => {
        if (!live) return
        if (!edit && e.status === 401) setLocked(true)
        else setError(e.message)
      })
    return () => {
      live = false
    }
  }, [edit, id, retry])
  async function unlock(e) {
    e.preventDefault()
    setBusy(true)
    setFeedback('')
    try {
      setData(
        await api('/mixtapes/' + encodeURIComponent(id) + '/verify-password', {
          method: 'POST',
          body: { password },
        }),
      )
      setPassword('')
      setLocked(false)
    } catch (e) {
      setFeedback(e.message)
    } finally {
      setBusy(false)
    }
  }
  if (error)
    return (
      <main id="main" className="shell status">
        <h1>{error}</h1>
        <button
          className="button secondary"
          onClick={() => setRetry((r) => r + 1)}
        >
          <RotateCcw size={16} />
          Try again
        </button>
      </main>
    )
  if (locked)
    return (
      <main id="main" className="recipient-shell">
        <form className="password-card" onSubmit={unlock}>
          <LockKeyhole />
          <h1>A gift under lock and key.</h1>
          <p>Enter the password your sender shared with you.</p>
          <Field
            label="Gift password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {feedback && (
            <p role="alert" className="alert">
              {feedback}
            </p>
          )}
          <button disabled={busy} className="button">
            {busy ? 'Checking…' : 'Unlock gift'}
          </button>
        </form>
      </main>
    )
  if (!data) return <Status back={false}>Loading your mixtape…</Status>
  return edit ? (
    <Wizard initial={data} token={id} />
  ) : (
    <GiftOpening data={data} />
  )
}
