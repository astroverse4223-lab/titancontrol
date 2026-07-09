import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from '@/app/App'
import { ToastHost } from '@/components/layout/ToastHost'
import { useAuthStore } from '@/stores/auth-store'
// Side-effect import: applies the persisted theme before first paint.
import '@/stores/theme-store'
import '@/styles/index.css'

const container = document.getElementById('root')
if (!container) throw new Error('Root element #root not found')

// Restore any existing session before the app renders its routes.
void useAuthStore.getState().bootstrap()

createRoot(container).render(
  <StrictMode>
    {/* HashRouter: the packaged app is served from file://, where path-based
        routing would 404 on reload. */}
    <HashRouter>
      <App />
      <ToastHost />
    </HashRouter>
  </StrictMode>
)
