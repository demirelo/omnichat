import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { loadSettings } from './services/legacySettings'

const root = ReactDOM.createRoot(document.getElementById('root')!)

loadSettings(window.omnichat, window.localStorage)
  .catch((error: unknown) => {
    console.error('Failed to load settings', error)
    return { userName: '', hasGeminiKey: false }
  })
  .then((settings) => {
    root.render(
      <React.StrictMode>
        <App initialSettings={settings} />
      </React.StrictMode>,
    )
  })
