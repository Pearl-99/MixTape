import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CassetteTape, Plus, Menu, X, Heart } from 'lucide-react'
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Mixtape home">
      <CassetteTape className="brand-tape" size={39} strokeWidth={1.65} />
      Mixtape<span className="brand-dot">.</span>
    </Link>
  )
}
export function Header() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
    if (loc.hash) {
      requestAnimationFrame(() =>
        document.getElementById(loc.hash.slice(1))?.scrollIntoView(),
      )
    } else window.scrollTo(0, 0)
  }, [loc.pathname, loc.hash])
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <div className="shell navbar">
          <Brand />
          <nav
            id="main-navigation"
            className={open ? 'navlinks shown' : 'navlinks'}
            aria-label="Main navigation"
          >
            {[
              ['How it works', 'how'],
              ['Mixtape styles', 'styles'],
              ['Preview', 'preview'],
            ].map(([text, id]) => (
              <Link key={id} to={'/#' + id} onClick={() => setOpen(false)}>
                {text}
              </Link>
            ))}
          </nav>
          <div className="nav-actions">
            <Link
              className="button small"
              to="/create"
              aria-label="Create a mixtape"
            >
              <Plus size={16} />
              <span>
                Create<span className="nav-create-detail"> a mixtape</span>
              </span>
            </Link>
            <button
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              aria-controls="main-navigation"
              aria-expanded={open}
              className="menu iconbtn"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
export function Footer() {
  return (
    <footer>
      <div className="shell footer">
        <Brand />
        <span>Music, made personal.</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  )
}
export function Status({ children, back = true }) {
  return (
    <main id="main" className="shell status">
      <Heart size={32} />
      <h1>{children}</h1>
      {back && (
        <Link className="button" to="/">
          Back to Mixtape
        </Link>
      )}
    </main>
  )
}
