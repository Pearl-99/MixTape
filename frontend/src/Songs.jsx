import { useRef, useState } from 'react'
import {
  Plus,
  Disc3,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
} from 'lucide-react'
import { trackId } from './data'
import { api } from './api'
import { Field } from './Fields'
import TrackSearch from './TrackSearch'
import { ArtThumb, PlaySong } from './SpotifyTrack'
import { usePlayback } from './usePlayback'
import MixtapePlayer from './MixtapePlayer'
export default function Songs({ songs, setSongs, onBusy, designType }) {
  const playback = usePlayback(songs)
  const [url, setUrl] = useState(''),
    [msg, setMsg] = useState(''),
    [busy, setBusy] = useState(false),
    [active, setActive] = useState(null)
  const drag = useRef(null)
  const [dropTarget, setDropTarget] = useState(null)
  function targetAt(event) {
    const row = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest('[data-song-index]')
    return row ? Number(row.dataset.songIndex) : null
  }
  function endDrag(event) {
    const target = targetAt(event)
    if (target !== null && drag.current !== null) move(drag.current, target)
    drag.current = null
    setDropTarget(null)
  }
  function move(a, b) {
    if (a === null || b < 0 || b >= songs.length || a === b) return
    const next = [...songs]
    next.splice(b, 0, next.splice(a, 1)[0])
    setActive(active === null ? null : next.indexOf(songs[active]))
    setSongs(next)
  }
  async function add(value = url) {
    if (busy) return
    setMsg('')
    const id = trackId(value)
    if (!id) {
      setMsg(
        'Paste a Spotify track link, such as https://open.spotify.com/track/…',
      )
      return
    }
    if (songs.length >= 15 || songs.some((s) => s.spotifyTrackId === id)) {
      setMsg(
        songs.length >= 15
          ? 'Your mixtape holds up to 15 songs.'
          : 'This song is already on your mixtape.',
      )
      return
    }
    setBusy(true)
    onBusy(true)
    let meta = {}
    try {
      meta = await api('/tracks/' + id)
    } catch {
      setMsg('Track added. Spotify details are unavailable right now.')
    } finally {
      setBusy(false)
      onBusy(false)
    }
    append({ ...meta, spotifyTrackId: id })
    setUrl('')
  }
  function append(track, repeat = false) {
    if (songs.length >= 15) return
    if (
      !repeat &&
      songs.some((s) => s.spotifyTrackId === track.spotifyTrackId)
    ) {
      setMsg('This song is already on your mixtape.')
      return
    }
    const { spotifyTrackId, title = '', artist = '', albumArt = '' } = track
    setSongs([
      ...songs,
      {
        spotifyTrackId,
        spotifyUrl: 'https://open.spotify.com/track/' + spotifyTrackId,
        title,
        artist,
        albumArt,
        personalNote: '',
        ...(repeat ? { repeat: true } : {}),
      },
    ])
    setActive(songs.length)
  }
  function change(i, k, v) {
    setSongs(songs.map((s, j) => (j === i ? { ...s, [k]: v } : s)))
  }
  return (
    <fieldset className="songs-manager" disabled={busy}>
      <TrackSearch
        songs={songs}
        onAddLink={add}
        onAdd={(t) => {
          setMsg('')
          append(t)
        }}
      />
      <label className="field">
        <span>
          Spotify track link <small>{songs.length}/15 songs</small>
        </span>
        <div className="input-row">
          <input
            type="text"
            placeholder="https://open.spotify.com/track/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
          />
          <button
            className="button"
            type="button"
            disabled={busy || songs.length === 15}
            onClick={() => add()}
          >
            <Plus size={16} />
            {busy ? 'Adding…' : 'Add'}
          </button>
        </div>
      </label>
      {msg && (
        <p role="status" className="notice">
          {msg}
        </p>
      )}
      {!songs.length && (
        <div className="empty">
          <Disc3 />
          <h3>Your first track goes here.</h3>
          <p>Search for a song or paste a track link to start side A.</p>
        </div>
      )}
      <MixtapePlayer playback={playback} designType={designType} />
      {songs.map((s, i) => (
        <article
          className={'song-edit' + (i === dropTarget ? ' drop-target' : '')}
          data-song-index={i}
          key={i}
        >
          <div className="song-line">
            <span
              className="drag-handle"
              title="Drag to reorder"
              onPointerDown={(event) => {
                if (busy || !event.isPrimary || event.button !== 0) return
                event.preventDefault()
                drag.current = i
                event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerMove={(event) => {
                if (drag.current !== null) setDropTarget(targetAt(event))
              }}
              onPointerUp={endDrag}
              onLostPointerCapture={() => {
                drag.current = null
                setDropTarget(null)
              }}
              aria-hidden="true"
            >
              <GripVertical size={17} />
            </span>
            <ArtThumb song={s} />
            <button
              className="song-name"
              onClick={() => setActive(active === i ? null : i)}
              type="button"
            >
              <strong>{s.title || 'Track ' + (i + 1)}</strong>
              {s.artist && <small>{s.artist}</small>}
            </button>
            <div className="track-tools">
              {[
                [ArrowUp, 'Move up', () => move(i, i - 1), i === 0],
                [
                  ArrowDown,
                  'Move down',
                  () => move(i, i + 1),
                  i === songs.length - 1,
                ],
                [
                  Trash2,
                  'Remove song',
                  () => {
                    setSongs(songs.filter((_, j) => j !== i))
                    setActive(
                      active === i ? null : active > i ? active - 1 : active,
                    )
                  },
                  false,
                ],
              ].map(([Icon, t, fn, off]) => (
                <button
                  type="button"
                  aria-label={t + ' ' + (s.title || i + 1)}
                  key={t}
                  disabled={busy || off}
                  onClick={fn}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>
          <div className="song-links">
            <PlaySong song={s} index={i} onPlay={playback.playSong} />
            <button
              type="button"
              className="text-btn"
              onClick={() => setActive(active === i ? null : i)}
            >
              {active === i ? 'Close details' : 'Edit note & details'}
            </button>
          </div>
          {active !== i && s.personalNote && (
            <p className="song-note">{s.personalNote}</p>
          )}
          {active === i && (
            <div className="song-detail">
              <p>Song title, artist and personal note are optional.</p>
              <div className="pair">
                <Field
                  label="Song title"
                  maxLength={160}
                  value={s.title || ''}
                  onChange={(e) => change(i, 'title', e.target.value)}
                />
                <Field
                  label="Artist"
                  maxLength={160}
                  value={s.artist || ''}
                  onChange={(e) => change(i, 'artist', e.target.value)}
                />
              </div>
              <Field
                area
                label="Personal note"
                placeholder="I always think of you when this plays."
                maxLength={600}
                value={s.personalNote}
                onChange={(e) => change(i, 'personalNote', e.target.value)}
              />
              <button
                type="button"
                className="text-btn"
                disabled={songs.length >= 15}
                onClick={() => append(s, true)}
              >
                Add another copy of this track
              </button>
            </div>
          )}
        </article>
      ))}
    </fieldset>
  )
}
