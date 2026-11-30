import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Dev only: ccSeedDemoAlumni() / ccSeedStandoutAlumni() / ccClearDemoAlumni() in the console.
if (import.meta.env.DEV) {
  import('./utils/demoAlumni.js').then(({ seedDemoAlumni, seedStandoutAlumni, clearDemoAlumni }) => {
    window.ccSeedDemoAlumni = seedDemoAlumni
    window.ccSeedStandoutAlumni = seedStandoutAlumni
    window.ccClearDemoAlumni = clearDemoAlumni
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
