import { useEffect, useState } from 'react'
import { trackURL } from './data'

export const formats = {
  cd: 'CD',
  cassette: 'cassette',
  vinyl: 'record',
  gift: 'song collection',
}

export function usePlayback(songs, autoPlay = false) {
  const order = songs.map(trackURL).join('|')
  function selection(index) {
    const tracks = songs.flatMap((song, i) => {
      const url = trackURL(song)
      if (!url || (index !== undefined && index !== i)) return []
      return [
        {
          uri: 'spotify:track:' + url.split('/').pop(),
          label: song.title || 'Track ' + (i + 1),
        },
      ]
    })
    return tracks.length ? { tracks, order, single: index !== undefined } : null
  }
  const [session, setSession] = useState(() => (autoPlay ? selection() : null))
  // A change to the lineup invalidates a studio preview. Editing a dedication
  // or title keeps the current listening session uninterrupted.
  useEffect(() => {
    setSession((current) =>
      current && current.order !== order ? null : current,
    )
  }, [order])
  return {
    session: session?.order === order ? session : null,
    available: songs.some(trackURL),
    playAll: () => setSession(selection()),
    playSong: (index) => setSession(selection(index)),
    retry: () => setSession((current) => current && { ...current }),
  }
}
