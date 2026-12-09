# pauta+

Aplicación mobile first para organización y seguimiento de medicación y suplementación.

Normas del proyecto, stack aprobado, límites sanitarios y datos personales: [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Documentos

- [README.md](README.md): presentación del producto, MVP, stack Capacitor/React/Tailwind y enlaces de inicio.
- [docs/CONSTITUTION.md](docs/CONSTITUTION.md): constitución normativa, stack, restricciones y datos personales (RGPD).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): mapa de capas, rutas bajo `src/` y decisiones técnicas estables.
- [docs/STYLE.md](docs/STYLE.md): tema daisyUI, paleta e identidad visual.
- [CONTRIBUTING.md](CONTRIBUTING.md): metodología SDD, delivery-workflow, simple mode y requisitos del entorno.

## Comandos

- `apm install` — instala o actualiza skills del paquete delivery-workflow (desde `apm.yml`).
- `apm update` — actualiza dependencias APM según lockfile.
- Comandos de la aplicación (`package.json`, gestor **pnpm**): `pnpm run dev` (navegador), `pnpm run build`, `pnpm test` (Vitest), `pnpm run check:boundaries` (dependency-cruiser), `pnpm run cap:sync` (tras el build, hacia `android/`). Ejecución en emulador Android vía Android Studio. Validar versiones de Capacitor, Vite, Tailwind y daisyUI al añadir dependencias.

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

Presentación del producto y alcance del MVP: [README.md](README.md). Flujo SDD y simple mode: [CONTRIBUTING.md](CONTRIBUTING.md).