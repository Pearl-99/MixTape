import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/playfair-display/latin-500.css'
import '@fontsource/playfair-display/latin-500-italic.css'
import '@fontsource/caveat/latin-500.css'
import './style.css'
import './objects.css'
import './studio.css'
import './gift.css'

const root = document.getElementById('root')
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
// The static creation form uses the default design. Style-specific links
// initialize the form directly with the design selected by the visitor.
const customDesign =
  /^\/create\/?$/i.test(location.pathname) &&
  new URLSearchParams(location.search).has('style')
if (root.hasChildNodes() && !customDesign) hydrateRoot(root, app)
else createRoot(root).render(app)
