import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Trash2, Gift, LockKeyhole, Eye } from 'lucide-react'
import { blank, styles, palettes } from './data'
import { Field, CoverUploader } from './Fields'
import Songs from './Songs'
import ObjectArt from './ObjectArt'
import { Sleeve, Collection } from './Preview'
import { api } from './api'
const steps = ['Details', 'Design', 'Songs', 'Personalize', 'Preview']
const titles = [
  'Start with a little dedication.',
  'Choose the wrapping.',
  'Build your song collection.',
  'Add your finishing touches.',
  'Take one last look.',
]
export default function Wizard({ initial, token }) {
  const navigate = useNavigate(),
    [query] = useSearchParams()
  const [d, setD] = useState(() => ({
    ...blank,
    ...(styles.some((s) => s.id === query.get('style'))
      ? { designType: query.get('style') }
      : {}),
    ...initial,
    password: '',
  }))
  const [step, setStep] = useState(0),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [working, setWorking] = useState(false),
    [confirmDelete, setConfirm] = useState(false)
  const set = (key, value) => setD((prev) => ({ ...prev, [key]: value }))
  function validate(n) {
    if (
      n === 0 &&
      [d.title, d.senderName, d.recipientName].some((x) => !x.trim())
    )
      return 'Please add a title and both names.'
    if (n === 2 && !d.songs.length)
      return 'Add at least one song to your mixtape.'
    if (
      n === 3 &&
      d.isPasswordProtected &&
      (d.password || !initial?.isPasswordProtected) &&
      d.password.length < 8
    )
      return 'Choose a password of at least 8 characters.'
    return ''
  }
  function go(n) {
    if (n > step) {
      for (let i = 0; i < n; i++) {
        const msg = validate(i)
        if (msg) {
          setStep(i)
          setError(msg)
          return
        }
      }
    }
    setStep(n)
    setError('')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  async function save() {
    for (let n = 0; n < 4; n++) {
      const msg = validate(n)
      if (msg) {
        setStep(n)
        setError(msg)
        return
      }
    }
    setWorking(true)
    setError('')
    try {
      const payload = Object.fromEntries(
        Object.keys(blank).map((k) => [k, d[k]]),
      )
      if (token && d.coverImage === initial.coverImage)
        delete payload.coverImage
      if (d.isPasswordProtected && d.password) payload.password = d.password
      if (token) payload.revision = initial.revision
      const result = await api('/mixtapes' + (token ? '/edit/' + token : ''), {
        method: token ? 'PUT' : 'POST',
        body: payload,
      })
      navigate('/success', {
        replace: true,
        state: {
          publicPath: result.publicPath,
          editPath: token ? '/edit/' + token : result.editPath,
          updated: !!token,
        },
      })
    } catch (e) {
      setError(e.message)
    } finally {
      setWorking(false)
    }
  }
  async function remove() {
    setWorking(true)
    try {
      await api('/mixtapes/edit/' + token, {
        method: 'DELETE',
        body: { revision: initial.revision },
      })
      navigate('/deleted', { replace: true })
    } catch (e) {
      setError(e.message)
      setConfirm(false)
    } finally {
      setWorking(false)
    }
  }
  const bind = (k) => ({ value: d[k], onChange: (e) => set(k, e.target.value) })
  const upload = (
    <CoverUploader
      value={d.coverImage}
      onChange={(v) => set('coverImage', v)}
      onBusy={setBusy}
    />
  )
  return (
    <main id="main" className="work-shell">
      <div className="work-title">
        <div className="eyebrow centered">
          <span />
          {token ? 'PRIVATE EDITOR' : 'THE MIXTAPE STUDIO'}
          <span />
        </div>
        <h1>{token ? 'Edit your mixtape.' : 'Create your mixtape.'}</h1>
      </div>
      <nav className="progressbar" aria-label="Creation steps">
        {steps.map((s, i) => (
          <button
            key={s}
            aria-current={step === i ? 'step' : undefined}
            disabled={busy || working}
            className={i <= step ? 'visited' : ''}
            onClick={() => go(i)}
          >
            <b>{i < step ? <Check size={15} /> : i + 1}</b>
            <span>{s}</span>
          </button>
        ))}
      </nav>
      <div className={'work-grid ' + (step === 4 ? 'review-grid' : '')}>
        <section className="form-panel">
          <div className="eyebrow">STEP 0{step + 1} OF 05</div>
          <h2>{titles[step]}</h2>
          <fieldset disabled={working} className="field-set">
            {step === 0 && (
              <>
                <Field
                  label="Mixtape title"
                  placeholder="Songs That Remind Me of You"
                  maxLength={100}
                  required
                  {...bind('title')}
                />
                <div className="pair">
                  <Field
                    label="Recipient’s name"
                    placeholder="Someone Special"
                    maxLength={64}
                    required
                    {...bind('recipientName')}
                  />
                  <Field
                    label="Sender’s name"
                    placeholder="Your Favourite Person"
                    maxLength={64}
                    required
                    {...bind('senderName')}
                  />
                </div>
                <Field
                  area
                  label="Personal message"
                  placeholder="A little piece of my heart, in songs."
                  maxLength={1600}
                  {...bind('introMessage')}
                />
                {upload}
              </>
            )}
            {step === 1 && (
              <div className="design-options">
                {styles.map((s) => (
                  <button
                    key={s.id}
                    aria-pressed={d.designType === s.id}
                    onClick={() => set('designType', s.id)}
                    className={
                      'design-choice ' +
                      (d.designType === s.id ? 'selected' : '')
                    }
                  >
                    <ObjectArt
                      compact
                      data={{ ...d, designType: s.id, title: 'For you' }}
                    />
                    <strong>{s.name}</strong>
                  </button>
                ))}
              </div>
            )}
            {step === 2 && (
              <Songs
                designType={d.designType}
                songs={d.songs}
                setSongs={(v) => set('songs', v)}
                onBusy={setBusy}
              />
            )}
            {step === 3 && (
              <>
                <Field
                  label="Mixtape title"
                  maxLength={100}
                  {...bind('title')}
                />
                <div className="field">
                  <span>Color palette</span>
                  <div className="palette-grid">
                    {Object.entries(palettes).map(([name, colors]) => (
                      <button
                        key={name}
                        aria-pressed={d.theme === name}
                        className={d.theme === name ? 'selected' : ''}
                        onClick={() => set('theme', name)}
                      >
                        <i
                          style={{
                            background:
                              'linear-gradient(90deg,' +
                              colors[0] +
                              ' 50%,' +
                              colors[1] +
                              ' 50%)',
                          }}
                        />
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="field">
                  <span>Label decoration</span>
                  <select {...bind('decoration')}>
                    <option value="hearts">Little hearts</option>
                    <option value="stars">Stars</option>
                    <option value="notes">Music notes</option>
                    <option value="none">Plain label</option>
                  </select>
                </label>
                {upload}
                <label className="toggle">
                  <LockKeyhole size={17} />
                  Password-protect this gift
                  <input
                    type="checkbox"
                    checked={d.isPasswordProtected}
                    onChange={(e) =>
                      set('isPasswordProtected', e.target.checked)
                    }
                  />
                </label>
                {d.isPasswordProtected && (
                  <Field
                    type="password"
                    autoComplete="new-password"
                    maxLength={128}
                    label={
                      initial?.isPasswordProtected
                        ? 'New password (leave blank to keep current)'
                        : 'Gift password'
                    }
                    placeholder="At least 8 characters"
                    {...bind('password')}
                  />
                )}
              </>
            )}
            {step === 4 && <Collection data={d} opened />}
          </fieldset>
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            {step > 0 && (
              <button
                className="button secondary"
                disabled={busy || working}
                onClick={() => go(step - 1)}
              >
                Back
              </button>
            )}
            <button
              disabled={busy || working}
              className="button"
              onClick={() => (step === 4 ? save() : go(step + 1))}
            >
              {step === 4 && <Gift size={17} />}{' '}
              {working
                ? 'Saving…'
                : step === 4
                  ? token
                    ? 'Save changes'
                    : 'Create My Mixtape'
                  : 'Continue'}
            </button>
          </div>
        </section>
        {step !== 4 && (
          <aside className="preview-panel">
            <div className="eyebrow centered">
              <Eye size={15} /> LIVE PREVIEW
            </div>
            <Sleeve data={d} />
            {d.introMessage && <blockquote>{d.introMessage}</blockquote>}
            <p className="preview-count">{d.songs.length} / 15 songs</p>
          </aside>
        )}
      </div>
      {token && (
        <div className="delete-area">
          {confirmDelete ? (
            <div role="group" aria-label="Confirm deletion">
              <p>
                Delete this mixtape? Both links will stop working. This cannot
                be undone.
              </p>
              <button
                disabled={working}
                className="button secondary"
                onClick={() => setConfirm(false)}
              >
                Keep mixtape
              </button>{' '}
              <button disabled={working} className="button" onClick={remove}>
                Yes, delete mixtape
              </button>
            </div>
          ) : (
            <button className="text-btn" onClick={() => setConfirm(true)}>
              <Trash2 size={16} />
              Delete mixtape
            </button>
          )}
        </div>
      )}
    </main>
  )
}
