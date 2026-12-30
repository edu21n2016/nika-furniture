import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { CrashGuard } from './components/CrashGuard'
import { SiteProvider } from './hooks/useSite'
import { LanguageProvider } from './i18n'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element #root not found in index.html')

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <SiteProvider>
          <CrashGuard>
            <App />
          </CrashGuard>
        </SiteProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
)
