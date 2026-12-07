import { Disc3, Play } from 'lucide-react'
import { trackURL } from './data'
export { trackURL } from './data'
export function ArtThumb({ song }) {
  return (
    <span className="thumb">
      <Disc3 size={22} />
      {song.albumArt && (
        <img
          loading="lazy"
          src={song.albumArt}
          alt=""
          onError={(e) => {
            e.currentTarget.hidden = true
          }}
        />
      )}
    </span>
  )
}
export function SpotifyMark({ light = false }) {
  return (
    <img
      className="spotify-mark"
      src={'/art/spotify-' + (light ? 'white' : 'black') + '.svg'}
      width="21"
      height="21"
      alt=""
      aria-hidden="true"
    />
  )
}
export function PlaySong({ song, index, onPlay }) {
  return (
    <button
      type="button"
      className="text-btn single-play"
      disabled={!trackURL(song)}
      aria-label={'Play only ' + (song.title || 'track ' + (index + 1))}
      onClick={() => onPlay(index)}
    >
      <Play size={15} aria-hidden="true" /> Play song
    </button>
  )
}
