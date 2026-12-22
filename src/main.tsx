import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createAppRootProps, openAppPersistence } from './app-bootstrap.js';
import type { AppRootProps } from './presentation/app/AppRoot.js';
import { AppRoot } from './presentation/app/AppRoot.js';
import './index.css';

function BootstrapGate() {
  const [props, setProps] = useState<AppRootProps | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const persistence = await openAppPersistence();
        if (active) setProps(createAppRootProps(persistence));
      } catch (error: unknown) {
        const detail = error instanceof Error ? error.message : 'unknown error';
        console.error('Failed to open local database:', detail);
        if (active) setFailed(true);
      }
    })();
    return () => { active = false; };
  }, []);

  if (failed) {
    return (
      <main className="min-h-dvh bg-base-200 flex items-center justify-center p-6">
        <p className="text-error text-center" role="alert">
          No se pudo abrir el almacén local. Recarga la página o prueba en el emulador Android.
        </p>
      </main>
    );
  }

  if (!props) {
    return (
      <main className="min-h-dvh bg-base-200 flex items-center justify-center p-6">
        <p className="text-base-content/80">Cargando…</p>
      </main>
    );
  }

  return <AppRoot {...props} />;
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <BootstrapGate />
    </StrictMode>,
  );
}
