// The SDK and its generated widget live in a dedicated player document.
// Give Spotify only the selected track URI.
export function mountSpotifyPlayer(container, signal) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.title = 'Spotify music player'
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'
    frame.height = '152'
    frame.referrerPolicy = 'no-referrer'
    frame.src = '/api/spotify/player'
    const timeout = setTimeout(fail, 18000)
    function fail() {
      clearTimeout(timeout)
      frame.remove()
      reject(new Error('Spotify’s player could not load.'))
    }
    signal.addEventListener('abort', fail, { once: true })
    frame.onload = () => {
      const doc = frame.contentDocument
      const node = doc?.getElementById('spotify-player')
      if (!node) return fail()
      const script = doc.createElement('script')
      frame.contentWindow.onSpotifyIframeApiReady = (api) => {
        clearTimeout(timeout)
        if (!signal.aborted) resolve({ api, node })
      }
      script.onerror = fail
      script.src = 'https://open.spotify.com/embed/iframe-api/v1'
      doc.head.append(script)
    }
    container.replaceChildren(frame)
  })
}
