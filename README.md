# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación personal. Proyecto final del bootcamp de AI Engineering (HealthTech).

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | Cliente inicial ejecutable (navegador y Android) |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

pauta+ reúne los medicamentos, suplementos y pautas que registra cada persona. Está pensada principalmente para personas de entre **30 y 50 años** que gestionan de forma autónoma sus rutinas. Un único rol funcional: **usuario particular autónomo**.

Es una herramienta de **organización personal e información documental**: no diagnostica, no recomienda tratamientos ni interpreta datos de forma clínica. Los límites sanitarios y las obligaciones del proyecto están en [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Visión

Convertir pauta+ en una herramienta cotidiana, sencilla y fiable para rutinas de medicación y suplementación, con autonomía del usuario y privacidad de la información.

## Plataformas

- **Mobile first:** diseño orientado al móvil; cliente empaquetado con Capacitor (detalle en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Primera entrega:** cliente orientado a **Android**; **iOS** contemplado como evolución.
- Los entornos previstos para las pruebas son el navegador y el emulador Android. La validación en un dispositivo físico Android y en iOS queda pendiente de medios.
- **Escritorio:** no forma parte del alcance del producto.

## Alcance del MVP

El cliente actual incluye el catálogo de productos y la gestión local de pautas. Quedan pendientes para completar el MVP el panel diario, los recordatorios automáticos, el aplazamiento de avisos y el historial de tomas confirmadas u omitidas. En Inicio hay una notificación de prueba independiente de las pautas. La gestión de pautas no utiliza inteligencia artificial.

Quedan para una segunda fase: diario de síntomas, integración documental con **CIMA-AEMPS** (vademécum), estadísticas de cumplimiento y personalización ampliada.

### Registrar y gestionar una pauta

1. En Inicio, abre **Medicamentos y suplementos** y registra el producto si aún no está en el catálogo.
2. Vuelve a Inicio y abre **Pautas → Añadir pauta**. Selecciona un producto activo e introduce la dosis, la unidad y uno o varios horarios. La aplicación registra los valores que escribes sin recomendar dosis ni tratamientos.
3. Para una pauta puntual, elige la fecha de la toma. Para una pauta diaria o de días concretos de la semana, indica la fecha de inicio. Puedes dejarla sin fecha de fin o indicar el último día, incluido.

Desde **Pautas** puedes consultar, editar, pausar, reanudar y eliminar las pautas guardadas. Si desactivas un producto, sus pautas siguen disponibles. Si eliminas el producto, también se eliminan sus pautas. Eliminar una pauta conserva el producto.

En **Chrome** se comprobó que un doble clic en Guardar crea una sola pauta activa y que, al editarla, mantiene su estado. También se verificaron el guardado con teclado, la pausa y la reanudación. Los cambios se conservaron al recargar la página y al cerrar y volver a abrir Chrome. La comprobación de las pautas en **Android** está pendiente.

## Stack tecnológico

Stack acordado para el bootcamp (~10 días): **Capacitor** en lugar del planteamiento inicial con Electron; **Tailwind CSS** y **daisyUI** para la UI (sustituyen Ionic React), reutilizando el diseño visto en el curso.

| Tecnología | Uso |
| --- | --- |
| **pnpm** | Gestor del cliente (`packageManager`, `pnpm-lock.yaml`) |
| Capacitor | Runtime móvil y APIs nativas (`android/`) |
| React + TypeScript | Interfaz y capas bajo `src/` |
| Vite | Servidor de desarrollo y build web (`dist/`) |
| Tailwind CSS + daisyUI | Estilos; tema **`pauta`** ([docs/STYLE.md](docs/STYLE.md)) |
| Zustand | Estado de UI (p. ej. pantalla de prueba de notificaciones) |
| `@capacitor-community/sqlite` y SQL.js | SQLite nativo en Android. En el navegador, SQL.js guarda la base en IndexedDB. |
| @capacitor/local-notifications | PoC de recordatorios locales en Android |
| CIMA-AEMPS | Fase 2 (consulta documental) |
| Vitest + dependency-cruiser | Pruebas y fronteras entre capas |
| Android Studio | Emulador y build nativo |
| Git / GitHub | Forge e integración (`staging` → `main`) |

La aplicación pide consentimiento explícito antes de abrir el catálogo y las pautas. Desde **Ajustes** puedes volver a consultar para qué se usan tus datos, dónde se guardan y cómo ejercer tus derechos. También puedes retirar el consentimiento. Si confirmas el borrado de todos los datos locales, se eliminan los productos, sus pautas y la constancia de consentimiento. Usa datos ficticios en desarrollo y pruebas. Antes de distribuir la app con datos reales, consulta las comprobaciones jurídicas y de seguridad documentadas en la constitución.

Versiones exactas en `pnpm-lock.yaml`. Al añadir dependencias del stack, validar compatibilidad (Capacitor, Vite, Tailwind, daisyUI, plugins nativos).

Quedan **fuera** del alcance inicial: NestJS, PostgreSQL, Docker, Auth0, backend propio e Ionic.

## Documentación

| Documento | Contenido |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Flujo de trabajo, delivery-workflow, simple mode |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Normas del proyecto, stack aprobado, límites sanitarios y datos personales |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Mapa de capas, recordatorios técnicos y decisiones de implementación |
| [docs/STYLE.md](docs/STYLE.md) | Tema daisyUI `pauta`, paleta e identidad visual |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Comandos

Gestor oficial: **pnpm** (no uses `npm install` en el cliente). Versión fijada en el campo `packageManager` de `package.json`. Instalaciones reproducibles con `pnpm-lock.yaml` y `.npmrc` (`package-manager-strict=true`).

| Comando | Descripción |
| --- | --- |
| `pnpm install --frozen-lockfile` | Instala dependencias (CI y clon limpio) |
| `pnpm install` | Instala dependencias en desarrollo |
| `pnpm run dev` | Servidor Vite en el navegador |
| `pnpm run build` | `tsc -b` + bundle de producción en `dist/` |
| `pnpm test` | Vitest (unitarios y de capas en `src/`) |
| `pnpm run check:boundaries` | dependency-cruiser (reglas en `.dependency-cruiser.cjs`) |
| `pnpm audit` | Auditoría de vulnerabilidades conocidas |
| `pnpm run cap:sync` | Copia `dist/` a `android/` y actualiza plugins Capacitor |

**Build TypeScript:** `pnpm run build` usa referencias de proyecto (`tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.vitest.json`). Los tests que importan `node:fs` requieren `@types/node` (ya declarado en `devDependencies`).

**Plugins nativos (SQLite y otros):** `pnpm add <paquete>` y después `pnpm run build` + `pnpm run cap:sync`. Override de seguridad `tar@8.0.2` en `pnpm-workspace.yaml` (dependencia del CLI de Capacitor).

**Comprobación local completa** (tras clonar o antes de fusionar cambios del cliente):

```bash
pnpm install --frozen-lockfile
pnpm audit
pnpm test
pnpm run check:boundaries
pnpm run build
pnpm run cap:sync
```

Flujo delivery-workflow y APM: [CONTRIBUTING.md](CONTRIBUTING.md) (`apm install`, forge, variables en `.env`).

## Empezar (desarrollo)

Requisitos en Windows: **Node.js 24+**, **pnpm** (misma major que `packageManager`), [Git for Windows](https://git-scm.com/download/win) y, para Android, **[Android Studio](https://developer.android.com/studio)** con SDK y un **AVD** (emulador Android 13+ recomendado).

### Instalación

```bash
git clone https://github.com/Esther-ps/Pauta-plus.git
cd Pauta-plus
pnpm install --frozen-lockfile
```

Opcional (agentes y forge): `apm install` y copiar `.env.example` → `.env` con `FORGE_TOKEN` — véase [CONTRIBUTING.md](CONTRIBUTING.md).

### Navegador

```bash
pnpm run dev
```

Abre la URL de la terminal (p. ej. `http://localhost:5173`). Pantalla inicial con tema **pauta+**, lema y botones del PoC de notificaciones (en navegador la programación solo aplica en Android).

### Android (build nativo)

Tras un build web exitoso:

```bash
pnpm run build
pnpm run cap:sync
```

Abre **`android/`** en Android Studio y ejecuta la app en el emulador (pasos detallados abajo).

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
