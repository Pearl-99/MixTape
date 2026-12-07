import { Heart } from 'lucide-react'
import ObjectArt from './ObjectArt'
import { ArtThumb, PlaySong, trackURL } from './SpotifyTrack'
import MixtapePlayer from './MixtapePlayer'
import { usePlayback } from './usePlayback'
export function Sleeve({ data, opened = false }) {
  return (
    <div className="sleeve">
      <ObjectArt data={data} opened={opened} />
      <div className="sleeve-caption">
        <span>FOR {data.recipientName || 'SOMEONE SPECIAL'}</span>
        <h2>{data.title || 'Your mixtape title'}</h2>
        <p>
          From {data.senderName || 'you'} <Heart size={14} />
        </p>
      </div>
    </div>
  )
}
function TrackRow({ song: s, index: i, featured = false, onPlay }) {
  const href = trackURL(s)
  return (
    <article className={'listen-track' + (featured ? ' first-listen' : '')}>
      {href ? (
        <div className="listen-row">
          <span className="position">{String(i + 1).padStart(2, '0')}</span>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={
              'Spotify credits for ' + (s.title || 'track ' + (i + 1))
            }
          >
            <ArtThumb song={s} />
          </a>
          <span className="song-name">
            <strong>{s.title || 'Track ' + (i + 1)}</strong>
            {s.artist && <small>{s.artist}</small>}
          </span>
          <PlaySong song={s} index={i} onPlay={onPlay} />
        </div>
      ) : (
        <p className="listen-row">
          {s.title || 'Track ' + (i + 1)} · Track link unavailable
        </p>
      )}
      {s.personalNote && <p className="song-note">“{s.personalNote}”</p>}
    </article>
  )
}
function Dedication({ data }) {
  return (
    <>
      {data.introMessage && <blockquote>{data.introMessage}</blockquote>}
      {data.coverImage && (
        <figure className="cover-print">
          <img
            src={data.coverImage}
            alt={'Cover photograph for ' + data.title}
          />
        </figure>
      )}
    </>
  )
}
export function Collection({ data, opened = false, autoPlay = false }) {
  const playback = usePlayback(data.songs, autoPlay)
  const first = data.songs.findIndex(trackURL)
  return (
    <section className="collection">
      <Sleeve data={data} opened={opened} />
      <MixtapePlayer playback={playback} designType={data.designType} />
      <div className="track-heading">
        <h3>The song collection</h3>
        <span>
          {data.songs.length} {data.songs.length === 1 ? 'track' : 'tracks'}
        </span>
      </div>
      {!data.songs.length && (
        <>
          <Dedication data={data} />
          <p>This gift has no tracks.</p>
        </>
      )}
      {data.songs.map((s, i) => (
        <div key={i}>
          <TrackRow
            song={s}
            index={i}
            featured={i === first}
            onPlay={playback.playSong}
          />
          {i === Math.max(0, first) && (
            <>
              <Dedication data={data} />
            </>
          )}
        </div>
      ))}
    </section>
  )
}
