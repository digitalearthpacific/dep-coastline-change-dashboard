import { Theme } from '@radix-ui/themes'
import { createRoot } from 'react-dom/client'
import '@radix-ui/themes/styles.css'
import 'ol/ol.css'
import '../styles/index.scss'
import { CarbonDashboard } from './CarbonDashboard'

createRoot(document.getElementById('root')!).render(
  <Theme accentColor='blue'>
    <CarbonDashboard />
  </Theme>,
)
