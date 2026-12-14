import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerSW({ immediate: true });

try {
  void navigator.storage?.persist?.();
} catch {
  /* sem suporte: os dados continuam guardados, só sem garantia extra */
}
