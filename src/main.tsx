import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './transitions.css';
import { initTransitions } from './transitions';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

initTransitions();

// PWA: register the service worker in production so Vaziro can be
// installed on the home screen and opens fast (offline fallback page).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      /* install simply stays unavailable; the site works as before */
    });
  });
}
