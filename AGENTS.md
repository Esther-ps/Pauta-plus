# pauta+

Aplicación mobile first para organización y seguimiento de medicación y suplementación.

Normas del proyecto, stack aprobado, límites sanitarios y datos personales: [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Documentos

- [README.md](README.md): presentación breve, alcance, requisitos y arranque.
- [docs/USAGE.md](docs/USAGE.md): flujos de uso y pruebas manuales.
- [docs/COMMANDS.md](docs/COMMANDS.md): scripts del cliente, Capacitor y comprobación local.
- [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md): CIMA-AEMPS, ML Kit, Vision en iOS, PostHog y licencia Apache del código.
- [docs/CONSTITUTION.md](docs/CONSTITUTION.md): constitución normativa, stack, restricciones y datos personales (RGPD).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): mapa de capas, rutas bajo `src/` y decisiones técnicas estables.
- [docs/STYLE.md](docs/STYLE.md): tema daisyUI, paleta e identidad visual.
- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md): metodología SDD, delivery-workflow, simple mode y requisitos del entorno.
- [docs/ai-act.md](docs/ai-act.md): clasificación orientativa según AI Act.
- [docs/dpia.md](docs/dpia.md): DPIA orientativa.
- [docs/security.md](docs/security.md): amenazas y mitigaciones.
- [docs/system-card.md](docs/system-card.md): ficha de sistema y despliegue.

## Comandos

Tabla completa del cliente en [docs/COMMANDS.md](docs/COMMANDS.md).

- **APM:** `apm install`, `apm update` (skills delivery-workflow desde `apm.yml`).
- **Cliente (pnpm):** `pnpm install --frozen-lockfile`, `pnpm run dev`, `pnpm run build`, `pnpm test`, `pnpm run check:boundaries`, `pnpm audit`, `pnpm run cap:sync`. `cap:sync` sigue en Android; Android Studio ejecuta `android/`. El sync iOS (`pnpm run cap:sync:ios`) es un paso de macOS con Xcode y CocoaPods, no una comprobación de CI. No añadir dependencias del stack sin validar compatibilidad.

Comprueba el entorno con la skill `check-status` del paquete (rama, modo simple, token, Node 24+).

## Cómo se trabaja

- **Forge:** GitHub (`origin`); issues y pull requests vía delivery-workflow y `FORGE_TOKEN` en `.env`.
- **Modo:** simple (`staging` → `main`, una tarea a la vez). Configuración en `.delivery-workflow.yml`.
- **Flujo:** SDD — spec, plan y tasks en la issue antes de código; ciclo de implementación y comprobación según el orquestador delivery-workflow.
- **Una issue por sesión de chat** del orquestador.
- **Rama de integración:** `staging`; rama por defecto de release: `main`.

## Idioma

- Documentación de producto e issues: **español**.
- Mensajes de commit: **inglés** (conventional commits).
- Identificadores en código: inglés, salvo términos de dominio acordados en el plan de la tarea.

## Normas obligatorias

Los agentes deben cumplir [docs/CONSTITUTION.md](docs/CONSTITUTION.md), en particular:

- Respetar el stack aprobado; no añadir dependencias ni servicios fuera de una issue que lo especifique y valide.
- No ampliar el alcance funcional del producto ni las restricciones sanitarias sin aprobación documentada.
- Ubicar código según [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); dominio sin dependencias de React, Zustand, SQLite o Capacitor.
- No afirmar que una prueba o validación nativa está hecha si no consta en el plan o en la evidencia de la tarea.
- Mantener datos ficticios en desarrollo; no commitear secretos ni datos reales de salud.
- No incluir referencias innecesarias a números de issue o pull request en documentación versionada ni comentarios de código.

Presentación del producto y alcance del MVP: [README.md](README.md). Flujo SDD y simple mode: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

<!-- delivery-workflow:context7 -->
## Context7

Antes de escribir código o configuración con estas librerías, consulta su documentación actual con Context7 y respeta la versión declarada en `package.json`. No cambies esas versiones desde este bloque.

Las viñetas son el nombre npm. El identificador Context7 es el que devolvió la búsqueda el 27 de diciembre de 2026. Si esa búsqueda no tiene una librería de este paquete, la fila remite a la documentación oficial.

### Producción

