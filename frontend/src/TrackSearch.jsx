import { useEffect, useState } from 'react'
import { Plus, Check } from 'lucide-react'
import { api } from './api'
import { ArtThumb, SpotifyMark } from './SpotifyTrack'
import { sample, trackId } from './data'
export default function TrackSearch({ songs, onAdd, onAddLink }) {
  const [input, setInput] = useState(''),
    [result, setResult] = useState({}),
    [retry, setRetry] = useState(0)
  const q = input.trim()
  const id = trackId(q)
  const [catalog, setCatalog] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    api('/spotify/capabilities', { signal: controller.signal })
      .then((r) => {
        if (!controller.signal.aborted) setCatalog(r.catalog)
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalog(true)
      })
    return () => controller.abort()
  }, [])
  useEffect(() => {
    if (!catalog || id || q.length < 2) {
      setResult({})
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const tracks = await api('/spotify/search?q=' + encodeURIComponent(q), {
          signal: controller.signal,
        })
        if (!controller.signal.aborted) setResult({ q, tracks })
      } catch (e) {
        if (!controller.signal.aborted) setResult({ q, error: e.message })
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [q, retry, catalog, id])
  const local = catalog === false
  const tracks = local
    ? sample.songs.filter((s) =>
        q
          .toLowerCase()
          .split(/\s+/)
          .every((word) =>
            (s.title + ' ' + s.artist).toLowerCase().includes(word),
          ),
      )
    : result.tracks
  return (
    <div className="track-search">
      <label className="field">
        <span>
          {local
            ? 'Find a sample song or paste a Spotify link'
            : 'Find a song on Spotify'}
        </span>
        <input
          type="search"
          placeholder="Search songs or artists..."
          maxLength={120}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </label>
      {local && (
        <p>
          Full catalog search needs a connected Spotify Developer app. Try
          Yellow, Dreams or Despacito, or paste any Spotify track link.
        </p>
      )}
      {id ? (
        <button
          type="button"
          className="button secondary small"
          disabled={
            songs.length >= 15 || songs.some((s) => s.spotifyTrackId === id)
          }
          onClick={() => onAddLink(q)}
        >
          {songs.some((s) => s.spotifyTrackId === id)
            ? 'Added'
            : 'Add linked song'}
        </button>
      ) : (
        q.length >= 2 &&
        (!local && result.q !== q ? (
          <p role="status">Searching Spotify…</p>
        ) : result.error ? (
          <div className="notice">
            <p role="status">{result.error}</p>
            <a
              className="text-btn"
              target="_blank"
              rel="noreferrer"
              href={'https://open.spotify.com/search/' + encodeURIComponent(q)}
            >
              Search on Spotify ↗
            </a>{' '}
            ·{' '}
            <button
              className="text-btn"
              type="button"
              onClick={() => {
                setResult({})
                setRetry((n) => n + 1)
              }}
            >
              Try again
            </button>
          </div>
        ) : !tracks?.length ? (
          <p role="status">
            {local
              ? 'No matching sample songs. Paste a Spotify track link to add this song.'
              : 'No tracks found. Try another title or artist.'}
          </p>
        ) : (
          <ul
            aria-label={
              local ? 'Sample song matches' : 'Spotify search results'
            }
          >
            {tracks.map((t) => {
              const added = songs.some(
                (s) => s.spotifyTrackId === t.spotifyTrackId,
              )
              return (
                <li key={t.spotifyTrackId}>
                  <a
                    className="catalog-link"
                    href={t.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ArtThumb song={t} />
                    <span className="song-name">
                      <strong>{t.title || 'Open track'}</strong>
                      <small>
                        {[t.artist, t.album].filter(Boolean).join(' · ')}
                      </small>
                    </span>
                    <SpotifyMark />
                  </a>
                  <button
                    className="button secondary small"
                    type="button"
                    disabled={added || songs.length >= 15}
                    onClick={() => onAdd(t)}
                  >
                    {added ? <Check size={14} /> : <Plus size={14} />}{' '}
                    {added ? 'Added' : 'Add Song'}
                  </button>
                </li>
              )
            })}
          </ul>
        ))
      )}
    </div>
  )
}
