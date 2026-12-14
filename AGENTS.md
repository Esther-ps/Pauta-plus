# pauta+

Aplicación mobile first para organización y seguimiento de medicación y suplementación.

Normas del proyecto, stack aprobado, límites sanitarios y datos personales: [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Documentos

- [README.md](README.md): presentación breve, alcance, requisitos y arranque.
- [docs/USAGE.md](docs/USAGE.md): flujos de uso y pruebas manuales.
- [docs/COMMANDS.md](docs/COMMANDS.md): scripts del cliente, Capacitor y comprobación local.
- [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md): CIMA-AEMPS, ML Kit, PostHog y licencia Apache del código.
- [docs/CONSTITUTION.md](docs/CONSTITUTION.md): constitución normativa, stack, restricciones y datos personales (RGPD).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): mapa de capas, rutas bajo `src/` y decisiones técnicas estables.
- [docs/STYLE.md](docs/STYLE.md): tema daisyUI, paleta e identidad visual.
- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md): metodología SDD, delivery-workflow, simple mode y requisitos del entorno.
- [docs/validation-bootcamp.md](docs/validation-bootcamp.md): evidencia y procedimientos de entrega bootcamp.
- [docs/ai-act.md](docs/ai-act.md): clasificación orientativa según AI Act.
- [docs/dpia.md](docs/dpia.md): DPIA orientativa (bootcamp).
- [docs/security.md](docs/security.md): amenazas y mitigaciones.
- [docs/system-card.md](docs/system-card.md): ficha de sistema y despliegue.

## Comandos

Tabla completa del cliente en [docs/COMMANDS.md](docs/COMMANDS.md).

- **APM:** `apm install`, `apm update` (skills delivery-workflow desde `apm.yml`).
- **Cliente (pnpm):** `pnpm install --frozen-lockfile`, `pnpm run dev`, `pnpm run build`, `pnpm test`, `pnpm run check:boundaries`, `pnpm audit`, `pnpm run cap:sync`. Android Studio para ejecutar `android/`. No añadir dependencias del stack sin validar compatibilidad.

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