import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)

// Home-screen (standalone) iPhone apps draw under the status bar. If the phone reports no
// safe area, reserve a typical status-bar height so the header stays tappable.
(function reserveStatusBar() {
  try {
    const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    if (!standalone) return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const inset = probe.getBoundingClientRect().height;
    probe.remove();
    if (inset < 20) document.documentElement.style.setProperty('--safe-top', '50px');
  } catch {
    /* ignore */
  }
})();
