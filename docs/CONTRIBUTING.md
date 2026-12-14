# Contribuir a pauta+

## Metodología

El proyecto sigue **Spec-Driven Development (SDD)**:

1. Definir la necesidad y escribirla en una issue del forge.
2. Completar spec, plan y tasks en la issue (o en comentario de revisión si aplica).
3. Implementar en el repositorio, con pruebas según el plan.
4. Integrar mediante pull request de `staging` hacia `main` (simple mode).

Las decisiones relevantes quedan en la documentación versionada (`CONSTITUTION.md`, `ARCHITECTURE.md`, `STYLE.md`), no solo en el chat.

Comandos del cliente (pnpm, build, tests, Android): [COMMANDS.md](COMMANDS.md).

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
- App móvil: desarrollo en navegador (`pnpm run dev`); Android con `pnpm run build`, `pnpm run cap:sync` y Android Studio. Recordatorios y OCR solo en Android; emulador en esta fase; **iOS fuera de alcance**; dispositivo físico pendiente ([ARCHITECTURE.md](ARCHITECTURE.md)).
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