# Arquitectura de pauta+

Mapa técnico de capas, integraciones y decisiones de implementación. Las **normas** del stack, la arquitectura, persistencia, recordatorios, límites sanitarios y metodología están en [CONSTITUTION.md](CONSTITUTION.md). Objetivo y alcance funcional del producto: [README.md](../README.md).

Estas rutas son la referencia válida para ubicar archivos. El stack del cliente está **aprobado** en la constitución: Capacitor, React, TypeScript, Vite, Tailwind CSS, daisyUI, Zustand, SQLite y Vitest. Comandos de instalación, build, pruebas y sync Android: [COMMANDS.md](COMMANDS.md); arranque rápido: [README.md](../README.md#arranque).

## Alcance implementado vs pendiente (entrega intermedia)

| Estado | Ámbito |
| --- | --- |
| **Implementado** | Capas bajo `src/`; SQLite/SQL.js; CIMA REST; ML Kit en Android; recordatorios de pauta con aplazamiento por ocurrencia (SQLite `reminder_postponements`, reconciliación, acciones nativas 5/10/15/30 min); consentimiento `privacy-v2`; reconocimiento de envase con revisión humana y enlace opcional a CIMA; **exportación local de informe PDF** del historial (jsPDF en cliente, entrega web/Android con Capacitor). |
| **Pendiente** | Pulido visual; cliente iOS; certificación en dispositivo físico. |
| **Descartado en esta fase** | Backend/sincronización; diario de síntomas y registro de efectos secundarios. |

Carta funcional para usuarios y tabla resumida: [USAGE.md](USAGE.md#estado-del-mvp-v100).

## Stack tecnológico aprobado

| Capa del producto | Tecnología | Notas |
| --- | --- | --- |
| Cliente UI | React + TypeScript + Tailwind CSS + daisyUI | Componentes y páginas en `src/presentation/`; sin lógica de negocio |
| Build / dev server | Vite | `pnpm run dev` para pruebas en **navegador**; build hacia carpeta web de Capacitor (`dist` o la que fije el scaffold) |
| Gestor del cliente | pnpm | Versión en `packageManager`; lockfile `pnpm-lock.yaml`; `.npmrc` con `package-manager-strict` |
| Nativo | Capacitor (`android/`; `ios/` más adelante) | `pnpm run cap:sync` tras build; pruebas nativas en **emulador Android** en esta fase |
| Estado | Zustand | Stores de UI o capa acordada por tarea; dominio sin Zustand |
| Estilos | Tailwind + daisyUI | Tema `pauta` en `src/presentation/theme/pauta-daisyui.css`; guía [STYLE.md](STYLE.md); mobile first |
| Persistencia | SQLite | Plugin de comunidad (p. ej. `@capacitor-community/sqlite`); no usar Preferences para el modelo principal |
| Recordatorios | `@capacitor/local-notifications` + scheduler nativo Android | Avisos locales offline; físico e iOS cuando haya medios |
| Ciclo de vida | `@capacitor/app` | Reconciliar schedules al volver al primer plano |
| Cámara | `@capacitor/camera` | Foto del envase en Android |
| Reconocimiento de texto | `com.google.mlkit:text-recognition` 16.0.1 | Modelo latino empaquetado en el APK; solo Android |
| Tests | Vitest | Unitarios y de aplicación/dominio; UI en navegador en desarrollo |
| Información farmacológica | API CIMA-AEMPS | Vademécum y búsqueda desde el envase; red solo durante esa consulta |
| Informes PDF | `jspdf` + `jspdf-autotable` | Generación A4 en cliente; sin servidor ni telemetría del contenido |
| Ficheros y compartir (Android) | `@capacitor/filesystem`, `@capacitor/share` | Escribir el PDF en caché y abrir el selector del sistema; navegador: descarga con `Blob` |

**Sustituciones respecto a planes anteriores:** Electron (descartado) → Capacitor; Ionic React → **Tailwind CSS + daisyUI** (stack de diseño del bootcamp, menor curva de aprendizaje).

**Validación de versiones:** al inicializar el proyecto, alinear `@capacitor/core`, plugins oficiales, Vite, React, Tailwind, daisyUI y el plugin SQLite elegido. Registrar versiones fijadas en el plan de la tarea de scaffold.

**Excluido inicialmente:** Ionic, NestJS, PostgreSQL, Docker, Auth0, backend propio, app de escritorio.

## Plataformas y entorno de prueba

- **Mobile first** en diseño y layouts (Tailwind responsive / contenedor móvil en navegador).
- **Navegador:** desarrollo y pruebas funcionales de UI y flujos sin APIs nativas (o con mocks). El reconocimiento del envase no está disponible.
- **Emulador Android:** pruebas Capacitor, SQLite nativo, notificaciones y lectura del envase en la medida que el emulador lo permita.
- **Dispositivo Android físico e iOS:** validación **pendiente** hasta disponer de medios; no bloquea la documentación ni el scaffold, pero no se documentan comportamientos nativos como garantizados hasta esa validación.

## Contexto de arquitectura

- Una aplicación cliente; almacenamiento **local** sin backend en el MVP.
- Organización **solo por capa** bajo `src/`.
- Priorizar **simplicidad** y mantenibilidad; evitar sobreingeniería.
- Dominio y aplicación independientes de React, Tailwind, SQLite y plugins Capacitor; la infraestructura implementa puertos.

## Persistencia (implementación)

- Plugin de comunidad SQLite en móvil; ver tabla de stack arriba.
- **Historial:** SQLite guarda el nombre del producto, la dosis y la unidad de cada toma con su fecha y hora previstas y, para las realizadas, la hora real. Las versiones locales delimitan la vigencia por instante. Cuando cambia una pauta o producto, una transacción conserva las ocurrencias vencidas o resueltas y retira las pendientes futuras afectadas junto con sus referencias de aviso. La generación posterior usa la configuración vigente. La clave formada por pauta, fecha civil y hora civil evita duplicados. El borrado global elimina las tomas, las versiones y las referencias de avisos en la misma transacción que el catálogo y el consentimiento.
- **Deduplicación:** repositorios y casos de uso deben evitar registros duplicados en flujos de alta y sincronización de schedules.
- **Desarrollo en navegador:** SQL.js usa `sql-wasm.wasm` en `public/assets/` y guarda la base exportada en IndexedDB; Android mantiene SQLite nativo mediante `@capacitor-community/sqlite`. Los repositorios en `src/infrastructure/**` implementan los mismos puertos de dominio en ambas plataformas.

## Mapa de capas

| Rol | Ruta o glob | Notas |
| --- | --- | --- |
| Presentación | `src/presentation/**` | Páginas React, rutas, formularios, componentes daisyUI, stores Zustand de UI |
| Aplicación | `src/application/**` | Casos de uso |
| Dominio | `src/domain/**` | Entidades, reglas, puertos |
| Infraestructura | `src/infrastructure/**` | SQLite, CIMA, adaptador de avisos locales, adaptador de imagen del envase y renderer PDF (`src/infrastructure/reports/`) |
| Shared | `src/shared/**` | Utilidades sin negocio |
| Platform | `src/platform/**` | Envoltorios finos sobre APIs Capacitor |
| Raíz de composición | `src/main.tsx` | Montaje React, proveedores, import de estilos globales Tailwind |
| Pruebas | `src/**/*.test.ts`, `src/**/*.spec.ts` | Vitest |
| Proyectos nativos | `android/**` | Gradle Capacitor; permisos de notificación y alarmas; plugin de reconocimiento de envase |
| Estilos globales | `src/index.css` | Importa Tailwind y el tema `pauta` |
| Identidad visual | `src/presentation/theme/` | Tokens de marca centralizados (daisyUI) |

## Módulos

Organización solo por capa. La gestión de pautas reúne el modelo y el puerto de repositorio en `src/domain/schedules/`, los casos de uso en `src/application/schedules/`, el repositorio SQLite en `src/infrastructure/schedules/` y las pantallas en `src/presentation/schedules/`. La lectura del envase sigue el mismo corte: `src/domain/scan/`, `src/application/scan/`, `src/infrastructure/scan/`, `src/platform/scan/` y `src/presentation/scan/`. El informe PDF del historial usa `src/domain/intakes/` y `src/domain/reports/` (modelo y puertos de render y entrega), `src/application/intakes/` (`buildMedicationReport`, `renderMedicationReportPdf`), `src/infrastructure/reports/` (renderer jsPDF), `src/platform/reports/` (descarga web y guardar o compartir en Android) y `src/presentation/intakes/` (`IntakesScreen`). `src/app-bootstrap.ts` conecta los casos de uso con los repositorios de consentimiento, productos y pautas, el cliente CIMA, el adaptador de imagen del envase, el renderer y la entrega del informe, y el vademécum en presentación.

## Integración CIMA-AEMPS

Consulta documental de medicamentos autorizados en España. **CIMA-AEMPS** es una fuente pública de información farmacológica; en esta integración no recibe datos personales del dispositivo y no actúa como encargado del tratamiento. El catálogo local, las pautas y el panel diario siguen operativos sin red. La consulta del vademécum y la búsqueda CIMA que parte del envase, también cuando se abre desde el catálogo, necesitan internet mientras dura la consulta. El registro manual del catálogo no la necesita.

### Capas

- **Dominio** (`src/domain/cima/`): modelos de búsqueda, resumen y detalle; puerto `CimaMedicinesPort`; mapeo del detalle a borrador de producto. Sin tipos del JSON de CIMA.
- **Infraestructura** (`src/infrastructure/cima/`): cliente REST contra `https://cima.aemps.es/cima/rest/` (`medicamentos`, `medicamento`); mapeo JSON → dominio; pruebas con respuestas grabadas.
- **Aplicación** (`src/application/cima/`, `src/application/products/register-product-from-cima.ts`): `findCimaMedicines`, `findCimaMedicine` y alta confirmada con anti-duplicado por `nregistro`.
- **Presentación** (`src/presentation/vademecum/`): búsqueda, detalle, confirmación y textos por `kind` y `code`; sin `fetch` ni imports de infraestructura.

`src/app-bootstrap.ts` crea el cliente REST (puerto dominio) y pasa los callbacks a `AppRoot`.

### Catálogo

- Los productos dados de alta desde el vademécum guardan `cima_nregistro` en SQLite para evitar duplicados activos del mismo registro CIMA. El alta manual no exige ese vínculo.

### Privacidad en peticiones salientes

- Las llamadas a CIMA solo incluyen parámetros públicos de búsqueda o identificadores de medicamento (`nombre`, `practiv1`, `cn`, `nregistro`, `pagina`). No se envían pautas, historial de tomas, identificadores locales de producto, tokens de aviso ni estado de consentimiento. La búsqueda que sale del texto del envase usa esos mismos parámetros.

## Reconocimiento de envase

En Android, el catálogo y el vademécum leen el texto de la caja en el dispositivo. La persona revisa el borrador, elige una coincidencia de CIMA y confirma el alta, o completa el registro manual si no hay red, si no hay ficha o si no elige una ficha de CIMA. Esa alta deja el medicamento en el catálogo. La pauta se configura aparte.

- **Dominio** (`src/domain/scan/`): borrador del envase, prioridad de búsqueda CIMA y puerto `MedicineBoxImagePort`. Los códigos `scan.*` viven en `src/domain/errors/catalog.ts`.
- **Aplicación** (`src/application/scan/`): captura, reconocimiento, descarte del fichero y búsqueda a partir del borrador revisado.
- **Infraestructura** (`src/infrastructure/scan/create-medicine-box-image-adapter.ts`): implementa el puerto. `recognitionAvailable()` es verdadero solo en Android. En el navegador y en iOS el adaptador no abre la cámara ni el plugin.
- **Platform** (`src/platform/scan/`): `@capacitor/camera` obtiene la foto; el puente llama al plugin Android.
- **Presentación** (`src/presentation/scan/`): `MedicineBoxScanSession.tsx` orquesta el flujo desde `ProductsScreen` y `VademecumScreen`; revisión y UI. Recibe callbacks desde `src/app-bootstrap.ts` y no importa dominio, infraestructura ni platform.
- **Nativo:** `MedicineBoxRecognizerPlugin` en `android/app/src/main/java/plus/pauta/app/`, registrado en `MainActivity`. La dependencia es `com.google.mlkit:text-recognition` 16.0.1, modelo latino empaquetado en el APK, sin descarga de Play Services.

La imagen sirve para el reconocimiento y se borra al reconocer, al repetir, al cancelar o al salir. No queda en SQLite ni sale hacia CIMA. Las fronteras entre capas se comprueban con `pnpm run check:boundaries`.

## Exportación de informe PDF

Desde **Historial**, con consentimiento activo `privacy-v2` y el mismo intervalo (y producto opcional) del filtro, la persona puede generar un **informe de medicación y suplementación** en PDF. La montura del informe reutiliza historial y resumen del panel; la generación es **local**, no modifica SQLite ni los avisos, y no se presenta como cumplimiento del derecho de **portabilidad** del RGPD ni como envío a profesionales sanitarios.

- **Dominio** (`src/domain/intakes/medication-report.ts`, `src/domain/reports/`): modelo `MedicationReport`, validación del intervalo y puertos `MedicationReportRenderer` y `MedicationReportDelivery`.
- **Aplicación** (`src/application/intakes/`): `buildMedicationReport` y `renderMedicationReportPdf`; mismos criterios de consentimiento y fechas que el historial.
- **Infraestructura** (`src/infrastructure/reports/jspdf-medication-report-renderer.ts`): jsPDF y AutoTable; A4 vertical, tablas multipágina y tipografía compatible con caracteres del español cuando haga falta.
- **Platform** (`src/platform/reports/medication-report-delivery.ts`): en navegador, descarga del PDF; en Android, `@capacitor/filesystem` y `@capacitor/share` tras confirmar que el archivo contiene información sanitaria.
- **Presentación** (`src/presentation/intakes/IntakesScreen.tsx`): exportar, vista previa y acciones de descarga o compartir vía callbacks desde `src/app-bootstrap.ts`.

## Framework

| Ruta impuesta | Rol | Restricción |
| --- | --- | --- |
| `android/**` | Proyecto Capacitor Android | Permisos de notificaciones y de cámara; plugin `MedicineBoxRecognizerPlugin` |
| `vite.config.ts`, `index.html`, `tsconfig*.json` | Vite, Tailwind y TypeScript | `webDir` `dist`; `@tailwindcss/vite`; tipos Node en tests (`tsconfig.vitest.json`, `@types/node`) |
| `src/presentation/**` | React | Sin imports de dominio, infraestructura ni SQLite |

## Sistema de recordatorios

Puerto en dominio; adaptador en infraestructura; orquestación en aplicación; reglas e ids en dominio. La implementación actual programa avisos locales en Android según las pautas activas guardadas en SQLite. El adaptador reutiliza Capacitor Local Notifications para permisos, publicación y navegación al aviso; un plugin Android pequeño mantiene las alarmas pendientes y restaura la programación al reiniciar el dispositivo.

### Comportamiento implementado

- Frecuencias diarias, varios horarios, días concretos de la semana y fechas de inicio/fin inclusivas; las pautas sin fecha final continúan mientras sigan activas.
- El alta, la edición, la pausa, la reanudación y la eliminación de pautas reconcilian las alarmas locales. También lo hacen la edición, desactivación y eliminación de productos, la concesión y retirada del consentimiento y el borrado de datos locales. Reanudar una pauta válida de un producto activo programa sus próximos horarios.
- La reconciliación se ejecuta al iniciar y al volver la aplicación al primer plano. El panel vuelve a consultar el día, el historial y los resúmenes al reanudarse. Los avisos y alarmas pendientes se mantienen en el dispositivo y funcionan sin internet.
- El aviso en pantalla bloqueada muestra texto genérico. Su único dato de navegación es un UUID opaco generado en el dispositivo. La correspondencia con la ocurrencia se guarda en SQLite y se retira al cancelar, reemplazar o finalizar el aviso y al borrar los datos. El receptor Android y la aplicación exigen consentimiento activo para la finalidad `privacy-v2`. La aplicación abre Privacidad si falta esa aceptación. Cuando está vigente, resuelve el identificador localmente y abre el día de la toma, incluso si el panel ya estaba abierto en otro día. Una referencia desconocida o eliminada conduce al panel con un mensaje neutro.
- Si no se concede el permiso de notificaciones, la app informa en Ajustes y no programa avisos. Cuando Android no concede alarmas exactas, el scheduler usa alarmas no exactas.
- La programación evita duplicar el mismo horario y el receptor nativo restaura alarmas válidas después del reinicio del dispositivo.
- La entrega y la apertura del aviso conservan el estado de la toma. La confirmación, omisión y rectificación se realizan mediante acciones explícitas en el panel o el historial.
- **Aplazamiento por ocurrencia (Android):** clave `scheduleId`, `plannedDate`, `plannedTime` e instante `postponedUntil` en SQLite; intervalos fijos 5, 10, 15 y 30 minutos. `postponeReminderOccurrence` y acciones de notificación (`postpone_*`) persisten o reemplazan un único aplazamiento activo; `reconcileScheduleReminders` programa el disparo puntual, evita duplicados con la programación recurrente, elimina aplazamientos caducados o inválidos y cancela avisos al retirar consentimiento o perder permisos. El panel expone la hora aplazada sin alterar `plannedTime` ni el estado `pending`. Registrar o rectificar la toma a realizada u omitida borra el aplazamiento. Alarmas nativas (`PostponedReminderAlarms`, `ReminderPostponementsDb`) mantienen además una copia auxiliar en `postponed-reminders.json` para disparos puntuales hasta la entrega; el puente Capacitor y la reconciliación restauran aplazamientos tras cierre o reinicio.

### Metodología de validación

1. Las reglas de calendario y reconciliación se comprueban con Vitest; el navegador no entrega notificaciones nativas.
2. En **emulador Android** se contrastan, según el plan de cada tarea, programación y cancelación de avisos de pauta, privacidad del texto del aviso, entrega sin conexión y recuperación tras reinicio. La apertura de la toma desde la notificación en el emulador puede seguir pendiente de evidencia explícita.
3. La notificación de **prueba** desde Inicio (`schedule-probe-notification`) es auxiliar para permisos; no sustituye la validación de los recordatorios ligados a pautas.
4. La validación en **dispositivo físico** e **iOS** sigue pendiente; no se garantiza comportamiento en esas plataformas hasta probarlas.
5. No documentar como garantizado un comportamiento nativo no contrastado en la plataforma usada.

### Restricciones conocidas (Android)

- Android 13+: permiso de notificaciones en el plugin.
- Alarmas exactas: `SCHEDULE_EXACT_ALARM` / ajustes de usuario; fallback a alarmas no exactas.
- Emulador: puede no reproducir fielmente segundo plano o fabricante; tratar como paso intermedio, no como certificación final.

### Restricciones conocidas (iOS)

- Validación **pendiente** en esta fase del proyecto.

## Intensidad y organización

- **Intensidad:** completa en dominio y aplicación cuando haya reglas no triviales.
- **Organización:** solo por capa bajo `src/`.

## Estilo de los casos de uso

Funciones async. Reciben sus dependencias en un argumento y devuelven `Promise<Result<T>>`. No hay clases de caso de uso.

## Vocabulario de operaciones

- **Verbo de lectura:** `find` (por defecto).

## Errores de dominio

- Catálogo y fábrica única en `src/domain/errors/`.
- `kind`: `VALIDATION`, `NOT_FOUND`, `CONFLICT`, `UNAVAILABLE`. `code` con forma `etiqueta.razón`.
- Un fallo que no es de negocio se entrega con `kind` `TECHNICAL` y no sale del catálogo de dominio.
- Forma única de entrega: `Result<T>`, `{ ok: true, value } | { ok: false, kind, code }`. Sin `message` ni `cause` en el valor que llega a la presentación. La presentación elige el texto visible con `kind` y `code`.

## Verificación de fronteras

- **Herramienta:** dependency-cruiser.
- **Comando:** `pnpm run check:boundaries`.

## Excepciones y decisiones

| Fecha | Regla | Decisión | Motivo |
| --- | --- | --- | --- |
| 2026-12-05 | R-AGT-01 | Mapa provisional sin framework | Estado previo |
| 2026-12-06 | — | Capacitor + Vite + React | Sustituye Electron; plazo bootcamp |
| 2026-12-06 | — | Ionic React descartado | Tailwind + daisyUI (bootcamp) |
| 2026-12-06 | — | Pruebas: navegador + emulador Android | Físico e iOS pendientes de medios |
| 2026-12-09 | R-ERR-05 | `Result` y catálogo de dominio | Una sola forma de entrega en el cliente |
| 2026-12-09 | R-PAR-08 | Casos de uso como funciones | Intensidad proporcional al cliente |
| 2026-12-09 | — | Tailwind por plugin de Vite | Instalación vigente de Tailwind y daisyUI |
| 2026-12-09 | — | Fronteras con dependency-cruiser | El scaffold fija la herramienta y el comando |
| 2026-12-09 | — | pnpm + override `tar` 8.0.2 | Instalaciones reproducibles; auditoría sin hallazgos en `tar` |
| 2026-12-09 | — | Tema daisyUI `pauta` | Identidad sanitaria; modo claro fijo; ver [STYLE.md](STYLE.md) |
| 2026-12-11 | — | Texto del envase en el dispositivo | ML Kit 16.0.1 empaquetado; la imagen se descarta; web e iOS sin reconocimiento |
