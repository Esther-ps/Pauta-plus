import { PAUTA_DAILY_TAGLINE } from '../brand/brand-content.js';
import { PautaMark } from '../brand/PautaMark.js';

/** Pantalla de inicialización: isotipo, logotipo y frase sobre el lienzo. Reutilizable en iOS. */
export function AppStartupScreen() {
  return (
    <main className="min-h-dvh bg-base-200 flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <PautaMark alt="" className="h-24 w-24" />
        <header className="pauta-screen-header">
          <h1 className="pauta-text-screen-title">
            pauta<span className="text-primary">+</span>
          </h1>
        </header>
        <p className="pauta-text-canvas">{PAUTA_DAILY_TAGLINE}</p>
      </div>
    </main>
  );
}
