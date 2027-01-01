import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './admin.css'
import Admin from './pages/Admin.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Admin />
  </StrictMode>,
)
