import sampleGift from '../../shared/sample.json' with {type:'json'}
export const styles = [
  {
    id: 'cd',
    name: 'Classic CD',
    description: 'A jewel case full of memories.',
  },
  {
    id: 'cassette',
    name: 'Cassette Tape',
    description: 'A handwritten, side-A kind of love.',
  },
  {
    id: 'vinyl',
    name: 'Vinyl Record',
    description: 'For the songs worth a slow spin.',
  },
  {
    id: 'gift',
    name: 'Wrapped Gift Box',
    description: 'A little surprise, tied with a bow.',
  },
]
export const palettes = {
  'Vintage Romance': ['#a74c5e', '#f3d7c8'],
  'Cherry Red': ['#af2639', '#f6cad1'],
  'Soft Pink': ['#ad527a', '#f5dbe6'],
  'Lavender Dreams': ['#755289', '#ded6ed'],
  'Midnight Blue': ['#35486b', '#cbd5e5'],
  'Warm Memories': ['#975128', '#efd1aa'],
}
export const blank = {
  title: '',
  recipientName: '',
  senderName: '',
  introMessage: '',
  coverImage: '',
  songs: [],
  designType: 'cassette',
  theme: 'Vintage Romance',
  decoration: 'hearts',
  isPasswordProtected: false,
}
export const sample=sampleGift
export function trackId(value) {
  try {
    const direct = value.trim().match(/^(?:spotify:track:)?([a-zA-Z0-9]{22})$/)
    if (direct) return direct[1]
    const url = new URL(value.trim())
    return url.protocol === 'https:' &&
      url.host === 'open.spotify.com' &&
      !url.username &&
      !url.password
      ? url.pathname.match(
          /^\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]{22})\/?$/,
        )?.[1]
      : null
  } catch {
    return null
  }
}

export function trackURL(song) {
  const id = trackId(song.spotifyTrackId || song.spotifyUrl || '')
  return id ? 'https://open.spotify.com/track/' + id : null
}
