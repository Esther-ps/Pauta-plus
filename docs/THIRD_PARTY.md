# Condiciones de terceros y licencia del código propio

El **código fuente propio** de este repositorio se publica bajo [Apache License 2.0](../LICENSE). El aviso de copyright está en [NOTICE](../NOTICE). Esa licencia **no** cubre servicios, datos ni SDK de terceros integrados en el cliente.

## Código propio (Apache-2.0)

Aplica a los ficheros del repositorio salvo dependencias con su propia licencia (véase los manifiestos de Gradle/npm) y salvo el uso de APIs o SDK sujetos a condiciones del proveedor.

## CIMA-AEMPS (AEMPS)

- **Qué es:** API REST pública de información farmacológica oficial en España (`cima.aemps.es`).
- **Uso en pauta+:** búsqueda y ficha documental desde el vademécum; parámetros de consulta públicos (nombre, principio activo, código nacional, `nregistro`, paginación). No se envían pautas, historial ni identificadores locales de producto.
- **Datos que pueden registrar AEMPS/CIMA:** los términos de búsqueda y metadatos de conexión habituales en servicios HTTP, incluida la **dirección IP** del origen de la petición, según las condiciones y políticas publicadas por AEMPS/CIPS. pauta+ no controla el tratamiento que AEMPS aplique a esos datos.
- **Condiciones:** consulta la documentación y avisos legales vigentes en el sitio de CIMA-AEMPS antes de un uso distinto del previsto (consulta documental puntual desde la app).

## Google ML Kit Text Recognition

