# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación personal. Proyecto final del bootcamp de AI Engineering (HealthTech).

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | Cliente inicial ejecutable (navegador y Android) |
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
| [docs/STYLE.md](docs/STYLE.md) | Tema daisyUI `pauta`, paleta e identidad visual |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Empezar (desarrollo)

Requisitos en Windows: **Node.js 24+**, **[pnpm](https://pnpm.io/installation)** (gestor del cliente), [Git for Windows](https://git-scm.com/download/win) (scripts del flujo en Bash), y para Android **[Android Studio](https://developer.android.com/studio)** con SDK y al menos un **AVD** (emulador). Las versiones exactas del cliente están en `pnpm-lock.yaml`.

### Instalación

```bash
git clone https://github.com/Esther-ps/Pauta-plus.git
cd Pauta-plus
pnpm install --frozen-lockfile
apm install   # opcional: skills de agentes (requiere APM)
```

Copia `.env.example` → `.env` y define `FORGE_TOKEN` si vas a usar delivery-workflow contra GitHub ([CONTRIBUTING.md](CONTRIBUTING.md)).

### Navegador (Vite)

```bash
pnpm run dev
```

Abre la URL que imprime la terminal (por defecto `http://localhost:5173`). Verás la pantalla inicial con **pauta+** y el lema del producto. En el navegador, los botones de notificación de prueba muestran que la función solo está disponible en Android.

### Pruebas y fronteras de capas

```bash
pnpm test
pnpm run check:boundaries
```

### Build web y sincronización Capacitor

```bash
pnpm run build
pnpm run cap:sync
```

`pnpm run cap:sync` (o `pnpm exec cap sync android`) copia `dist/` al proyecto nativo e instala plugins. Ejecútalo tras cada `pnpm run build` antes de compilar en Android Studio.

**pnpm y plugins nativos:** Capacitor, Android y futuros plugins (p. ej. SQLite de comunidad) se instalan con `pnpm add` y sincronizan con el mismo flujo; las versiones quedan en `pnpm-lock.yaml`. Override de seguridad `tar@8.0.2` en `pnpm-workspace.yaml` (CLI de Capacitor).

### Android Studio (emulador)

1. Abre la carpeta **`android/`** con Android Studio (no el repositorio entero).
2. Espera a que Gradle sincronice. Si falta el SDK, Android Studio lo descargará; **`android/local.properties`** apunta a tu SDK y **no se versiona** (se genera en tu máquina).
3. Crea o inicia un emulador (Device Manager) con Android 13+ recomendado para probar permisos de notificación.
4. Run ▶ sobre la configuración **app**.

En el emulador, concede **notificaciones** cuando la app lo pida. En Android 12+, si el sistema ofrece **alarmas exactas**, actívalas para la app si quieres horarios precisos en la prueba de concepto.

**PoC de notificación:** pulsa «Programar notificación de prueba» y espera unos cinco segundos; debería mostrarse un aviso con título fijo `pauta+`. «Cancelar notificación de prueba» retira la programación si aún no se ha disparado.

### Configuración manual habitual en Windows

| Qué | Acción |
| --- | --- |
| Node y pnpm | Instalar Node 24+ y pnpm; comprobar con `node -v` y `pnpm -v`. |
| Android SDK | Instalar con Android Studio; aceptar licencias del SDK. |
| `JAVA_HOME` | Suele resolverlo Android Studio con su JDK embebido; Gradle lo usa al abrir `android/`. |
| Emulador | Crear un AVD; habilitar aceleración de hardware (HAXM/WHPX) si el asistente lo pide. |
| Permisos en el emulador | Notificaciones y, si aplica, alarmas exactas en ajustes de la app o del sistema. |
| Dispositivo físico / iOS | Pendiente de medios; no documentado como garantizado en esta fase. |

Para colaborar en tareas, sigue [CONTRIBUTING.md](CONTRIBUTING.md).