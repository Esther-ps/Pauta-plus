# Arquitectura de pauta+

Mapa técnico de capas, integraciones y decisiones de implementación. Las **normas** del stack, la arquitectura, persistencia, recordatorios, límites sanitarios y metodología están en [CONSTITUTION.md](CONSTITUTION.md). Objetivo y alcance funcional del producto: [README.md](../README.md).

Estas rutas son la referencia válida para ubicar archivos. El stack del cliente está **aprobado** en la constitución: Capacitor, React, TypeScript, Vite, Tailwind CSS, daisyUI, Zustand, SQLite, Vitest y, de forma opcional, `posthog-js` para métricas técnicas del escaneo. Comandos de instalación, build, pruebas, sync Android y, en macOS, sync iOS: [COMMANDS.md](COMMANDS.md); arranque rápido: [README.md](../README.md#arranque).

## Alcance implementado vs pendiente (entrega actual)

| Estado | Ámbito |
| --- | --- |
| **Implementado** | Desarrollo **funcional** del MVP acordado y **acabado visual** (tema `pauta`, barra inferior Hoy / Medicación / Vademécum / Historial / Ajustes); capas bajo `src/`; SQLite/SQL.js; CIMA REST; ML Kit en Android (OCR + códigos EAN-13 y Data Matrix); Vision en iOS (`VNRecognizeTextRequest`, `VNDetectBarcodesRequest`, EAN-13 y Data Matrix) con registro en el bridge; recordatorios con aplazamiento; consentimiento `privacy-v2`; revisión humana del borrador del envase; **informe PDF** local; observabilidad opcional del escaneo en PostHog (métricas `scan-telemetry-v2` en Android e iOS; imágenes de evaluación `scan-evaluation-image-v1` si el build interno de Android lo habilita). Proyecto `ios/` en el mismo repositorio: arranque, SQLite local, flujos compartidos, avisos locales y reconocimiento del envase. |
| **Pendiente** | Validación en **dispositivo Android físico** (OCR con cámara, recordatorios en background prolongados). Emulador **Pautaplus** (galería): medicamentos y CIMA contrastados en muestra; suplementos mejorables. Validación del proyecto iOS en simulador: no consta. Validación del reconocimiento en iPhone: pendiente ([validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md)). |
| **Fuera de alcance** | Backend/sincronización; diario de síntomas; PDF nativo en iOS; publicación en App Store. |

Carta funcional para usuarios y tabla resumida: [USAGE.md](USAGE.md#estado-del-mvp-v100).

## Stack tecnológico aprobado

| Capa del producto | Tecnología | Notas |
| --- | --- | --- |
| Cliente UI | React + TypeScript + Tailwind CSS + daisyUI | Componentes y páginas en `src/presentation/`; sin lógica de negocio |
| Build / dev server | Vite | `pnpm run dev` para pruebas en **navegador**; build hacia carpeta web de Capacitor (`dist` o la que fije el scaffold) |
| Gestor del cliente | pnpm | Versión en `packageManager`; lockfile `pnpm-lock.yaml`; `.npmrc` con `package-manager-strict` |
| Nativo | Capacitor (`android/` e `ios/`) | `pnpm run cap:sync` sigue en Android. `cap:sync:ios` es de macOS con Xcode y CocoaPods. `@capacitor/ios` 9.1.1. Identificador `plus.pauta.app` |
| Estado | Zustand | Stores de UI o capa acordada por tarea; dominio sin Zustand |
| Estilos | Tailwind + daisyUI | Tema `pauta` en `src/presentation/theme/pauta-daisyui.css`; guía [STYLE.md](STYLE.md); mobile first |
| Persistencia | SQLite | Plugin de comunidad (p. ej. `@capacitor-community/sqlite`); no usar Preferences para el modelo principal |
| Recordatorios | `@capacitor/local-notifications` + scheduler nativo Android | iOS programa con el calendario local: una repetición para la diaria o semanal indefinida ya empezada, y avisos sueltos para el resto. Android conserva el scheduler nativo. La web no programa. |
| Ciclo de vida | `@capacitor/app` | Reconciliar schedules al volver al primer plano |
| Cámara | `@capacitor/camera` | Foto del envase en Android e iOS |
| Reconocimiento de texto | `com.google.mlkit:text-recognition` 16.0.1 en Android; Vision `VNRecognizeTextRequest` en iOS | ML Kit: modelo latino empaquetado en el APK. Vision: marco del dispositivo, sin servicio de pago |
| Códigos de barras del envase | `com.google.mlkit:barcode-scanning` 17.3.0 en Android; Vision `VNDetectBarcodesRequest` en iOS | EAN-13 y Data Matrix. El recorte por cuadrantes es de ML Kit |
| Tests | Vitest | Unitarios y de aplicación/dominio; UI en navegador en desarrollo |
| Información farmacológica | API CIMA-AEMPS | Vademécum y búsqueda desde el envase; red solo durante esa consulta |
| Informes PDF | `jspdf` + `jspdf-autotable` | Generación A4 en cliente; sin servidor ni telemetría del contenido |
| Telemetría del escaneo | `posthog-js` | Opcional y desactivada por defecto; Android e iOS; consentimiento `scan-telemetry-v2`; `VITE_POSTHOG_HOST` en la región EU; sin clave o sin host el adaptador no envía. Las imágenes de evaluación siguen en el canal interno de Android |
| Ficheros y compartir (Android) | `@capacitor/filesystem`, `@capacitor/share` | Escribir el PDF en caché y abrir el selector del sistema; navegador: descarga con `Blob` |

**Sustituciones respecto a planes anteriores:** Electron (descartado) → Capacitor; Ionic React → **Tailwind CSS + daisyUI** (stack de diseño acordado, menor curva de aprendizaje).

**Validación de versiones:** al inicializar el proyecto, alinear `@capacitor/core`, plugins oficiales, Vite, React, Tailwind, daisyUI y el plugin SQLite elegido. Registrar versiones fijadas en el plan de la tarea de scaffold.

**Excluido inicialmente:** Ionic, NestJS, PostgreSQL, Docker, Auth0, backend propio, app de escritorio.

## Plataformas y entorno de prueba

- **Mobile first** en diseño y layouts (Tailwind responsive / contenedor móvil en navegador).
- **Navegador:** desarrollo y pruebas funcionales de UI y flujos sin APIs nativas (o con mocks). El reconocimiento del envase no está disponible.
- **Emulador Android:** pruebas Capacitor, SQLite nativo, notificaciones y lectura del envase en la medida que el emulador lo permita.
- **Dispositivo Android físico:** validación sistemática **pendiente**; el emulador cubre parte del contraste nativo (metodología en «Sistema de recordatorios» y [CONSTITUTION.md](CONSTITUTION.md) §10.6).
- **iOS:** proyecto presente en el mismo repositorio. Abrir y ejecutar exige macOS y Xcode. Preparar el proyecto exige CocoaPods. La persistencia nativa es `openCapacitorSqlite`, con `iosDatabaseLocation` `Library/CapacitorDatabase` y sin cifrado. `recognitionAvailable()` es verdadero. El reconocimiento del envase usa Vision en el dispositivo. La validación en iPhone de ese flujo no consta hecha. El PDF nativo sigue en Android. iOS programa avisos locales con `@capacitor/local-notifications`. Datos ficticios en desarrollo.

## Contexto de arquitectura

- Una aplicación cliente; almacenamiento **local** sin backend en el MVP.
- Organización **solo por capa** bajo `src/`.
- Priorizar **simplicidad** y mantenibilidad; evitar sobreingeniería.
- Dominio y aplicación independientes de React, Tailwind, SQLite y plugins Capacitor; la infraestructura implementa puertos.

## Persistencia (implementación)

- Plugin de comunidad SQLite en móvil; ver tabla de stack arriba.
- **Historial:** SQLite guarda el nombre del producto, la dosis y la unidad de cada toma con su fecha y hora previstas y, para las realizadas, la hora real. Cada fila de `intakes` incluye `intake_origin` (`scheduled` | `as_needed`), `schedule_kind_at_record` y `occurrence_seq` (varias tomas a demanda el mismo día comparten fecha y hora civil con secuencias distintas). La clave primaria es `(schedule_id, planned_date, planned_time, occurrence_seq)`; las tablas de aplazamiento y apertura de aviso siguen usando la tripleta programada (`occurrence_seq` 0). Las versiones locales delimitan la vigencia por instante. Cuando cambia una pauta o producto, una transacción conserva las ocurrencias vencidas o resueltas y retira las pendientes futuras afectadas junto con sus referencias de aviso. La generación posterior usa la configuración vigente. El borrado global elimina las tomas, las versiones y las referencias de avisos en la misma transacción que el catálogo, el consentimiento de privacidad y la fila de `optional_consent`. Ese borrado local no alcanza eventos ya recibidos por PostHog.
- **Pautas:** tabla `schedules` con `schedule_kind` (`continuous`, `temporary`, `single_dose`, `as_needed`, `cyclic`) y `cycle_json` nullable (`on_off` con `onDays` / `offDays`). Las bases antiguas reciben backfill idempotente en `migrateUserSchema` a partir de `frequency` y `end_date`. Las versiones históricas en `schedule_versions.schedule_json` guardan el mismo corte.
- **Deduplicación:** repositorios y casos de uso deben evitar registros duplicados en flujos de alta y sincronización de schedules.
- **Desarrollo en navegador:** SQL.js usa `sql-wasm.wasm` en `public/assets/` y guarda la base exportada en IndexedDB. Android e iOS mantienen SQLite nativo mediante `@capacitor-community/sqlite` y `openCapacitorSqlite` (base `pauta`, cifrado desactivado, versión 1). En iOS, `capacitor.config.ts` fija `iosDatabaseLocation` en `Library/CapacitorDatabase`. Los repositorios en `src/infrastructure/**` implementan los mismos puertos de dominio.
- **Android — copias de seguridad del sistema:** `android:allowBackup="false"` en `AndroidManifest.xml` para que los datos de la app (SQLite y preferencias de la aplicación) no entren en el backup automático de Android/Google. No sustituye el riesgo de pérdida por **desinstalación** ni por borrado manual de datos de la app.
- **iOS — copia automática:** el directorio `Library/CapacitorDatabase` queda fuera de la copia automática. No hay SQLCipher ni copia restaurable de SQLite. **Desinstalar** puede borrar la base.

## Mapa de capas

| Rol | Ruta o glob | Notas |
| --- | --- | --- |
| Presentación | `src/presentation/**` | Páginas React, rutas, formularios, componentes daisyUI, stores Zustand de UI |
| Aplicación | `src/application/**` | Casos de uso |
| Dominio | `src/domain/**` | Entidades, reglas, puertos |
| Infraestructura | `src/infrastructure/**` | SQLite, CIMA, adaptador de avisos locales, adaptador de imagen del envase, adaptador PostHog del escaneo y renderer PDF (`src/infrastructure/reports/`) |
| Shared | `src/shared/**` | Utilidades sin negocio; p. ej. `format-civil-date.ts` (`DD/MM/AA`) y `civil-calendar.ts` (rejilla mensual) usadas por presentación e informes PDF |
| Platform | `src/platform/**` | Envoltorios finos sobre APIs Capacitor |
| Raíz de composición | `src/main.tsx` | Montaje React, proveedores, import de estilos globales Tailwind |
| Pruebas | `src/**/*.test.ts`, `src/**/*.spec.ts` | Vitest |
| Proyectos nativos | `android/**`, `ios/**` | Gradle en Android (permisos de notificación y alarmas; plugin de reconocimiento de envase con ML Kit). `ios/` registra el plugin Vision en el bridge; la organización bajo `src/` sigue solo por capa |
| Estilos globales | `src/index.css` | Importa Tailwind y el tema `pauta` |
| Identidad visual | `src/presentation/theme/` | Tokens de marca centralizados (daisyUI) |

## Módulos

Organización solo por capa. La gestión de pautas reúne el modelo y el puerto de repositorio en `src/domain/schedules/`, los casos de uso en `src/application/schedules/`, el repositorio SQLite en `src/infrastructure/schedules/` y las pantallas en `src/presentation/schedules/`. Los tipos de pauta y el registro manual a demanda se detallan en la sección siguiente. La lectura del envase sigue el mismo corte: `src/domain/scan/`, `src/application/scan/`, `src/infrastructure/scan/`, `src/platform/scan/` y `src/presentation/scan/`. El informe PDF del historial usa `src/domain/intakes/` y `src/domain/reports/` (modelo y puertos de render y entrega), `src/application/intakes/` (`buildMedicationReport`, `renderMedicationReportPdf`), `src/infrastructure/reports/` (renderer jsPDF), `src/platform/reports/` (descarga web y guardar o compartir en Android) y `src/presentation/intakes/` (`IntakesScreen`). `src/app-bootstrap.ts` conecta los casos de uso con los repositorios de consentimiento, productos y pautas, el cliente CIMA, el adaptador de imagen del envase, el adaptador opcional de telemetría del escaneo, el renderer y la entrega del informe, y el vademécum en presentación. El consentimiento `scan-telemetry-v2` vive en `src/domain/consent/scan-telemetry-purpose.ts`, los casos de uso en `src/application/consent/` y el repositorio en `src/infrastructure/consent/sqlite-optional-consent-repository.ts` (tabla `optional_consent`, aparte de `consent_state`).

## Tipos de pauta y tomas

El producto distingue cinco **tipos visibles** (en UI y documentación de uso; p. ej. **Crónico** para `continuous`). El dominio los representa con `scheduleKind` en `src/domain/schedules/schedule-kind.ts` y validación en `schedule.ts`.

| `scheduleKind` | Comportamiento principal |
| --- | --- |
| `continuous` | Sin fecha de fin al crear; **Finalizar pauta** (`finalizeSchedule`) fija `endDate`, cierra la versión vigente y reconcilia avisos (igual que otra edición con corte). |
| `temporary` | Inicio y fin obligatorios. |
| `single_dose` | Alta nueva: una fecha y un horario; legado `frequency: once` con varios horarios se lee sin migrar filas históricas. |
| `as_needed` | Sin horarios ni generación de `pending`; registro con `recordAsNeededIntake`; panel **Hoy** lista pautas activas y no cuenta esas tomas en el cumplimiento (`intake-summary`). |
| `cyclic` | Patrón `cyclePattern` on/off desde `startDate`; calendario y recordatorios omiten días de reposo (`matchesDay`, `findNextReminder`, `ReminderCalendar.java`). |

- **Aplicación:** `registerSchedule`, `editSchedule`, `finalizeSchedule`, generación de tomas (`ensureIntakesThrough` / `listScheduledIntakes`), `recordAsNeededIntake`, informe PDF (`buildMedicationReport`, etiquetas en `medication-report-labels.ts`).
- **Presentación:** selector de tipo en `ScheduleForm.tsx`, acción Finalizar en `SchedulesScreen.tsx`, bloque a demanda en `IntakesScreen.tsx`; textos en `schedule-content.ts`.
- **Migración:** `src/infrastructure/sqlite/migrate-user-schema.ts` añade columnas, rellena `schedule_kind` y, si hace falta, reconstruye `intakes` con los campos históricos.

## Integración CIMA-AEMPS

Consulta documental de medicamentos autorizados en España. **CIMA-AEMPS** es una fuente pública; el catálogo local, las pautas y el panel siguen operativos sin red. El vademécum y la búsqueda CIMA desde el envase requieren internet durante la consulta. El registro manual del catálogo no la necesita. Las peticiones HTTP llevan parámetros públicos de búsqueda; el operador del servicio puede registrar esos términos y la **dirección IP** (y otros metadatos de conexión) según sus condiciones. No se envían pautas ni historial. Licencias y condiciones frente al código Apache del repo: [THIRD_PARTY.md](THIRD_PARTY.md).

### Capas

- **Dominio** (`src/domain/cima/`): modelos de búsqueda, resumen y detalle; puerto `CimaMedicinesPort`; mapeo del detalle a borrador de producto. Sin tipos del JSON de CIMA.
- **Infraestructura** (`src/infrastructure/cima/`): cliente REST contra `https://cima.aemps.es/cima/rest/` (`medicamentos`, `medicamento`); mapeo JSON → dominio; pruebas con respuestas grabadas.
- **Aplicación** (`src/application/cima/`, `src/application/products/register-product-from-cima.ts`): `findCimaMedicines`, `findCimaMedicine` y alta confirmada con anti-duplicado por `nregistro`.
- **Presentación** (`src/presentation/vademecum/`): búsqueda, detalle, confirmación y textos por `kind` y `code`; sin `fetch` ni imports de infraestructura.

`src/app-bootstrap.ts` crea el cliente REST (puerto dominio) y pasa los callbacks a `AppRoot`.

### Catálogo

- Los productos dados de alta desde el vademécum guardan `cima_nregistro` en SQLite para evitar duplicados activos del mismo registro CIMA. El alta manual no exige ese vínculo.

### Privacidad en peticiones salientes

- Las llamadas a CIMA solo incluyen parámetros públicos de búsqueda o identificadores de medicamento (`nombre`, `practiv1`, `cn`, `nregistro`, `pagina`). No se envían pautas, historial de tomas, identificadores locales de producto, tokens de aviso ni estado de consentimiento. La búsqueda que sale del texto del envase usa esos mismos parámetros. Pueden registrarse en servidor los términos buscados y la **IP** de origen de la conexión.

## Reconocimiento de envase

En Android y en iOS, el catálogo y el vademécum leen el texto y, cuando la foto lo permite, **códigos de barras** (EAN-13 y Data Matrix) en el dispositivo. Android usa ML Kit. iOS usa Vision. La persona revisa el borrador, elige una coincidencia de CIMA y confirma el alta, o completa el registro manual si no hay red, si no hay ficha o si no elige una ficha de CIMA. Esa alta deja el medicamento en el catálogo. La pauta se configura aparte.

- **Dominio** (`src/domain/scan/`): borrador del envase (`build-medicine-box-label.ts`), parseo de lecturas de código (`parse-medicine-box-barcodes.ts`), fusión OCR + barcode (`merge-medicine-box-label-from-sources.ts`), prioridad de búsqueda CIMA (`build-cima-search-from-label.ts`) y puerto `MedicineBoxImagePort`. Los códigos `scan.*` viven en `src/domain/errors/catalog.ts`.
- **Aplicación** (`src/application/scan/`): captura, reconocimiento (OCR + barcode), descarte del fichero, búsqueda a partir del borrador revisado y `enrichLabelFromCimaPage` (solo rellena campos vacíos cuando CIMA devuelve **un** resultado por búsqueda `cn`).
- **Infraestructura** (`src/infrastructure/scan/create-medicine-box-image-adapter.ts`): implementa el puerto. `recognitionAvailable()` es verdadero en Android y en iOS. En el navegador el adaptador no abre la cámara ni el plugin.
- **Platform** (`src/platform/scan/`): `@capacitor/camera` obtiene la foto en Android y en iOS; el puente llama al plugin de la plataforma.
- **Presentación** (`src/presentation/scan/`): `MedicineBoxScanSession.tsx` orquesta el flujo desde `ProductsScreen` y `VademecumScreen`; revisión y UI. Recibe callbacks desde `src/app-bootstrap.ts` y no importa dominio, infraestructura ni platform.
- **Nativo Android:** `MedicineBoxRecognizerPlugin` en `android/app/src/main/java/plus/pauta/app/`, registrado en `MainActivity`. Dependencias empaquetadas: `com.google.mlkit:text-recognition` 16.0.1 (latino) y `com.google.mlkit:barcode-scanning` 17.3.0 (EAN-13 y Data Matrix), sin descarga de modelos desde Play Services. El barcode se analiza en imagen completa y, si no hay Data Matrix, en recortes centrados y por cuadrantes (`MedicineBoxBarcodeRegionScanner`) por la exigencia de ML Kit de que el símbolo intersecte el centro del bitmap; el **OCR sigue usando la foto completa**. El JSON al puente incluye `rawText`, `barcodes[]` (`format`, `rawValue` efímeros) y `barcodeDiag` (banderas sin payload GS1).
- **Nativo iOS:** `MedicineBoxRecognizerPlugin` en `ios/App/App/`, registrado en el bridge desde `MedicineBoxBridgeViewController` (`capacitorDidLoad`, `bridge.registerPluginInstance`). No entra en `packageClassList`. `VNRecognizeTextRequest` recorre la imagen completa y `VNDetectBarcodesRequest` se limita a EAN-13 y Data Matrix. El JSON usa las mismas claves. `regionCropAttempted` y `regionCropDataMatrix` quedan en falso: el recorte por cuadrantes sigue siendo de ML Kit. Rechaza `Image too large`, `Recognition already in progress` y `Recognition cancelled`.

### Códigos de barras y fusión con OCR

`parseMedicineBoxBarcodes` acepta lecturas `ean_13` | `data_matrix` del adaptador. Valida el **checksum EAN-13** donde aplica. El CN solo se extrae de **NTIN farmacéutico** (`847000` en EAN-13 o `0847000` en GTIN-14), del AI GS1 **712** (código nacional de siete dígitos con control) o de equivalentes documentados en [validation/barcode-scan-matrix.md](validation/barcode-scan-matrix.md); un EAN comercial español `84…` **no** implica CN. En **Data Matrix**, `parseGs1ElementString` respeta longitudes fijas y separadores FNC1; no se persisten ni envían a telemetría lote, serie, caducidad ni el payload completo. Varias lecturas con CN distintos marcan ambigüedad.

`mergeMedicineBoxLabelFromSources` combina OCR y barcode: un CN barcode fiable **sustituye** un CN OCR vacío cuando no hay conflicto. Si OCR y barcode discrepan, o hay varios CN barcode, el borrador deja el código nacional **vacío** (`nationalCodeResolutionRequired`) hasta que la persona elige un candidato. Esa elección desbloquea CIMA. **Registrar manualmente** sin esa elección no copia el CN dudoso al alta. Editar el campo a mano no resuelve el conflicto ni desbloquea CIMA. Si el OCR falla por texto vacío pero hay CN barcode fiable, el reconocimiento sigue siendo válido con borrador OCR vacío.

**Contraste manual (2026-12-22):** en dispositivo físico se validaron EAN-13 NTIN, derivación de CN desde NTIN impreso (OCR), búsqueda CIMA por CN y nombre (incl. corrección manual del nombre OCR en Ferplex). La **decodificación directa** del Data Matrix (BC-DM-04) sigue **pendiente**. Los GTIN sin regla NTIN/712 cerrada quedan para el Nomenclátor offline. Detalle por caso: [validation/barcode-scan-matrix.md](validation/barcode-scan-matrix.md).

**Diagnóstico en revisión:** el panel `BarcodeScanDiagPanel` solo aparece si `VITE_SCAN_EVALUATION_DIAG=true` y el manifiesto **no** es canal `production` (`isScanLocalDiagEnabled`); la APK de tienda no muestra banderas de escaneo. Las banderas del Data Matrix indican AI 01, AI 712, prefijo NTIN `0847000`, dígito de control, separador GS y un motivo cerrado de descarte del CN. No muestran ni envían valores, lote, serie, caducidad ni fotografías. En iPhone, el 2027-01-02, un Data Matrix NTIN propuso el código nacional tras incluir en el dígito de control la suma ponderada 27 del prefijo `847000`. El fallo previo marcaba `ntin_check_digit_invalid` con AI 01, ese prefijo y separador GS. CIMA consultó y autocompletó esa revisión. La telemetría y la regresión física de Android siguen pendientes ([validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md)).

### Borrador del envase y enlace con CIMA

Tras `normalizeMedicineBoxOcrText`, `buildMedicineBoxLabel` obtiene hasta cinco campos (nombre comercial, principio activo, concentración, presentación, código nacional) y conserva las líneas leídas. Cada campo solo se rellena si hay **una** evidencia no ambigua en el texto (misma regla para concentración, presentación y nombre).

**Código nacional:** si el OCR muestra **PC**, **GTIN** o **NTIN** farmacéutico (`0847000…` / `847000…`), se deriva el CN con las mismas reglas NTIN que el barcode (`extract-national-code-from-ocr-pharma-identifier.ts`), sin usar lote, serie ni caducidad. Después se buscan todas las apariciones etiquetadas por línea y también etiqueta y valor en **líneas consecutivas** (`CN` / `Código nacional` en una línea y dígitos en la siguiente). Fragmentos con letras mezcladas a dígitos cuentan como CN ilegible (no se corrigen). Separadores y un posible séptimo dígito de control se normalizan a seis dígitos para `cn`. Códigos distintos o CN etiquetado incompleto → campo vacío, sin usar lote/caducidad (incluso si la etiqueta `Lote` y el número van en líneas separadas). Sin etiqueta CN, el formato impreso `728979:1` (seis dígitos, dos puntos, dígito de control, con ruido OCR opcional) tiene prioridad sobre otros bloques de seis dígitos en líneas distintas. Además se recorre el texto línea a línea (también con otras palabras en la misma línea si solo hay un candidato de seis dígitos), admite `712 729`, `712729-4` en líneas solo numéricas y excluye lote/caducidad, cantidad del envase, códigos de barras largos y líneas tras etiqueta `Lote`; varios candidatos distintos sin formato `NNNNNN:d` → vacío.

**Otros campos:** `medicine-box-ocr-line-roles.ts` marca lote, caducidad, serie/NS, CN/PC/NTIN/GTIN y sus valores (incluida línea siguiente), conservación, fabricante, advertencias y textos administrativos como logística (no cuentan para nombre ni composición). Concentración vía `resolveMedicineBoxConcentration` (unidades delimitadas; compuestos `5 mg/ml`, `100 mg/5 ml`; cantidades de envase y `envase de N …` excluidas; mismo valor repetido en formato equivalente, p. ej. `500 mg` / `500mg` → válido; dos dosis distintas → vacío). Presentación: cantidad + forma (`30 comprimidos`, `envase de 30 cápsulas`), cantidad y forma en líneas consecutivas (`30` + `cápsulas`), forma en línea adyacente o una sola forma no ambigua con límites de palabra (suplementos). Principio activo: `Principio activo`, `Composición`, `Ingredientes` con continuación multilínea hasta presentación o logística; sin etiqueta y sin evidencia clara → vacío. Nombre comercial: hasta tres líneas consecutivas de cabecera. La segunda puede ser un subtítulo corto; la tercera solo si es un subtítulo comercial reconocible (`complejo`, `suplemento alimenticio`, etc.). No se unen concentración, principio activo, logística ni otro nombre de producto. Si queda otro candidato de producto fuera de esa cabecera, el nombre comercial queda vacío.

`buildCimaSearchFromLabel` usa el borrador **tras revisión en pantalla**. Con **una** fila CIMA en respuesta a `cn`, `enrichLabelFromCimaPage` aporta datos CIMA; `medicine-box-review-state` guarda procedencia (`ocr` / `user` / `cima`), no pisa campos editados, revierte lo derivado de CIMA si cambia el CN y `MedicineBoxScanSession` invalida búsquedas pendientes al volver a revisión o cancelar el escaneo, descartando respuestas obsoletas por generación. La persona sigue eligiendo fila o registrando manualmente. Regresión automatizada: tests citados. Contraste manual (galería Pautaplus, `dda24f8`): medicamentos probados OK en CN/concentración/presentación/CIMA y modo avión; cámara física y conjunto IMG-01…20 completos pendientes; suplementos pendientes de contraste.

La imagen del intento sirve al reconocimiento local (ML Kit en Android, Vision en iOS y, si aplica, medición de calidad en canvas muestreado) y se descarta del flujo de producto al reconocer, repetir, cancelar o salir. No persiste en SQLite ni se envía a CIMA como imagen. En iOS `scanEvaluationImagesEnabled` queda en falso y no se encola JPEG de evaluación. **Excepción (solo canal interno de Android):** si el manifiesto empaquetado declara `releaseChannel` `internal_evaluation` (vía `build:scan-evaluation`, alineado con Gradle `PAUTA_INTERNAL_SCAN_EVAL=true`), el proyecto PostHog EU está configurado y los consentimientos `scan-telemetry-v2` y `scan-evaluation-image-v1` están activos, una JPEG re-encodada del intento puede encolarse hacia PostHog (`scan_evaluation_image`). En el **canal público** (`production`, `plus.pauta.app`) el cliente bloquea ese envío aunque `VITE_SCAN_EVALUATION_IMAGES` figure en el manifiesto. Sin todas las condiciones del canal interno, no hay salida de fotografía hacia pauta+. Las fronteras entre capas se comprueban con `pnpm run check:boundaries`.

### Guardrails de recursos y seguridad (OCR)

- **Dominio** (`medicine-box-ocr-guardrails.ts`): constantes de tamaño, tiempo e intentos; `normalizeMedicineBoxOcrText` antes de `buildMedicineBoxLabel`.
- **Infraestructura** (`create-medicine-box-image-adapter.ts`): un reconocimiento en vuelo, tiempo máximo de espera al plugin, normalización del `rawText`.
- **Platform** (`capacitor-medicine-box-camera.ts`): tope de resolución y calidad de captura; `correctOrientation: true` en `@capacitor/camera` antes del reconocimiento.
- **Nativo** (`MedicineBoxRecognizerPlugin.java` y `MedicineBoxRecognizerPlugin.swift`): rechazo por tamaño o resolución de fichero y mutex de reconocimiento. El tope es 12 MiB y 4096 px por lado en las dos plataformas.
- **Presentación** (`MedicineBoxScanSession.tsx`): tope de intentos por sesión; fase `busy` evita acciones paralelas en UI.

Detalle orientativo de amenazas: [security.md](security.md).

### ML Kit — medidas de privacidad y limitaciones

- El reconocimiento (texto y códigos) es **local**; no se envía la imagen a un servicio en la nube de pauta+.
- Los [términos de ML Kit](https://developers.google.com/ml-kit/terms) permiten a Google recibir métricas o metadatos del SDK; las versiones empaquetadas **no** documentan un opt-out total.
- **Medida implementada:** en `AndroidManifest.xml` se eliminan (`tools:node="remove"`) servicios/receptores fusionados de **DataTransport** asociados a la subida de métricas (comentario en `android/app/build.gradle`).
- **Limitación:** el proyecto **no** garantiza ausencia de todo tráfico de red hacia Google durante el uso de ML Kit sin una captura o auditoría de red específica. No afirmar «cero telemetría» en documentación de producto sin esa evidencia.

### Telemetría técnica del escaneo

En Android y en iOS, con reconocimiento disponible, la sesión puede registrar observaciones de dominio: `session_started`, `attempt_failed`, `attempt_succeeded`, `session_cancelled`, `session_failed` y `session_completed`. La web no genera esas observaciones. El envío exige el mismo consentimiento `scan-telemetry-v2` y las dos variables `VITE_POSTHOG_KEY` y `VITE_POSTHOG_HOST`.

- **Dominio** (`src/domain/scan/medicine-box-scan-telemetry.ts`, `medicine-box-scan-telemetry-port.ts`, `count-recognized-medicine-box-fields.ts`, `medicine-box-image-quality.ts`): tipos, validación de claves, `fieldFillRate` (campos con texto sobre cinco) y métricas técnicas de imagen (nitidez, luminosidad, contraste, sobreexposición, dimensiones, tamaño y líneas detectadas) enlazadas por `attemptId` aleatorio por intento de reconocimiento. Un fallo de CIMA no entra en este canal.
- **Aplicación** (`src/application/scan/record-medicine-box-scan-telemetry.ts` y los casos de uso de consentimiento): valida la observación de dominio y delega en el puerto; grant/withdraw/find de `scan-telemetry-v2` en SQLite (v1 no autoriza propiedades nuevas).
- **Infraestructura** (`src/infrastructure/scan/measure-medicine-box-image-quality.ts`, `create-medicine-box-image-adapter.ts`, `create-medicine-box-scan-telemetry.ts`): análisis local de la imagen en el WebView (canvas muestreado hasta 512 px por lado, sin buffer a resolución completa ni subida de píxeles), medición antes del plugin de reconocimiento; un fallo o tiempo agotado de la medición no bloquea el OCR; comprueba consentimiento activo y variables antes de enviar. `posthog-js` con el host configurado, autocaptura y grabación de sesión desactivadas, pageviews desactivados, `capture_exceptions: false`, `person_profiles: 'never'`, `persistence: 'memory'` y sin `identify`. `before_send` conserva las propiedades de la observación, `token` y `distinct_id` para ingestión, una lista cerrada de metadatos del SDK y fija `$geoip_disable: true`; el resto de claves `$*` se descartan. Si `capture()` devuelve `undefined`, no se vacía la cola y `record` responde con error técnico. La cola de reintento es memoria de la carga del WebView; al retirar el consentimiento se vacía y se llama a `opt_out_capturing`. Un fallo o una demora del cliente deja igual la fase del escaneo y el código visible.
- **Presentación:** `MedicineBoxScanSession` emite las observaciones en los puntos de inicio, intento y cierre. Privacidad y Ajustes conceden y retiran el mismo consentimiento.
- **Composición:** `src/app-bootstrap.ts` crea el adaptador con el entorno Vite y la lectura del consentimiento.

La lista cerrada de propiedades, «Discard client IP data» en el proyecto PostHog y los límites de borrado están en [CONSTITUTION.md](CONSTITUTION.md) y [THIRD_PARTY.md](THIRD_PARTY.md). Langfuse no recibe estas observaciones.

### Imágenes de evaluación del escaneo (PostHog)

Canal **opcional**, **distinto** de las métricas y **restringido al build interno** (`internal_evaluation`, `plus.pauta.app.scaneval`): evento `scan_evaluation_image` hacia el endpoint `/batch/` de PostHog (no pasa por la cola de `posthog-js` ni por `before_send` de métricas; el SDK bloquea ese nombre de evento en `before_send`). En el canal público la imagen solo se procesa y descarta en dispositivo.

- **Canal público (`production`):** métricas técnicas opcionales (sección anterior); **sin** imágenes de evaluación.
- **Canal interno (`internal_evaluation`):** además de las condiciones de métricas, manifiesto y Gradle alineados ([COMMANDS.md](COMMANDS.md)); `VITE_SCAN_EVALUATION_IMAGES` en el manifiesto del modo `scan-evaluation` **no** basta sin ese canal — el dominio ignora el flag en `production`.
- **Condiciones de envío de imagen:** Android; canal interno empaquetado; consentimientos `scan-telemetry-v2` y `scan-evaluation-image-v1`; proyecto EU con clave y host. iOS no cumple esa condición.
- **Dominio** (`medicine-box-scan-evaluation-image.ts`): payload con `attemptId`, esquema versionado, data URL JPEG acotado, bytes codificados, `outcome`, `errorCode` y `captureSource` opcional; límites de lado, calidad, tiempo de preparación y tamaño del data URL (`EVALUATION_IMAGE_*`).
- **Aplicación** (`enqueue-medicine-box-scan-evaluation-image.ts`, casos de uso de consentimiento): encola solo si los consentimientos y el build lo permiten.
- **Infraestructura** (`create-medicine-box-scan-telemetry.ts`, adaptador de evaluación): cola en memoria separada; `optOut` de telemetría vacía métricas e imágenes; retirar solo `scan-evaluation-image-v1` vacía la cola de imágenes sin desactivar métricas; reintento tras pérdida de red solo si ambos consentimientos siguen activos.
- **Presentación:** mismos interruptores en Privacidad y Ajustes (etiquetas en `privacy-content.ts` y `settings-content.ts`).

Fuente de propiedades, conservación en PostHog y riesgos: [THIRD_PARTY.md](THIRD_PARTY.md). Para decodificar `evaluationImageDataUrl` en el equipo del mantenedor sin red, el repositorio incluye `tools/ocr-viewer/` (no forma parte de `dist/` ni de la APK).

## Exportación de informe PDF

Desde **Historial**, con consentimiento activo `privacy-v2` y el mismo intervalo (y producto opcional) del filtro, la persona puede generar un **informe de medicación y suplementación** en PDF. La montura del informe reutiliza historial y resumen del panel; la generación es **local**, no modifica SQLite ni los avisos, y no se presenta como cumplimiento del derecho de **portabilidad** del RGPD, como **copia de seguridad restaurable** de la base local ni como envío a profesionales sanitarios.

- **Dominio** (`src/domain/intakes/medication-report.ts`, `src/domain/reports/`): modelo `MedicationReport`, validación del intervalo y puertos `MedicationReportRenderer` y `MedicationReportDelivery`.
- **Aplicación** (`src/application/intakes/`): `buildMedicationReport` y `renderMedicationReportPdf`; mismos criterios de consentimiento y fechas que el historial.
- **Infraestructura** (`src/infrastructure/reports/jspdf-medication-report-renderer.ts`): jsPDF y AutoTable; A4 vertical, tablas multipágina y tipografía compatible con caracteres del español cuando haga falta.
- **Platform** (`src/platform/reports/medication-report-delivery.ts`): en navegador, descarga del PDF; en Android, `@capacitor/filesystem` y `@capacitor/share` tras confirmar que el archivo contiene información sanitaria.
- **Presentación** (`src/presentation/intakes/IntakesScreen.tsx`): exportar, vista previa y acciones de descarga o compartir vía callbacks desde `src/app-bootstrap.ts`.

## Framework

| Ruta impuesta | Rol | Restricción |
| --- | --- | --- |
| `android/**` | Proyecto Capacitor Android | Permisos de notificaciones y de cámara; plugin `MedicineBoxRecognizerPlugin` |
| `ios/**` | Proyecto Capacitor iOS | Mismo cliente web; persistencia `openCapacitorSqlite` sin cifrado en `Library/CapacitorDatabase`. Los avisos locales los programa `@capacitor/local-notifications`. El reconocimiento del envase usa Vision y se registra en el bridge. El PDF nativo sigue en Android |
| `vite.config.ts`, `index.html`, `tsconfig*.json` | Vite, Tailwind y TypeScript | `webDir` `dist`; `@tailwindcss/vite`; tipos Node en tests (`tsconfig.vitest.json`, `@types/node`) |
| `src/presentation/**` | React | Sin imports de dominio, infraestructura ni SQLite |

## Sistema de recordatorios

Puerto en dominio; adaptador en infraestructura; orquestación en aplicación; reglas e ids en dominio. La implementación programa avisos locales en Android y en iOS según las pautas activas guardadas en SQLite. El adaptador reutiliza Capacitor Local Notifications para permisos, publicación y navegación al aviso; un plugin Android pequeño mantiene las alarmas pendientes y restaura la programación al reiniciar el dispositivo.

### Comportamiento implementado

- Frecuencias diarias, varios horarios, días concretos de la semana, fechas de inicio/fin inclusivas y patrón cíclico on/off cuando `scheduleKind` es `cyclic`. Las pautas `continuous` sin `endDate` continúan mientras sigan activas. Las pautas `as_needed` no programan slots (`reconcileScheduleReminders` las omite).
- El alta, la edición, la finalización de una pauta crónica, la pausa, la reanudación y la eliminación reconcilian las alarmas locales. También lo hacen la edición, desactivación y eliminación de productos, la concesión y retirada del consentimiento y el borrado de datos locales. Reanudar una pauta válida de un producto activo programa sus próximos horarios. Cada regla programada en Android incluye `scheduleKind` y `cyclePattern` cuando aplica (`ReminderCalendar`).
- La reconciliación se ejecuta al iniciar y al volver la aplicación al primer plano. El panel vuelve a consultar el día, el historial y los resúmenes al reanudarse. Los avisos y alarmas pendientes se mantienen en el dispositivo y funcionan sin internet.
- El aviso en pantalla bloqueada muestra texto genérico. Su único dato de navegación es un UUID opaco generado en el dispositivo. La correspondencia con la ocurrencia se guarda en SQLite y se retira al cancelar, reemplazar o finalizar el aviso y al borrar los datos. El receptor Android y la aplicación exigen consentimiento activo para la finalidad `privacy-v2`. La aplicación abre Privacidad si falta esa aceptación. Cuando está vigente, resuelve el identificador localmente y abre el día de la toma, incluso si el panel ya estaba abierto en otro día. Una referencia desconocida o eliminada conduce al panel con un mensaje neutro.
- Si no se concede el permiso de notificaciones, la app informa en Ajustes y no programa avisos. Cuando Android no concede alarmas exactas, el scheduler usa alarmas no exactas.
- La programación evita duplicar el mismo horario y el receptor Android restaura alarmas válidas después del reinicio del dispositivo.
- La entrega y la apertura del aviso conservan el estado de la toma. La confirmación, omisión y rectificación se realizan mediante acciones explícitas en el panel o el historial.
- **Aplazamiento por ocurrencia (Android e iOS):** clave `scheduleId`, `plannedDate`, `plannedTime` e instante `postponedUntil` en SQLite; intervalos fijos 5, 10, 15 y 30 minutos. En iOS el aplazamiento sale del panel y de `reconcileScheduleReminders`. El aviso local de iOS no registra acciones `postpone_*` ni escribe `postponed-reminders.json`. Esas acciones y ese fichero son de Android. `postponeReminderOccurrence` persiste o reemplaza un único aplazamiento activo; `reconcileScheduleReminders` programa el disparo puntual, evita duplicados con la programación recurrente, elimina aplazamientos caducados o inválidos y cancela avisos al retirar consentimiento o perder permisos. El panel expone la hora aplazada sin alterar `plannedTime` ni el estado `pending`. Registrar o rectificar la toma a realizada u omitida borra el aplazamiento. En Android, las acciones `postpone_*` y las alarmas nativas (`PostponedReminderAlarms`, `ReminderPostponementsDb`) mantienen además la copia auxiliar en `postponed-reminders.json` para disparos puntuales hasta la entrega; el puente Capacitor y la reconciliación restauran aplazamientos tras cierre o reinicio.

### Metodología de validación

1. Las reglas de calendario y reconciliación se comprueban con Vitest; el navegador no entrega notificaciones nativas.
2. En **emulador Android** se contrastan, según el plan de cada tarea, programación y cancelación de avisos de pauta, privacidad del texto del aviso, entrega sin conexión, recuperación tras reinicio y apertura de la toma desde la notificación en sesiones manuales. La validación sistemática en **dispositivo físico** (incluidas alarmas exactas y ciclo de vida en hardware) sigue pendiente de prepublicación.
3. La programación de recordatorios de pauta se valida con pruebas automatizadas y sesiones manuales en emulador; no hay herramientas de prueba expuestas en la UI de producción.
4. iOS programa avisos locales con `@capacitor/local-notifications`. La validación en iPhone de los avisos sigue con filas pendientes. El reconocimiento de envase en iPhone no consta hecho ([validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md)). La validación en **dispositivo Android físico** sigue pendiente; no se garantiza comportamiento en hardware real hasta probarlo.
5. No documentar como garantizado un comportamiento nativo no contrastado en la plataforma usada.

### Restricciones conocidas (Android)

- Android 13+: permiso de notificaciones en el plugin.
- Alarmas exactas: `SCHEDULE_EXACT_ALARM` / ajustes de usuario; fallback a alarmas no exactas.
- Emulador: puede no reproducir fielmente segundo plano o fabricante; tratar como paso intermedio, no como certificación final.

### Restricciones conocidas (iOS)

- El proyecto `ios/` está en el repositorio. En esta fase cubre arranque, SQLite local (`openCapacitorSqlite`, `Library/CapacitorDatabase`, sin cifrado), flujos compartidos, recordatorios locales de pauta y reconocimiento del envase con Vision.
- El PDF nativo sigue en Android. ML Kit y las imágenes de evaluación siguen en Android. Los recordatorios locales de pauta, con aplazamiento, también están en iOS. Sin publicación en App Store.
- La base queda fuera de la copia automática. Desinstalar puede borrarla. No hay SQLCipher ni copia restaurable.
- Abrir y ejecutar exige macOS y Xcode. Preparar el proyecto exige CocoaPods. La validación del reconocimiento en iPhone no consta hecha. Datos ficticios en desarrollo.
- La cola pendiente de iOS admite 64 avisos. Una pauta diaria o semanal sin fecha de fin, ya empezada, usa una repetición de calendario (`UNCalendarNotificationTrigger`) y sigue en hora local aunque cambie la zona horaria. Una toma de una sola vez, una pauta con fecha de fin o un ciclo usa avisos sueltos con año, mes y día. Si la cola está llena, entra el aviso más próximo.
- Un aplazamiento sustituye solo esa ocurrencia. Los demás días de una repetición siguen en su hora. El día aplazado queda como aviso suelto y, después, en avisos sueltos de ese mismo día de la semana durante ocho semanas.
- Programar o entregar un aviso no consulta CIMA, PostHog ni otra red. El 2026-12-29 un aviso llegó con conexión y no en modo avión: la hora absoluta del plugin creaba un intervalo. Tras usar el calendario del dispositivo, el mismo día la dosis única y la pauta diaria llegaron en modo avión con la pantalla bloqueada. La cola llena y varios días con la aplicación cerrada siguen sin contrastar.
- Un aplazamiento queda confirmado solo cuando el aviso aplazado queda pendiente. Si no entra, la toma sigue en su hora.
- El payload del aviso lleva el token opaco. SQLite guarda la regla, la ocurrencia y el id del aviso para reconciliar y abrir la toma. En un aviso que se repite, abrir resuelve la ocurrencia con el reloj local.
- Retirar el consentimiento o borrar los datos locales cancela los avisos pendientes, retira los ya entregados del centro de notificaciones y vacía las reglas y aplazamientos que el planificador conserva en memoria. Cancelar una pauta también la saca de esa memoria: un aplazamiento activo no vuelve a programarla.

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
| 2026-12-06 | — | Capacitor + Vite + React | Sustituye Electron; entrega mobile |
| 2026-12-06 | — | Ionic React descartado | Tailwind + daisyUI (tema `pauta`) |
| 2026-12-06 | — | Pruebas: navegador + emulador Android | Físico e iOS pendientes de medios |
| 2026-12-09 | R-ERR-05 | `Result` y catálogo de dominio | Una sola forma de entrega en el cliente |
| 2026-12-09 | R-PAR-08 | Casos de uso como funciones | Intensidad proporcional al cliente |
| 2026-12-09 | — | Tailwind por plugin de Vite | Instalación vigente de Tailwind y daisyUI |
| 2026-12-09 | — | Fronteras con dependency-cruiser | El scaffold fija la herramienta y el comando |
| 2026-12-09 | — | pnpm + override `tar` 8.0.2 | Instalaciones reproducibles; auditoría sin hallazgos en `tar` |
| 2026-12-15 | — | Tema daisyUI `pauta` (Azul noche) | Identidad sanitaria; modo oscuro fijo; ver [STYLE.md](STYLE.md) |
| 2026-12-11 | — | Texto del envase en el dispositivo | ML Kit 16.0.1 empaquetado; la imagen se descarta; web e iOS sin reconocimiento |
| 2026-12-14 | — | Telemetría PostHog del escaneo, opcional | Consentimiento `scan-telemetry-v1` distinto de `privacy-v2`; envío solo con clave y host EU; cola en memoria; payload acotado en dominio y en `before_send` |
| 2026-12-19 | — | `scheduleKind` y origen histórico en intakes | Cinco tipos en el mismo formulario; PK de intakes con `occurrence_seq`; a demanda sin avisos ni cumplimiento; ver [USAGE.md](USAGE.md) |
| 2026-12-22 | — | Códigos de barras del envase | ML Kit barcode 17.3.0 bundled (EAN-13, Data Matrix); fusión con OCR y conflicto de CN en revisión; matriz [validation/barcode-scan-matrix.md](validation/barcode-scan-matrix.md) |
| 2026-12-27 | — | Plataforma iOS en el cliente compartido | `ios/**` presente; organización solo por capa, sin cambio. Persistencia `openCapacitorSqlite` sin cifrado y `iosDatabaseLocation` `Library/CapacitorDatabase`. Compuertas de escaneo, avisos y PDF siguen en Android |
| 2026-12-28 | — | Avisos locales en iOS | iOS programa con `@capacitor/local-notifications` y la reconciliación compartida. La cola admite 64 avisos y conserva los más próximos. El payload lleva solo el token. Con la app cerrada no se reponen las ocurrencias que quedan fuera de esa cola. Android conserva el scheduler nativo. La web no programa. La validación en iPhone no consta hecha |
| 2026-12-29 | — | Reconocimiento de envase en iOS con Vision | `VNRecognizeTextRequest` y `VNDetectBarcodesRequest` (EAN-13 y Data Matrix) en el dispositivo, registrados en el bridge. `recognitionAvailable()` es verdadero en Android y en iOS. La telemetría `scan-telemetry-v2` sale también en iOS con el mismo consentimiento. ML Kit, el recorte por cuadrantes y las imágenes de evaluación siguen en Android. El PDF nativo sigue en Android. La validación en iPhone queda en [validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md) |
