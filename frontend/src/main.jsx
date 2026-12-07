import React, { Component, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/playfair-display/latin-500.css'
import '@fontsource/playfair-display/latin-500-italic.css'
import '@fontsource/caveat/latin-500.css'
import { Header, Footer, Status } from './Layout'
import Landing from './Landing'
import { sample } from './data'
import './style.css'
import './objects.css'
import './studio.css'
import './gift.css'
const Wizard = lazy(() => import('./Wizard'))
const Access = lazy(() => import('./Access'))
const Success = lazy(() => import('./Success'))
const GiftOpening = lazy(() =>
  import('./Recipient').then((module) => ({ default: module.GiftOpening })),
)
class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="status">
        <h1>Something went quiet.</h1>
        <button className="button" onClick={() => location.reload()}>
          Try again
        </button>
      </main>
    ) : (
      this.props.children
    )
  }
}
function App() {
  return (
    <Boundary>
      <BrowserRouter>
        <MotionConfig reducedMotion="user">
          <div id="top" />
          <Header />
          <Suspense fallback={<Status back={false}>Loading Mixtape…</Status>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/create" element={<Wizard />} />
              <Route
                path="/sample"
                element={<GiftOpening data={sample} sample />}
              />
              <Route path="/edit/:token" element={<Access edit />} />
              <Route path="/m/:slug" element={<Access />} />
              <Route path="/success" element={<Success />} />
              <Route
                path="/deleted"
                element={<Status>Your mixtape has been deleted.</Status>}
              />
              <Route
                path="*"
                element={<Status>This page couldn’t be found.</Status>}
              />
            </Routes>
          </Suspense>
          <Footer />
        </MotionConfig>
      </BrowserRouter>
    </Boundary>
  )
}
createRoot(document.getElementById('root')).render(<App />)
