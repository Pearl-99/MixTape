import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Gift, Heart, MailOpen, RotateCcw } from 'lucide-react'
import { formats } from './usePlayback'
import ObjectArt from './ObjectArt'
import { Collection } from './Preview'
import { palettes } from './data'
const actions = {
  cd: 'Open the jewel case',
  cassette: 'Turn the tape',
  vinyl: 'Slide out the record',
  gift: 'Open your gift',
}
export function GiftOpening({ data, sample = false }) {
  const [phase, setPhase] = useState('closed'),
    timer = useRef(null),
    heading = useRef(null)
  const reduced = useReducedMotion()
  const [playOnOpen, setPlayOnOpen] = useState(false)
  const format = formats[data.designType] || 'collection'
  const colors = palettes[data.theme] || palettes['Vintage Romance']
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (phase === 'open') heading.current?.focus({ preventScroll: true })
  }, [phase])
  function reveal() {
    clearTimeout(timer.current)
    setPhase('open')
  }
  function begin() {
    if (phase !== 'closed') return
    setPlayOnOpen(true)
    setPhase('opening')
    timer.current = setTimeout(reveal, reduced ? 30 : 1100)
  }
  return (
    <main
      id="main"
      className="recipient-shell"
      style={{ '--gift-ink': colors[0], '--gift-paper': colors[1] }}
    >
      <div className="gift-context">
        {sample && <span>Sample mixtape</span>}
      </div>
      {phase !== 'open' ? (
        <motion.section
          className="recipient-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="card-post">
            <span>FOR {data.recipientName}</span>
            <div className="postage" aria-hidden="true">
              <Heart size={22} />
            </div>
          </div>
          <h1>Someone made something special for you.</h1>
          <button
            className="opening-object"
            aria-label={actions[data.designType]}
            onClick={begin}
            disabled={phase === 'opening'}
          >
            <ObjectArt data={data} opened={phase === 'opening'} />
          </button>
          <p className="handline">With love, {data.senderName}</p>
          {data.songs.length > 0 && (
            <small className="opening-notice">
              Opening starts the music in Spotify’s player and loads its
              cookies.{' '}
              <a
                href="https://www.spotify.com/legal/privacy-policy/"
                rel="noreferrer"
                target="_blank"
              >
                Privacy policy
              </a>
            </small>
          )}
          <div className="opening-controls">
            <button
              className="button"
              disabled={phase === 'opening'}
              onClick={begin}
            >
              <Gift size={17} />
              {phase === 'opening' ? 'Opening…' : actions[data.designType]}
            </button>
            <button className="text-btn" onClick={reveal}>
              Skip opening
            </button>
          </div>
        </motion.section>
      ) : (
        <motion.section
          className="open-collection"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="sr-only" tabIndex={-1} ref={heading}>
            Your {format} is open
          </h1>
          <div className="eyebrow centered">
            <MailOpen size={16} /> YOUR {format.toUpperCase()}
          </div>
          <Collection data={data} opened autoPlay={playOnOpen} />
          <div className="gift-end">
            <button
              className="text-btn"
              onClick={() => {
                setPhase('closed')
                setPlayOnOpen(false)
                window.scrollTo(0, 0)
              }}
            >
              <RotateCcw size={14} />
              Wrap it again
            </button>
            {sample && (
              <Link className="button" to="/create">
                Make your own mixtape
              </Link>
            )}
          </div>
        </motion.section>
      )}
    </main>
  )
}
