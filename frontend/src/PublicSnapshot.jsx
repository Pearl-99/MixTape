import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import Wizard from './Wizard'
import { GiftOpening } from './Recipient'

// Only these public, data-independent screens render at build time.
export function snapshot(path) {
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <App Wizard={Wizard} GiftOpening={GiftOpening} />
    </MemoryRouter>,
  )
}
