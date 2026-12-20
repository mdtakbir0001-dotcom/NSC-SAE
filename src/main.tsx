import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {initPWAInstallListeners} from './hooks/usePWAInstall';
import './index.css';

// Capture `beforeinstallprompt` immediately so Chrome's install event is never missed.
initPWAInstallListeners();

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        registration.update().catch(() => {
          // Ignore transient offline update check errors.
        });
      }
    },
    onRegisterError(error) {
      console.error('Service worker registration failed:', error);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
