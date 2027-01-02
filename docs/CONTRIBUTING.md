# Contribuir a pauta+

## Metodología

El proyecto sigue **Spec-Driven Development (SDD)**:

1. Definir la necesidad y escribirla en una issue del forge.
2. Completar spec, plan y tasks en la issue (o en comentario de revisión si aplica).
3. Implementar en el repositorio, con pruebas según el plan.
4. Integrar mediante pull request de `staging` hacia `main` (simple mode).

Las decisiones relevantes quedan en la documentación versionada (`CONSTITUTION.md`, `ARCHITECTURE.md`, `STYLE.md`), no solo en el chat.

Comandos del cliente (pnpm, build, tests, Android): [COMMANDS.md](COMMANDS.md).

## Integración continua (GitHub Actions)

El workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) se ejecuta en **pull requests** hacia `staging` o `main` y en **push** a esas ramas. Usa Node **24** y **pnpm 12.15.0** (como `package.json`), caché del store de pnpm y permisos mínimos (`contents: read`).

| Comprobación (job) | Comando local equivalente |
| --- | --- |
| Tests (Vitest) | `pnpm test` |
| Architecture boundaries | `pnpm run check:boundaries` |
| Production build | `pnpm run build` |
| Audit (production) | `pnpm audit --prod --audit-level high` — **bloquea** la integración si hay hallazgos altos o críticos en dependencias de producción |
| Audit (development, informational) | `pnpm audit --dev --audit-level moderate` — **no bloquea**; avisa de moderadas u otras en desarrollo para revisión manual |

Antes de abrir o actualizar una pull request, ejecuta en local la batería de CI (salvo auditoría de desarrollo informativa). **No** forma parte de CI: `pnpm run cap:sync`, `pnpm run cap:sync:ios`, Gradle ni pruebas nativas en emulador o dispositivo. `cap:sync` empaqueta Android; `cap:sync:ios` es un paso de macOS con Xcode y CocoaPods ([COMMANDS.md](COMMANDS.md#comprobación-local-completa)). No hace falta secretos de forge ni datos sanitarios reales en CI.

## Delivery-workflow

El repositorio usa el paquete APM **[delivery-workflow](https://github.com/venturars/delivery-workflow)** (véase `apm.yml`). Los agentes en Cursor (u otros entornos configurados) orquestan:

- Creación de issues y pull requests.
- Spec, plan y tasks en la issue.
- Rondas de implementación y comprobación.
- Commit y push según el tipo de tarea.

Instrucciones para agentes: [AGENTS.md](../AGENTS.md).

### Simple mode (este proyecto)

En `.delivery-workflow.yml` el modo es **simple**: una persona, **una tarea a la vez**, trabajo en la rama **`staging`** y pull request de `staging` → **`main`** (sin draft obligatorio).

- No empieces una tarea nueva si ya hay una PR abierta de `staging` a `main` sin fusionar.
- Fusiona con **merge commit** para que `staging` y `main` no divergan.
- Una sesión de chat del orquestador lleva **una sola issue**; la siguiente tarea, en un chat nuevo («continúa #N» si retomas).

### Requisitos locales

- Git, Node **24+**, **[pnpm](https://pnpm.io/installation)** (versión en `packageManager` de `package.json`), [GitHub CLI](https://cli.github.com) (`gh`). Cliente solo con pnpm; lista de comandos en [COMMANDS.md](COMMANDS.md).
- App móvil: en Windows se instala, se prueba (`pnpm test`) y se compila la web (`pnpm run build`); Android con `pnpm run cap:sync` y Android Studio. El proyecto iOS está en el mismo repositorio (`@capacitor/ios` 9.1.1, `plus.pauta.app`): arranque, SQLite local, flujos compartidos y reconocimiento del envase, con datos ficticios. Windows no sustituye a Xcode y CocoaPods para preparar, abrir y ejecutar iOS (`pnpm run cap:sync:ios`, `pnpm run ios:prepare`). El PDF nativo sigue en Android. iOS programa recordatorios locales de pauta y permite aplazarlos. Sin publicación en App Store. Dispositivo físico Android pendiente ([ARCHITECTURE.md](ARCHITECTURE.md)).
- [APM](https://github.com/microsoft/apm): tras clonar, en la raíz del proyecto:

  ```bash
  apm install
  ```

  Regenera skills en `.agents/` (no versionadas; ver `.gitignore`).

- Copia `.env.example` → `.env` y define `FORGE_TOKEN` (token clásico de GitHub con permisos `repo` y `read:org`). **No subas `.env`.**

En **Windows**, los scripts del flujo usan Bash. [Git for Windows](https://git-scm.com/download/win) (Git Bash) o WSL son las opciones recomendadas; véase la sección Windows en el README del paquete delivery-workflow.

### Cómo pedir una tarea al agente

En Cursor, pide al orquestador **delivery-workflow** que deje escrita la tarea (título, tipo `feat`/`docs`/…, cuerpo en español). El flujo abre la issue, el commit `chore: open #N` y la PR enlazada.

Para guardar un trozo: «guarda el trozo» (commit con ficheros nombrados). Para revisar una PR: «revisa la PR N».

## Commits

- Mensajes en **inglés**, formato conventional commits (`docs:`, `feat:`, `fix:`, …).
- Pie `Refs #N` o cierre vía `Closes #N` en la PR según el flujo.

## Documentación fundamental

| Fichero | Rol |
| --- | --- |
| [README.md](../README.md) | Presentación, alcance, requisitos y arranque |
| [USAGE.md](USAGE.md) | Flujos de uso y estado del MVP |
| [COMMANDS.md](COMMANDS.md) | Scripts pnpm, Capacitor y comprobación local |
| [CONSTITUTION.md](CONSTITUTION.md) | Constitución normativa, stack, límites sanitarios, RGPD |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Capas y decisiones técnicas |
| [STYLE.md](STYLE.md) | Tema `pauta`, paleta e identidad visual |
| [THIRD_PARTY.md](THIRD_PARTY.md) | CIMA-AEMPS, ML Kit, PostHog y licencia Apache del código |
| [AGENTS.md](../AGENTS.md) | Normas para agentes de IA |

## Código y capas

Ubica el código según [ARCHITECTURE.md](ARCHITECTURE.md). No añadas dependencias ni frameworks sin una issue que lo especifique y valide.

## Datos en desarrollo

Usa **datos ficticios** en pruebas y demostraciones. No commits de credenciales ni datos reales de salud.

## Licencia

El proyecto se distribuye bajo **Apache License 2.0** (`LICENSE` en la raíz). El aviso de copyright está en `NOTICE`.