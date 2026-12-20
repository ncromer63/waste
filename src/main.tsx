import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';
import './app/styles.css';
import { listenForInstall, registerServiceWorker } from './pwa/install.ts';

listenForInstall();
registerServiceWorker();

const root = document.getElementById('root');
if (!root) throw new Error('root elementi bulunamadi');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
