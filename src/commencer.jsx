import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Commencer from './pages/Commencer.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Commencer />
  </StrictMode>,
)
