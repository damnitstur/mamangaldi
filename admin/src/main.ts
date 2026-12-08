import './mock'
import './style.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ThemeProvider } from './context/ThemeProvider'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { queryClient } from './lib/queryClient'

// Auto-reload page when dynamic imports or lazy chunks fail to load (common during new deployments)
window.addEventListener('error', (e) => {
  const message = e.message || '';
  if (
    message.includes('dynamically imported module') ||
    message.includes('Loading chunk') ||
    (e.target && (e.target as HTMLElement).tagName === 'SCRIPT')
  ) {
    console.warn('Chunk load failed. Refreshing page to load latest version...');
    window.location.reload();
  }
}, true);

// Prevent FOUC: apply .dark class before React renders
// This runs synchronously before first paint
;(function () {
  try {
    const stored = localStorage.getItem('vp-theme')
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark =
      stored === 'dark' || (stored !== 'light' && prefersDark)
    if (isDark) document.documentElement.classList.add('dark')
  } catch {}
})()

ReactDOM.createRoot(document.getElementById('app')!).render(
  React.createElement(
    QueryClientProvider,
    { client: queryClient },
    React.createElement(ThemeProvider, null, React.createElement(App)),
    import.meta.env.DEV
      ? React.createElement(ReactQueryDevtools, { initialIsOpen: false, buttonPosition: 'bottom-left' })
      : null
  )
)
