import React, { Component, lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { pageFor, headMarkup } from '../../shared/seo.mjs'
import { MotionConfig } from 'framer-motion'
import { Header, Footer, Status } from './Layout'
import Landing from './Landing'
import { sample } from './data'
const LazyWizard = lazy(() => import('./Wizard'))
const Access = lazy(() => import('./Access'))
const Success = lazy(() => import('./Success'))
const LazyGiftOpening = lazy(() =>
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
function PageHead() {
  const { pathname } = useLocation()
  React.useLayoutEffect(() => {
    const template = document.createElement('template')
    template.innerHTML = headMarkup(pageFor(pathname))
    document.head
      .querySelectorAll('[data-mixtape-seo]')
      .forEach((node) => node.remove())
    document.head.append(template.content)
  }, [pathname])
  return null
}
export default function App({
  Wizard = LazyWizard,
  GiftOpening = LazyGiftOpening,
}) {
  return (
    <Boundary>
      <PageHead />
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
    </Boundary>
  )
}
