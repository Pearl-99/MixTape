import { useEffect, useRef, useState } from 'react'
import { Play, SkipForward } from 'lucide-react'
import { formats } from './usePlayback'
import { mountSpotifyPlayer } from './spotifyEmbed'

export default function MixtapePlayer({ playback, designType }) {
  const { session, available, playAll, retry } = playback
  const format = formats[designType] || 'collection'
  const queue = session?.tracks
  const [index, select] = useState(0)
  const [status, setStatus] = useState('idle')
  const host = useRef(null)
  const advance = useRef(null)

  useEffect(() => {
    if (!session) {
      setStatus('idle')
      return
    }
    let live = true,
      controller,
      timer,
      current = 0,
      lastPosition = 0,
      finished = false
    const container = host.current
    const abort = new AbortController()
    select(0)
    function awaitingPlayback() {
      clearTimeout(timer)
      setStatus('loading')
      timer = setTimeout(() => {
        if (live) setStatus('waiting')
      }, 8000)
    }
    function next() {
      if (!live || finished || !controller) return
      if (current + 1 >= queue.length) {
        clearTimeout(timer)
        finished = true
        controller.destroy()
        controller = null
        advance.current = null
        abort.abort()
        setStatus('ended')
        return
      }
      const previous = queue[current++].uri
      select(current)
      lastPosition = 0
      awaitingPlayback()
      if (previous === queue[current].uri) controller.restart()
      else controller.loadEntity(queue[current].uri)
      controller.play()
    }
    awaitingPlayback()
    mountSpotifyPlayer(container, abort.signal)
      .then(({ api, node }) => {
        if (!live) return
        api.createController(
          node,
          { uri: queue[0].uri, width: '100%', height: 152 },
          (player) => {
            if (!live) {
              player.destroy()
              return
            }
            controller = player
            advance.current = next
            player.addListener('ready', () => {
              if (live && !finished) player.play()
            })
            player.addListener('playback_update', ({ data }) => {
              if (
                !live ||
                finished ||
                !data ||
                data.isBuffering ||
                (data.playingURI && data.playingURI !== queue[current].uri)
              )
                return
              const { position, duration, isPaused } = data
              // Some players reset the playhead at the end. A pause in the middle
              // of a track must leave the same song selected.
              if (
                lastPosition > 0 &&
                duration > 0 &&
                (position >= duration ||
                  (isPaused &&
                    position === 0 &&
                    lastPosition >= duration - 1000))
              ) {
                next()
              } else if (!isPaused || position > 0) {
                clearTimeout(timer)
                lastPosition = position
                setStatus(isPaused ? 'paused' : 'playing')
              }
            })
          },
        )
      })
      .catch(() => {
        if (live) {
          clearTimeout(timer)
          setStatus('failed')
        }
      })
    return () => {
      live = false
      clearTimeout(timer)
      advance.current = null
      controller?.destroy()
      abort.abort()
      container.replaceChildren()
    }
  }, [session, queue])

  if (!available) return null
  const restartable = ['idle', 'ended', 'failed'].includes(status)
  const showMain = !session || session.single || status === 'ended'
  const label = queue?.[index]?.label || queue?.[0]?.label
  const description = session?.single
    ? label
    : index + 1 + ' of ' + (queue?.length || 0) + ' · ' + label
  const messages = {
    idle: session
      ? 'Loading player…'
      : 'Play every song in order or choose one below.',
    loading: 'Loading · ' + description,
    waiting: 'Ready to play · ' + description,
    playing:
      'Playing ' + (session?.single ? 'song' : format) + ' · ' + description,
    paused: 'Paused · ' + description,
    ended: session?.single ? 'End of the song.' : 'End of the ' + format + '.',
    failed: 'Spotify’s player couldn’t load. Check your connection and retry.',
  }
  return (
    <section className="mixtape-player" aria-label={format + ' player'}>
      {showMain && (
        <button type="button" className="button" onClick={playAll}>
          <Play size={16} />
          {status === 'ended' && !session?.single ? 'Replay ' : 'Play '}
          {format}
        </button>
      )}
      {status === 'failed' && session && (
        <button type="button" className="text-btn" onClick={retry}>
          Retry player
        </button>
      )}
      {session && <div ref={host} className="player-host" />}
      <p role={session ? 'status' : undefined}>{messages[status]}</p>
      {status === 'waiting' && (
        <p>
          If playback hasn’t started, press Play inside Spotify’s player. If the
          player is unavailable, choose another song or try again later.
        </p>
      )}
      {session && !restartable && index + 1 < queue.length && (
        <button
          type="button"
          className="text-btn"
          disabled={!advance.current}
          onClick={() => advance.current?.()}
        >
          <SkipForward size={15} /> Next song
        </button>
      )}
      <small>
        Playing loads Spotify’s player and cookies.{' '}
        <a
          href="https://www.spotify.com/legal/privacy-policy/"
          target="_blank"
          rel="noreferrer"
        >
          Spotify privacy policy
        </a>
      </small>
    </section>
  )
}
