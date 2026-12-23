/** react-draggable reads process.env in the browser; Vite does not provide `process` by default. */
const globalWithProcess = globalThis as unknown as {
  process?: { env: Record<string, string> };
};
if (!globalWithProcess.process) {
  globalWithProcess.process = {
    env: {
      NODE_ENV: import.meta.env.MODE,
      DRAGGABLE_DEBUG: '',
    },
  };
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/app/globals.css';
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
