# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación personal. Proyecto final del bootcamp de AI Engineering (HealthTech).

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | Definición inicial del proyecto |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

pauta+ centraliza medicamentos y suplementos, programa recordatorios y deja un historial de cumplimiento. Es una herramienta de **organización personal e información documental**: no diagnostica, no recomienda tratamientos ni interpreta datos de forma clínica.

## Visión

Convertir pauta+ en una herramienta cotidiana, sencilla y fiable para rutinas de medicación y suplementación, con autonomía del usuario y privacidad de la información.

## Plataformas

- **Mobile first:** la experiencia se diseña para móvil.
- **Primera entrega:** Android (compilación y pruebas con Android Studio).
- **iOS:** arquitectura preparada para adaptación posterior; sin versión iOS en la primera entrega.
- **Escritorio:** no forma parte del alcance.

## Alcance del MVP

El MVP cubre el ciclo básico: registrar productos, configurar pautas y horarios, panel diario de tomas, recordatorios y notificaciones, confirmar u omitir tomas, aplazar avisos, historial básico y persistencia local.

Quedan para una segunda fase: diario de síntomas, vademécum, estadísticas de cumplimiento y personalización ampliada. El detalle funcional y los límites del producto están en [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Stack tecnológico

Decisión acordada con el profesor del bootcamp: **Capacitor** (sustituye el planteamiento inicial con Electron), alineado con el tiempo disponible (~10 días) y con el stack del bootcamp.

| Tecnología | Uso |
| --- | --- |
| Capacitor | Runtime móvil y APIs nativas (Android; iOS más adelante) |
| React | Interfaz de usuario |
| TypeScript | Lenguaje principal |
| Vite | Desarrollo y build del cliente web embebido |
| Ionic React | Componentes UI adaptados a móvil |
| Zustand | Estado de la aplicación |
| SQLite | Persistencia local (plugin de comunidad; ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)) |
| @capacitor/local-notifications | Recordatorios locales |
| @capacitor/app | Ciclo de vida y estado de la app |
| CIMA-AEMPS | Consulta documental de medicamentos (España) |
| Vitest | Pruebas automatizadas |
| Android Studio | Build y prueba en dispositivo o emulador Android |
| Git / GitHub | Control de versiones y forge |
| Cursor | Desarrollo asistido por IA |

Al crear el manifiesto del proyecto (`package.json` y proyectos nativos), **validar compatibilidad y versiones** de Capacitor, Ionic React y Vite según la [documentación oficial de Ionic](https://ionicframework.com/docs) en ese momento. No fijar dependencias sin esa comprobación.

Quedan **fuera** del alcance inicial: NestJS, PostgreSQL, Docker, Auth0, backend propio y servicios externos no imprescindibles.

## Documentación

| Documento | Contenido |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Flujo de trabajo, delivery-workflow, simple mode |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Objetivo, alcance, principios y datos personales |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, capas, recordatorios y decisiones técnicas |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Empezar (desarrollo)

1. Clona el repositorio e instala skills de agentes: `apm install` (requiere [APM](https://github.com/microsoft/apm) y Node 24+).
2. Copia `.env.example` a `.env` y configura `FORGE_TOKEN` para GitHub (véase [CONTRIBUTING.md](CONTRIBUTING.md)).
3. El scaffold de la app Ionic React + Capacitor + Vite se añadirá en una tarea dedicada; el código de negocio irá bajo `src/` según el mapa de capas.

Para colaborar en tareas, sigue [CONTRIBUTING.md](CONTRIBUTING.md).