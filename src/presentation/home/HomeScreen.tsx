import {
  APP_NAME,
  APP_TAGLINE,
  OPEN_PRODUCTS_LABEL,
  OPEN_VADEMECUM_LABEL,
  OPEN_SCHEDULES_LABEL,
  OPEN_SETTINGS_LABEL,
} from './home-content.js';

type HomeScreenProps = {
  onOpenProducts?: () => void;
  onOpenVademecum?: () => void;
  onOpenIntakes?: () => void;
  onOpenSchedules?: () => void;
  onOpenSettings?: () => void;
};

export function HomeScreen({
  onOpenProducts,
  onOpenVademecum,
  onOpenIntakes,
  onOpenSchedules,
  onOpenSettings,
}: HomeScreenProps) {
  const hasNavigation =
    onOpenProducts !== undefined ||
    onOpenVademecum !== undefined ||
    onOpenIntakes !== undefined ||
    onOpenSchedules !== undefined ||
    onOpenSettings !== undefined;

  return (
    <main className="min-h-full bg-base-200 px-4 py-8">
      <article className="mx-auto flex w-full max-w-md flex-col gap-6">
        <header className="space-y-1 text-center">
          <h1 className="text-2xl font-bold text-primary">{APP_NAME}</h1>
          <p className="text-base text-base-content/80">{APP_TAGLINE}</p>
        </header>

        <div className="card bg-base-100 shadow-md">
          <div className="card-body gap-4">
            {hasNavigation ? (
              <section className="flex w-full flex-col gap-3">
                {onOpenProducts ? (
                  <button type="button" className="btn btn-primary w-full" onClick={onOpenProducts}>
                    {OPEN_PRODUCTS_LABEL}
                  </button>
                ) : null}
                {onOpenVademecum ? (
                  <button type="button" className="btn btn-outline btn-secondary w-full" onClick={onOpenVademecum}>
                    {OPEN_VADEMECUM_LABEL}
                  </button>
                ) : null}
                {onOpenIntakes ? (
                  <button type="button" className="btn btn-outline btn-secondary w-full" onClick={onOpenIntakes}>
                    Panel e historial
                  </button>
                ) : null}
                {onOpenSchedules ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-secondary w-full"
                    onClick={onOpenSchedules}
                  >
                    {OPEN_SCHEDULES_LABEL}
                  </button>
                ) : null}
                {onOpenSettings ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-secondary w-full"
                    onClick={onOpenSettings}
                  >
                    {OPEN_SETTINGS_LABEL}
                  </button>
                ) : null}
              </section>
            ) : null}
          </div>
        </div>
      </article>
    </main>
  );
}