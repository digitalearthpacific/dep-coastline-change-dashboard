import { Theme } from '@radix-ui/themes'
import { BrowserRouter } from 'react-router-dom'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import '@radix-ui/themes/styles.css'
import './styles/index.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={new URL(import.meta.env.BASE_URL, window.location.href).pathname}>
      <Theme accentColor='blue'>
        <App />
      </Theme>
    </BrowserRouter>
  </StrictMode>,
)