- @capacitor-community/sqlite
- @capacitor/android
- @capacitor/app
- @capacitor/camera
- @capacitor/core
- @capacitor/filesystem
- @capacitor/ios
- @capacitor/local-notifications
- @capacitor/share
- jeep-sqlite
- jspdf
- jspdf-autotable
- posthog-js
- react
- react-dom
- zustand

### Desarrollo

- @capacitor/cli
- @tailwindcss/vite
- @testing-library/react
- @testing-library/user-event
- @vitejs/plugin-react
- daisyui
- dependency-cruiser
- happy-dom
- sql.js
- tailwindcss
- vite
- vitest

| Paquete | Ámbito | Versión en package.json | Context7 | Documentación |
| --- | --- | --- | --- | --- |
| @capacitor-community/sqlite | producción | 8.1.1 | /capacitor-community/sqlite | La librería incluye v8.1.1 |
| @capacitor/android | producción | ^9.0.0 | sin librería propia | https://capacitorjs.com/docs/android |
| @capacitor/app | producción | ^9.0.0 | sin librería propia | https://capacitorjs.com/docs/apis/app |
| @capacitor/camera | producción | ^9.0.0 | sin librería propia | https://capacitorjs.com/docs/apis/camera |
| @capacitor/core | producción | ^9.1.1 | sin librería propia para la v9 | https://capacitorjs.com |
| @capacitor/filesystem | producción | ^9.0.0 | /ionic-team/capacitor-filesystem | La librería incluye v9.0.0 |
| @capacitor/ios | producción | 9.1.1 | sin librería propia | https://capacitorjs.com/docs/ios |
| @capacitor/local-notifications | producción | ^9.0.0 | sin librería propia | https://capacitorjs.com/docs/apis/local-notifications |
| @capacitor/share | producción | ^9.0.2 | sin librería propia | https://capacitorjs.com/docs/apis/share |
| jeep-sqlite | producción | 2.7.2 | sin resultado de este paquete | https://github.com/jepiqueau/jeep-sqlite |
| jspdf | producción | ^4.2.1 | /parallax/jspdf | La librería incluye v4.2.1 |
| jspdf-autotable | producción | ^5.0.9 | /simonbengtsson/jspdf-autotable | La librería incluye v5.0.9 |
| posthog-js | producción | ^1.458.9 | /posthog/posthog-js | https://posthog.com/docs/libraries/js |
| react | producción | ^19.3.1 | /react/react | La librería incluye v19.3.1 |
| react-dom | producción | ^19.3.1 | sin librería propia | https://react.dev/reference/react-dom |
| zustand | producción | ^5.0.8 | /pmndrs/zustand | La librería incluye v5.0.8 |
| @capacitor/cli | desarrollo | ^9.1.1 | sin librería propia para la v9 | https://capacitorjs.com/docs/cli |
| @tailwindcss/vite | desarrollo | ^4.3.5 | sin librería propia | https://tailwindcss.com/docs/installation/using-vite |
| @testing-library/react | desarrollo | ^16.3.3 | /testing-library/react-testing-library | La librería incluye v16.3.3 |
| @testing-library/user-event | desarrollo | ^14.6.15 | /testing-library/user-event | https://testing-library.com/docs/user-event/intro |
| @vitejs/plugin-react | desarrollo | ^5.0.4 | /vitejs/vite-plugin-react | La librería incluye plugin-react 5.1.4 |
| daisyui | desarrollo | ^5.8.3 | /saadeghi/daisyui | La librería incluye v5.8.3 |
| dependency-cruiser | desarrollo | ^17.3.0 | /sverweij/dependency-cruiser | La librería incluye v17.3.10 |
| happy-dom | desarrollo | ^21.0.4 | /capricorn86/happy-dom | La librería incluye v21.0.3 |
| sql.js | desarrollo | 1.13.0 | /sql-js/sql.js | La librería incluye v1.13.0 |
| tailwindcss | desarrollo | ^4.3.5 | /websites/tailwindcss | https://tailwindcss.com |
| vite | desarrollo | ^8.4.2 | /vitejs/vite | La librería incluye la serie v8 |
| vitest | desarrollo | ^4.0.8 | /vitest-dev/vitest | La librería incluye la serie v4 |

Context7 envía el nombre de la librería y la pregunta a un servicio de terceros: no incluyas secretos, datos personales ni código privado en una consulta.
<!-- /delivery-workflow:context7 -->