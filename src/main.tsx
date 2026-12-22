import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'
import './styles/explore.css'
import './styles/map-actions.css'
import './styles/pro.css'
import './styles/export.css'
import './styles/pwa.css'
import App from './app/App.tsx'
import { registerServiceWorker } from './pwa/serviceWorker'

registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