- **Qué es:** SDK `com.google.mlkit:text-recognition` 16.0.1 (modelo latino empaquetado en el APK de Android).
- **Uso en pauta+:** reconocimiento **local** del texto del envase; la imagen y el borrador revisado no se envían a CIMA como imagen. Los términos de Google para ML Kit pueden permitir contacto con Google para métricas, corrección de errores o metadatos del SDK; en la versión usada **no** hay bandera documentada para desactivar por completo ese comportamiento.
- **Medidas en el cliente:** eliminación del pipeline DataTransport fusionado en `AndroidManifest.xml` (véase comentario en `android/app/build.gradle`). **Limitación:** no se ha ejecutado en este proyecto una auditoría de red que demuestre la ausencia total de tráfico hacia Google en todos los escenarios; la documentación describe diseño e intento de bloqueo, no una garantía absoluta.
- **Condiciones:** [ML Kit terms](https://developers.google.com/ml-kit/terms) y documentación de privacidad de Google aplican al SDK; son independientes de Apache-2.0 del código propio.

## PostHog (métricas técnicas del escaneo)

- **Qué es:** biblioteca `posthog-js` en el cliente. El proyecto de destino se configura con `VITE_POSTHOG_KEY` y `VITE_POSTHOG_HOST`. Si falta una de las dos, el adaptador no envía.
- **Uso en pauta+:** observaciones técnicas del escaneo de envase en Android, y solo con el consentimiento `scan-telemetry-v2` concedido. Quien concedió solo `scan-telemetry-v1` debe volver a activar el toggle tras la actualización: la clave anterior no cubre las propiedades de calidad de imagen. El host de despliegue es la región EU, por ejemplo `https://eu.i.posthog.com`. Web e iOS no generan estas observaciones. Langfuse no interviene: sigue reservado a trazas locales del entorno de agentes.
- **Eventos:** `session_started`, `attempt_failed`, `attempt_succeeded`, `session_cancelled`, `session_failed`, `session_completed`.
- **Propiedades de la observación:** `recognitionAvailable`, `attemptIndex`, `errorCode`, `ocrDurationMs` (solo ML Kit), `imageQualityDurationMs` (análisis local previo al OCR), `flowDurationMs`, `recognizedFieldCount`, `expectedFieldCount`, `fieldFillRate`, `captureSource` (en intentos con imagen cuando aplique), `attemptCount`, `succeededAttemptCount`. En intentos con reconocimiento sobre foto: `attemptId`, `imageQualityMetricsSchemaVersion` (2 en el esquema actual), `imageQualityMeasurementStatus` (`validated` o `unavailable`), `ocrLineCount` y, si el estado es `validated`, `imageWidthPx`, `imageHeightPx`, `imageBytes`, `sharpnessScore`, `brightnessScore`, `contrastScore`, `overexposureScore` (enteros 0–10 000, medidos en el dispositivo sin enviar píxeles). Cuando el estado es `unavailable`, no se envían puntuaciones ni dimensiones de imagen. `fieldFillRate` es el cociente de campos del borrador con texto sobre cinco. El código `consent.required` es el de privacidad local, distinto del consentimiento de telemetría.
- **Fuera de esas propiedades:** texto OCR, valores de campos, nombres de medicamentos, pautas, catálogo e identificadores de persona o de medicación de pauta+. Las métricas técnicas no incluyen píxeles.
- **Evaluación visual (opcional):** evento `scan_evaluation_image`, distinto de la telemetría anterior, solo si el build lleva `VITE_SCAN_EVALUATION_IMAGES`, ambos consentimientos (`scan-telemetry-v2` y `scan-evaluation-image-v1`) y proyecto EU configurado. **Finalidad:** inspección visual del intento de reconocimiento en PostHog, correlacionada por `attemptId` con las métricas técnicas. **Imagen:** JPEG re-encodada en el dispositivo (lado máximo 512 px, calidad acotada, sin EXIF); no se persiste en SQLite. Las métricas técnicas usan `posthog-js`; las imágenes se envían por ingestión `/batch/` propia (no pasan por la cola del SDK; `before_send` del SDK devuelve `null` para este nombre de evento). Propiedades: `attemptId`, `evaluationImageSchemaVersion`, `evaluationImageDataUrl` (data URL JPEG completo para inspección en PostHog, no base64 aislado), `evaluationImageEncodedBytes`, `outcome`, `errorCode` y `captureSource` cuando aplica. Límite orientativo de ingestión habitual ~1 MB por evento; el cliente acota el data URL y el JSON estimado (véase dominio `EVALUATION_IMAGE_*`). Sin `captureAi` en la versión fijada de `posthog-js`. **Retirada:** desactivar `scan-evaluation-image-v1` vacía la cola en memoria de imágenes y deja de enviar; retirar `scan-telemetry-v2` vacía métricas e imágenes y llama a `opt_out_capturing` del SDK. **Conservación:** eventos ya aceptados por PostHog no se eliminan al retirar consentimiento ni al borrar datos locales; conservación y supresión en el proveedor dependen del operador del proyecto y del acuerdo de encargado pendiente.
- **Arranque del SDK:** autocaptura desactivada, grabación de sesión desactivada, pageview y pageleave desactivados, captura automática de excepciones desactivada, `person_profiles: 'never'`, `persistence: 'memory'`, sin `identify`, sin modo debug en producción. `before_send` descarta eventos ajenos a la lista de telemetría, conserva solo las propiedades de la observación, los metadatos imprescindibles de ingestión (`token`, `distinct_id`) y una lista cerrada de metadatos del SDK (`$lib`, `$lib_version`, `$device_id`, `$session_id`, `$window_id`, `$process_person_profile`, `$geoip_disable`). Añade `$geoip_disable: true` en cada evento aceptado.
- **Metadatos del SDK:** con persistencia en memoria, PostHog puede generar `distinct_id`, `$device_id` y `$session_id` durante la carga del WebView. No son un identificador de persona de pauta+. El resto de claves `$*` del SDK se descartan en `before_send`. La persistencia en memoria no demuestra que el proyecto deje de ver metadatos de conexión.
- **IP y GeoIP:** en el proyecto PostHog el operador activa «Discard client IP data». El cliente envía además `$geoip_disable: true`. Esas medidas reducen enriquecimiento por IP y no equivalen a anonimización completa: pueden quedar otros metadatos de conexión.
- **Cola y borrado:** la cola de reintento está en memoria. Retirar el consentimiento la vacía y llama a la baja de captura del SDK; lo pendiente no se reintenta. Cerrar el WebView pierde esa cola. Borrar los datos de la app borra `optional_consent` en el dispositivo y deja los eventos ya aceptados por PostHog. El canal para ejercer derechos sobre esas copias queda pendiente antes de un uso con personas reales. En proyectos de prueba los datos deben ser ficticios; la conservación de eventos ya recibidos depende del operador del proyecto PostHog.
- **Encargo de tratamiento:** el acuerdo del art. 28 RGPD queda pendiente antes de usuarios reales. La orientación preventiva (CL-01) está en [CONSTITUTION.md](CONSTITUTION.md): no se descarta el art. 9 solo por el diseño, y no se declara cumplimiento jurídico definitivo.
- **Condiciones:** las del alojamiento EU de PostHog y la licencia de `posthog-js`, independientes de Apache-2.0 del código propio.

## IBM Plex Sans (tipografía de interfaz)

- **Qué es:** familia **IBM Plex Sans** (subconjunto latín, pesos 400, 500 y 600).
- **Uso en pauta+:** tipografía de la interfaz web (y referencia de marca en SVG), servida desde `public/fonts/ibm-plex-sans/` sin peticiones a Google Fonts.
- **Licencia:** [SIL Open Font License 1.1](https://openfontlicense.org/) — texto completo en `public/fonts/ibm-plex-sans/LICENSE.txt`.
- **Origen:** derivado del repositorio [IBM/plex](https://github.com/IBM/plex); ficheros `.woff2` empaquetados en el cliente.

## Otras dependencias

Las bibliotecas npm y Android (Capacitor, React, SQLite, jsPDF, etc.) llevan sus propias licencias en `pnpm-lock.yaml`, `package.json` y los árboles de dependencias de Gradle. No se reproducen aquí; revisar el origen de cada componente si hace falta cumplimiento legal detallado.