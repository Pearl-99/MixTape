import { Link } from 'react-router-dom'
import {
  CassetteTape,
  Heart,
  LockKeyhole,
  Music2,
  Sparkles,
  Play,
  PenLine,
  Mail,
  Gift,
} from 'lucide-react'
import { motion } from 'framer-motion'
import ObjectArt from './ObjectArt'
import { styles, sample } from './data'
const steps = [
  [
    'Choose your songs',
    'Gather the tracks that bring your person to mind.',
    CassetteTape,
  ],
  [
    'Make it personal',
    'Add little notes, a cover, and your own touch.',
    PenLine,
  ],
  ['Send your gift', 'Share one link and let them unwrap the music.', Mail],
]
export default function Landing() {
  return (
    <main id="main">
      <section className="hero">
        <div className="shell hero-grid">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="eyebrow">
              <span /> A DIGITAL MUSIC GIFT
            </div>
            <h1>
              A little collection
              <br className="desktop-break" /> of songs,{' '}
              <em>
                made just
                <br className="desktop-break" /> for someone.
              </em>
            </h1>
            <p>
              Turn your favorite songs into a little digital gift. Add memories,
              write little notes, and send someone a mixtape they'll want to
              keep.
            </p>
            <div className="hero-buttons">
              <Link className="button" to="/create">
                <CassetteTape size={19} />
                Create Your Mixtape
              </Link>
              <a className="button secondary" href="#how">
                <Play size={14} />
                See How It Works
              </a>
            </div>
            <div className="hero-foot">
              <Heart size={14} /> No account needed <b>·</b> Made to be shared
            </div>
          </motion.div>
          <div className="hero-art">
            <img
              fetchPriority="high"
              src="/art/mixtape-hero.webp"
              srcSet="/art/mixtape-hero-640.webp 640w, /art/mixtape-hero.webp 1254w"
              sizes="(max-width: 720px) min(96vw, 410px), (max-width: 1360px) 46vw, 630px"
              width="1254"
              height="1254"
              alt="A handmade pink cassette, iridescent CD, ribbon-wrapped present and a taped sunset photograph"
            />
            <span className="scribble" aria-hidden="true">
              <svg viewBox="0 0 62 32" aria-hidden="true">
                <path d="M58 27Q14 30 9 4m0 0-4 10M9 4l12 4" />
              </svg>{' '}
              a little something for you
            </span>
          </div>
        </div>
      </section>
      <section className="section shell steps-section" id="how">
        <div className="section-heading">
          <div className="eyebrow centered">
            <span /> THE PROCESS <span />
          </div>
          <h2>
            How it works<span className="accent">.</span>
          </h2>
        </div>
        <div className="steps-grid">
          {steps.map(([title, desc, Icon], i) => (
            <article className={'step-card step-' + i} key={title}>
              <div className="step-art">
                <Icon size={47} strokeWidth={1.45} />
                <Heart className="doodle" size={15} />
              </div>
              <div>
                <small>STEP 0{i + 1}</small>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section id="styles" className="styles-section section">
        <div className="shell">
          <div className="section-heading">
            <div className="eyebrow centered">
              <span /> THE COLLECTION <span />
            </div>
            <h2>
              Choose your mixtape style<span className="accent">.</span>
            </h2>
          </div>
          <div className="style-grid">
            {styles.map((s, i) => (
              <Link
                key={s.id}
                className={'style-card tint-' + i}
                to={'/create?style=' + s.id}
              >
                <ObjectArt
                  compact
                  data={{
                    designType: s.id,
                    title: 'For you',
                    decoration: 'hearts',
                    theme: [
                      'Lavender Dreams',
                      'Soft Pink',
                      'Vintage Romance',
                      'Cherry Red',
                    ][i],
                  }}
                />
                <h3>{s.name}</h3>
                <p>{s.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section id="preview" className="section shell sample-section">
        <div className="sample-art">
          <ObjectArt data={sample} />
          <span className="sample-note">side A · for Jamie ♡</span>
        </div>
        <div>
          <div className="eyebrow">
            <span /> A FINISHED MIXTAPE
          </div>
          <h2>A gift you can open.</h2>
          <p>
            Step into Jamie’s mixtape and hear the songs behind the little
            notes.
          </p>
          <Link to="/sample" className="button secondary">
            <Gift size={17} />
            Open sample mixtape
          </Link>
        </div>
      </section>
      <section className="features shell">
        {[
          [Music2, 'Listen on Spotify'],
          [Heart, 'A note for every song'],
          [LockKeyhole, 'Optional password protection'],
        ].map(([Icon, t]) => (
          <div key={t}>
            <Icon size={20} />
            {t}
          </div>
        ))}
      </section>
      <section className="final-cta">
        <Sparkles size={26} />
        <h2>Make someone a mixtape.</h2>
        <Link className="button" to="/create">
          <CassetteTape size={18} />
          Create Your Mixtape
        </Link>
      </section>
    </main>
  )
}
