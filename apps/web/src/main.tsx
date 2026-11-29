import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App.tsx';
import { runtime } from './lib/runtime.ts';
import './styles.css';

// Central updates: a new build is downloaded in the background and activated by the runtime
// only when the workstation is idle (no pending sync, no open order/payment).
const updateSW = registerSW({
  onNeedRefresh() {
    runtime.setUpdateHandler(() => void updateSW(true));
  },
});

void runtime.start().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
