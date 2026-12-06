# pauta+

Aplicación mobile first para organización y seguimiento de medicación y suplementación.

Objetivo, alcance y principios: [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Documentos

- [README.md](README.md): presentación del producto, MVP, stack Capacitor/React/Tailwind y enlaces de inicio.
- [docs/CONSTITUTION.md](docs/CONSTITUTION.md): objetivo, alcance, principios y datos personales (RGPD).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): mapa de capas, rutas bajo `src/` y decisiones técnicas estables.
- [CONTRIBUTING.md](CONTRIBUTING.md): metodología SDD, delivery-workflow, simple mode y requisitos del entorno.

## Comandos

- `apm install` — instala o actualiza skills del paquete delivery-workflow (desde `apm.yml`).
- `apm update` — actualiza dependencias APM según lockfile.
- Comandos de la aplicación (cuando exista `package.json`): los del manifiesto — típicamente `npm run dev` (navegador), `npm run build`, `npm test` (Vitest), `npx cap sync`, ejecución en emulador Android vía Capacitor. Validar versiones de Capacitor, Vite, Tailwind y daisyUI al añadir dependencias.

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