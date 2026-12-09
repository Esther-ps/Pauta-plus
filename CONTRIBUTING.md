# Contribuir a pauta+

## Metodología

El proyecto sigue **Spec-Driven Development (SDD)**:

1. Definir la necesidad y escribirla en una issue del forge.
2. Completar spec, plan y tasks en la issue (o en comentario de revisión si aplica).
3. Implementar en el repositorio, con pruebas según el plan.
4. Integrar mediante pull request de `staging` hacia `main` (simple mode).

Las decisiones relevantes quedan en la documentación versionada (`docs/CONSTITUTION.md`, `docs/ARCHITECTURE.md`), no solo en el chat.

## Delivery-workflow

El repositorio usa el paquete APM **[delivery-workflow](https://github.com/venturars/delivery-workflow)** (véase `apm.yml`). Los agentes en Cursor (u otros entornos configurados) orquestan:

- Creación de issues y pull requests.
- Spec, plan y tasks en la issue.
- Rondas de implementación y comprobación.
- Commit y push según el tipo de tarea.

Instrucciones para agentes: [AGENTS.md](AGENTS.md).

### Simple mode (este proyecto)

En `.delivery-workflow.yml` el modo es **simple**: una persona, **una tarea a la vez**, trabajo en la rama **`staging`** y pull request de `staging` → **`main`** (sin draft obligatorio).

- No empieces una tarea nueva si ya hay una PR abierta de `staging` a `main` sin fusionar.
- Fusiona con **merge commit** para que `staging` y `main` no diverjan.
- Una sesión de chat del orquestador lleva **una sola issue**; la siguiente tarea, en un chat nuevo («continúa #N» si retomas).

### Requisitos locales

- Git, Node **24+**, **[pnpm](https://pnpm.io/installation)** (versión indicada en `packageManager` de `package.json`), [GitHub CLI](https://cli.github.com) (`gh`). No uses `npm install` en el cliente: `pnpm install --frozen-lockfile` en CI y tras clonar. El tipo de Node para tests y herramientas va en `@types/node` (devDependency); `pnpm run build` ejecuta `tsc -b` sobre app, config de Vite/Capacitor y tests.
- Para la app móvil: el cliente ya se arranca con los comandos del [README.md](README.md) (`pnpm run dev`, `pnpm run build`, `pnpm exec cap sync`). [Android Studio](https://developer.android.com/studio) con **emulador Android** valida el PoC de notificaciones locales; desarrollo diario en **navegador** con Vite. Dispositivo físico e iOS quedan para cuando haya medios (véase `docs/ARCHITECTURE.md`).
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
| [README.md](README.md) | Presentación, MVP, stack propuesto |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Constitución normativa, stack, límites sanitarios, RGPD |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Capas y decisiones técnicas |
| [AGENTS.md](AGENTS.md) | Normas para agentes de IA |

## Código y capas

Ubica el código según [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). No añadas dependencias ni frameworks sin una issue que lo especifique y valide.

## Datos en desarrollo

Usa **datos ficticios** en pruebas y demostraciones. No commits de credenciales ni datos reales de salud.