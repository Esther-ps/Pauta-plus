# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación personal. Proyecto final del bootcamp de AI Engineering (HealthTech).

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | Definición inicial del proyecto |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

pauta+ centraliza medicamentos y suplementos, permite configurar pautas y horarios, programa recordatorios, confirma u omite tomas, aplaza avisos y deja un historial de cumplimiento. Está pensada principalmente para personas de entre **30 y 50 años** que gestionan de forma autónoma sus rutinas. Un único rol funcional: **usuario particular autónomo**.

Es una herramienta de **organización personal e información documental**: no diagnostica, no recomienda tratamientos ni interpreta datos de forma clínica. Los límites sanitarios y las obligaciones del proyecto están en [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Visión

Convertir pauta+ en una herramienta cotidiana, sencilla y fiable para rutinas de medicación y suplementación, con autonomía del usuario y privacidad de la información.

## Plataformas

- **Mobile first:** diseño orientado al móvil; cliente empaquetado con Capacitor (detalle en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Primera entrega:** cliente orientado a **Android**; **iOS** contemplado como evolución.
- **Pruebas en esta fase:** navegador (Vite) y **emulador Android**; validación en dispositivo físico Android e **iOS** pendiente de medios.
- **Escritorio:** no forma parte del alcance del producto.

## Alcance del MVP

El MVP cubre el ciclo básico: registrar productos, configurar pautas y horarios, panel diario de tomas, recordatorios y notificaciones, confirmar u omitir tomas, aplazar avisos, historial básico y persistencia local.

Quedan para una segunda fase: diario de síntomas, integración documental con **CIMA-AEMPS** (vademécum), estadísticas de cumplimiento y personalización ampliada.

## Stack tecnológico

Stack acordado para el bootcamp (~10 días): **Capacitor** en lugar del planteamiento inicial con Electron; **Tailwind CSS** y **daisyUI** para la UI (sustituyen Ionic React), reutilizando el diseño visto en el curso.

| Tecnología | Uso |
| --- | --- |
| Capacitor | Runtime móvil y APIs nativas |
| React + TypeScript | Interfaz y lógica de presentación |
| Vite | Desarrollo, build y pruebas en navegador |
| Tailwind CSS + daisyUI | Estilos y componentes UI |
| Zustand | Estado de la aplicación |
| SQLite | Persistencia local (plugin de comunidad; ver arquitectura) |
| @capacitor/local-notifications | Recordatorios locales |
| @capacitor/app | Ciclo de vida de la app |
| CIMA-AEMPS | Consulta documental de medicamentos (España) |
| Vitest | Pruebas automatizadas |
| Android Studio | Emulador y build Android nativo |
| Git / GitHub | Control de versiones y forge |
| Cursor | Desarrollo asistido por IA |

Al crear `package.json` y el proyecto nativo, **validar versiones** de Capacitor, Vite, Tailwind, daisyUI y el plugin SQLite según la documentación vigente. Sin fijar dependencias sin esa comprobación.

Quedan **fuera** del alcance inicial: NestJS, PostgreSQL, Docker, Auth0, backend propio e Ionic.

## Documentación

| Documento | Contenido |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Flujo de trabajo, delivery-workflow, simple mode |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Normas del proyecto, stack aprobado, límites sanitarios y datos personales |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Mapa de capas, recordatorios técnicos y decisiones de implementación |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Empezar (desarrollo)

1. Clona el repositorio e instala skills de agentes: `apm install` (requiere [APM](https://github.com/microsoft/apm) y Node 24+).
2. Copia `.env.example` a `.env` y configura `FORGE_TOKEN` para GitHub (véase [CONTRIBUTING.md](CONTRIBUTING.md)).
3. El scaffold **React + Vite + Capacitor + Tailwind + daisyUI** se añadirá en una tarea dedicada; el código de negocio irá bajo `src/` según el mapa de capas.

Para colaborar en tareas, sigue [CONTRIBUTING.md](CONTRIBUTING.md).