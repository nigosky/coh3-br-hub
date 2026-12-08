import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { DataProvider } from './context/DataContext';
import { DrawerProvider } from './context/DrawerContext';
import { PrefsProvider } from './context/PrefsContext';
import './index.css';

registerSW({ immediate: true });

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Elemento #root não encontrado.');
}

createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter>
      <DataProvider>
        <PrefsProvider>
          <DrawerProvider>
            <App />
          </DrawerProvider>
        </PrefsProvider>
      </DataProvider>
    </BrowserRouter>
  </StrictMode>,
);
