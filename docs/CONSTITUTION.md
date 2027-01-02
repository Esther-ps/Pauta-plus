# Constitución de pauta+

Documento normativo del proyecto. Define tecnologías aprobadas, responsabilidades, reglas fundamentales, restricciones sanitarias, principios de arquitectura, protección de datos, metodología de trabajo y obligaciones de los agentes.

Objetivo, visión, alcance funcional del MVP y presentación del producto: [README.md](../README.md). Mapa de capas, integraciones y decisiones técnicas detalladas: [ARCHITECTURE.md](ARCHITECTURE.md). Flujo SDD y entorno local: [CONTRIBUTING.md](CONTRIBUTING.md). Instrucciones operativas de agentes: [AGENTS.md](../AGENTS.md).

## 1. Ámbito y reglas del producto

1.1. pauta+ es una aplicación **móvil**, **mobile first**, de organización y seguimiento de medicación y suplementación personal. Finalidad exclusivamente organizativa y documental.

1.2. El ciclo de valor principal del producto abarca registro de productos, configuración de pautas, recordatorios, confirmación u omisión de tomas e historial. En el cliente de **esta entrega** están **terminados** el desarrollo funcional del MVP acordado y el **acabado visual** (identidad `pauta+`, tema daisyUI `pauta`, navegación inferior y pantallas del flujo principal). Incluye catálogo, pautas, seguimiento de tomas, recordatorios locales en Android y en iOS **con aplazamiento por toma**, vademécum CIMA-AEMPS, reconocimiento del envase en Android con ML Kit y en iOS con Vision, y **exportación local en PDF** del historial en Android. En iOS el PDF nativo queda fuera de esta fase. El detalle funcional está en [README.md](../README.md) y [USAGE.md](USAGE.md).

1.2.1. Quedan **excluidos** de esta fase, salvo issue y aprobación explícitas: diario de síntomas, registro de efectos secundarios y cualquier interpretación clínica de síntomas o tomas.

1.3. Existe un único rol funcional: **usuario particular autónomo**.

1.4. El cliente de esta fase vive en un solo repositorio. **Android** concentra las funciones nativas ya terminadas. **iOS** entra como plataforma del cliente compartido para el arranque, la SQLite local, los flujos compartidos, los recordatorios locales de pauta y el reconocimiento local del envase con Vision (`plus.pauta.app`, `@capacitor/ios` 9.1.1). El navegador sirve para desarrollo y pruebas funcionales. En iOS quedan fuera de esta fase el PDF nativo y la publicación en App Store. En Windows se instala, se prueba y se compila la web, y `cap:sync` sigue en Android. Abrir y ejecutar iOS exige macOS y Xcode. Preparar el proyecto exige además CocoaPods. No se desarrolla aplicación de escritorio. Los datos de desarrollo son ficticios.

1.5. El MVP no incluye servidor propio, autenticación externa ni sincronización en la nube.

1.6. Quedan **excluidos** del alcance inicial, salvo issue y aprobación explícitas: NestJS, PostgreSQL, Docker, Auth0, backend propio e Ionic.

## 2. Stack aprobado y responsabilidades

2.1. Solo se utilizan las tecnologías de esta sección y las que [ARCHITECTURE.md](ARCHITECTURE.md) detalla como parte del mismo stack. No se incorporan frameworks, librerías ni servicios adicionales sin justificación documentada y aprobación en el flujo del proyecto.

2.2. Responsabilidades:

| Tecnología | Responsabilidad |
| --- | --- |
| **Capacitor** | Empaquetado del cliente compartido en Android e iOS (`@capacitor/ios` 9.1.1) y acceso a APIs nativas del dispositivo |
| **React** | Pantallas y componentes de interfaz |
| **TypeScript** | Lenguaje principal del código de aplicación |
| **Vite** | Entorno de desarrollo y compilación web consumida por Capacitor |
| **Node.js** | Runtime de herramientas de desarrollo (versión según [CONTRIBUTING.md](CONTRIBUTING.md)) |
| **Tailwind CSS** | Estilos y diseño adaptable |
| **daisyUI** | Componentes visuales y temas sobre Tailwind CSS |
| **Zustand** | Estado de la interfaz (no en dominio) |
| **SQLite** | Persistencia local principal del modelo de negocio |
| **@capacitor/local-notifications** | Programación y gestión de recordatorios locales |
| **@capacitor/app** | Eventos del ciclo de vida de la aplicación |
| **@capacitor/camera** | Foto del envase en Android e iOS |
| **ML Kit Text Recognition** | Lectura del texto del envase en el dispositivo en Android (`com.google.mlkit:text-recognition` 16.0.1, modelo en el APK) |
| **ML Kit Barcode Scanning** | Lectura on-device de códigos del envase en Android (`com.google.mlkit:barcode-scanning` 17.3.0 empaquetado; EAN-13 y Data Matrix) |
| **Vision (iOS)** | Reconocimiento local del envase en el dispositivo (`VNRecognizeTextRequest`, `VNDetectBarcodesRequest`; EAN-13 y Data Matrix). Sin servicio de pago |
| **posthog-js** | Métricas técnicas opcionales del escaneo de envase en Android e iOS. El envío exige el consentimiento `scan-telemetry-v2` y las variables `VITE_POSTHOG_KEY` y `VITE_POSTHOG_HOST` (host de la región EU) |
| **jsPDF** y **jspdf-autotable** | Generación local de informes PDF del historial (mapa de capas en [ARCHITECTURE.md](ARCHITECTURE.md)) |
| **@capacitor/filesystem** | Escritura del informe PDF en caché del dispositivo en Android |
| **@capacitor/share** | Selector del sistema para compartir o guardar el informe PDF en Android |
| **Vitest** | Pruebas automatizadas |
| **Android Studio** | Compilación y pruebas del proyecto Android |
| **Xcode** | Abrir y ejecutar el proyecto iOS en macOS |
| **CocoaPods** | Instalar las dependencias nativas al preparar el proyecto iOS en macOS |

2.3. Las versiones de dependencias deben ser **compatibles entre sí**. Se fijan en la inicialización del proyecto y quedan en el manifiesto y el archivo de bloqueo. Al añadir o actualizar dependencias del stack, se validan Capacitor, Vite, Tailwind, daisyUI y el plugin SQLite elegido según documentación vigente.

2.4. **CIMA-AEMPS** es la fuente oficial prevista para consulta documental de medicamentos (véase §6). No sustituye ninguna tecnología del cliente.

## 3. Principios de arquitectura

3.1. El código de aplicación se organiza por **capas** bajo `src/`. El mapa de rutas, dependencias permitidas y convenciones están en [ARCHITECTURE.md](ARCHITECTURE.md).

3.2. Reglas de dependencia:

- **Dominio:** no depende de React, Zustand, SQLite, Capacitor ni servicios externos.
- **Presentación:** no accede directamente a la base de datos ni implementa reglas de negocio.
- **Infraestructura:** implementa los contratos definidos por las capas internas.

3.3. La arquitectura debe ser **proporcional** al tamaño del proyecto; se evita la sobreingeniería.

3.4. La interfaz no contiene reglas de negocio.

## 4. Persistencia local

4.1. **SQLite** es la base de datos principal en el cliente móvil. Medicamentos, suplementos, pautas y tomas se almacenan localmente y deben conservarse entre sesiones.

4.2. La persistencia está separada de la lógica de negocio.

4.3. Las modificaciones de pautas no deben alterar indebidamente el **historial** registrado.

4.4. Se debe prevenir la **duplicidad** de registros en operaciones de escritura previstas.

4.5. El entorno web de desarrollo podrá usar un **adaptador de almacenamiento alternativo** para desarrollo y pruebas; no sustituye SQLite en el producto móvil objetivo.

## 5. Recordatorios y registro de tomas

5.1. Los recordatorios son funcionalidad **fundamental**. Las notificaciones se programan **localmente**; la programación no requiere conexión a internet.

5.2. Al cambiar pautas, deben **actualizarse** los recordatorios afectados y **evitarse** avisos duplicados. Deben contemplarse cambios de hora y zona horaria, permisos del sistema operativo y recuperación tras reinicios (validación por plataforma según [ARCHITECTURE.md](ARCHITECTURE.md)).

5.3. No se garantiza la recepción de todos los recordatorios; depende de permisos, configuración y restricciones del dispositivo.

5.4. Una notificación **no** equivale a una toma realizada. Solo una **acción explícita** del usuario registra una toma como realizada.

5.5. Estados de una toma: **pendiente**, **realizada**, **omitida**, **no registrada**.

5.6. El **aplazamiento de recordatorios** está implementado en **Android** y en **iOS** (intervalos fijos desde el aviso o el panel; ver [ARCHITECTURE.md](ARCHITECTURE.md)). Posponer un aviso **no** modifica por sí solo el estado de la toma ni la hora prevista de la pauta en panel o historial.

5.7. La aplicación no debe interpretar una toma no registrada como confirmación de incumplimiento del tratamiento.

5.8. El cliente incluye recordatorios locales de pauta en Android y en iOS. La recepción no se garantiza. Una notificación no es una toma. La validación en emulador Android está en [ARCHITECTURE.md](ARCHITECTURE.md). La validación en dispositivo Android físico sigue pendiente. La validación en iPhone no consta hecha. Las limitaciones por plataforma están en ese documento y en el apartado 10.5 de esta constitución; no se garantiza comportamiento no contrastado. No se exponen en la UI herramientas de prueba de notificación para la persona usuaria final.

## 6. Información farmacológica

6.1. La información farmacológica mostrada debe proceder de **fuentes oficiales**; prospectos y fichas técnicas mantienen **identificada su procedencia**.

6.2. La aplicación no modifica ni genera recomendaciones a partir de esa información.

6.3. Los **suplementos** se registran manualmente.

6.4. La consulta documental externa requiere conexión a internet cuando se accede a información fuera del dispositivo.

6.5. La integración con **CIMA-AEMPS** forma parte del **MVP** del cliente: vademécum con búsqueda y ficha documental oficial (véase [README.md](../README.md)).

6.6. En Android, el texto leído del envase de un medicamento sirve para buscar en CIMA o para precargar el alta manual del catálogo. Los suplementos siguen el registro manual del apartado 6.3.

## 7. Límites sanitarios

7.1. pauta+ es herramienta de organización personal e información documental. **No** es producto sanitario de diagnóstico ni de prescripción.

7.2. La aplicación **no debe**:

- Realizar diagnósticos.
- Recomendar medicamentos, suplementos o tratamientos.
- Calcular, recomendar o modificar dosis.
- Interpretar clínicamente síntomas.
- Evaluar interacciones farmacológicas.
- Establecer relaciones causales entre síntomas y medicamentos.
- Indicar cómo compensar una toma olvidada.
- Sustituir el criterio de un profesional sanitario.

7.3. Las pautas las introduce el usuario conforme a indicaciones que haya recibido.

7.4. La inteligencia artificial de desarrollo queda fuera de las funciones de la aplicación. El reconocimiento del envase en el dispositivo es lectura de texto y sigue el apartado 7.5.

7.5. Leer el envase en el dispositivo no diagnostica, no recomienda un medicamento ni un tratamiento y no fija la dosis. La persona revisa el texto antes de confirmar el alta.

## 8. Datos personales

La privacidad y la seguridad se contemplan desde el diseño.

- **Rol en el tratamiento (MVP local):** la persona usuaria trata sus propios datos en el dispositivo; no hay responsable externo del tratamiento en el producto. Formalizar el rol y las obligaciones aplicables sigue pendiente antes de una distribución amplia.
- **Base jurídica prevista en dispositivo:** consentimiento explícito de la persona adulta (RGPD 6.1.a) con excepción 9.2.a para los datos de medicación y suplementación que registra. El consentimiento en la app no sustituye asesoramiento legal ni garantiza por sí solo el cumplimiento normativo.
- **Interesados previstos:** usuarios adultos que gestionan su propia medicación o suplementación.
- **Categorías especiales de datos:** medicamentos, suplementos, pautas y registros de tomas, con dosis, horarios previstos, estado y hora real de las tomas confirmadas.
- **Persistencia:** almacenamiento local en el dispositivo durante el MVP. En Android, `android:allowBackup="false"` para no incluir los datos de la app en las copias de seguridad automáticas del sistema. En iOS la base queda fuera de la copia automática (`iosDatabaseLocation` `Library/CapacitorDatabase`, sin cifrado). **Desinstalar** la aplicación puede **borrar** los datos locales. No hay copia restaurable de SQLite. Ver [README.md](../README.md).
- **Minimización:** únicamente se recopilan los datos necesarios para las funcionalidades previstas.
- **Datos de desarrollo:** datos ficticios en desarrollo, pruebas automatizadas y demostraciones; el uso personal con datos reales es objetivo del producto, no del entorno de desarrollo.
- **Derechos en el MVP:** consulta, edición, eliminación de productos y borrado global local desde la app; retirada del consentimiento en Ajustes; **informe PDF local** del historial para uso organizativo (implementado en el cliente vigente; **no** sustituye el derecho de **portabilidad** del art. 20 del RGPD, **no** es copia de seguridad restaurable de SQLite ni un volcado estructurado reimportable); sin sistema de tickets ARSOPL en esta fase.
- **Secretos:** las credenciales y los archivos de entorno no se incorporan al repositorio.
- **Registros técnicos:** no deben contener información sanitaria innecesaria.
- **Notificaciones:** deben evitar la exposición innecesaria de información sensible.
- **Estado de la DPIA:** pendiente de evaluar su necesidad antes de un despliegue con usuarios reales.
- **Consulta CIMA-AEMPS (vademécum):** el cliente consulta la API pública oficial de CIMA-AEMPS como fuente documental de medicamentos. Las peticiones incluyen parámetros públicos de búsqueda o identificadores de medicamento (`nombre`, principio activo, código nacional, `nregistro`, paginación); no se envían pautas, historial de tomas, identificadores locales de producto, tokens de aviso ni estado de consentimiento. AEMPS/CIMA, como operador del servicio HTTP, puede registrar los **términos de búsqueda** y datos de conexión habituales, incluida la **dirección IP** del origen, según sus condiciones y políticas públicas. CIMA-AEMPS no recibe la imagen del envase ni el SQLite local; en esta integración **no actúa como encargado del tratamiento** de los datos de salud guardados en pauta+. Condiciones de uso frente a Apache-2.0: [THIRD_PARTY.md](THIRD_PARTY.md).
- **Reconocimiento del envase:** en Android la imagen se procesa en el dispositivo con ML Kit Text Recognition 16.0.1 y, en la misma pasada nativa, ML Kit Barcode Scanning 17.3.0 (EAN-13 y Data Matrix). En iOS la imagen se procesa en el dispositivo con Vision (`VNRecognizeTextRequest` y `VNDetectBarcodesRequest`, EAN-13 y Data Matrix), sin servicio de pago y sin el SDK de ML Kit. Los valores leídos del código se interpretan en dominio; no se guardan en SQLite números de serie, lotes ni el payload GS1 completo. La imagen se descarta al terminar. Las limitaciones de telemetría de Google aplican a ML Kit en Android: Google documenta en los términos de ML Kit posible contacto con Google (métricas, metadatos, correcciones) que puede incluir identificadores de dispositivo o instalación; las versiones usadas **no** documentan un desactivador completo de esas métricas. El manifiesto Android retira componentes fusionados de **DataTransport** para bloquear la vía de subida conocida; **no** se afirma ausencia total de telemetría de red de ML Kit sin pruebas de tráfico que lo demuestren en este proyecto. Vision no usa ese SDK. Medidas y limitaciones: [ARCHITECTURE.md](ARCHITECTURE.md) y [THIRD_PARTY.md](THIRD_PARTY.md). Langfuse, si está configurado, cubre trazas del entorno de agentes y no recibe el OCR, los códigos de barras ni la medicación de la app.
- **Consentimiento de métricas del escaneo:** finalidad distinta del consentimiento local `privacy-v2`. La clave vigente es `scan-telemetry-v2` (métricas de calidad de imagen con esquema versionado). El consentimiento `scan-telemetry-v1` no autoriza las propiedades nuevas: quien ya lo tenía activo debe volver a conceder el toggle tras la actualización. Permanece retirado hasta que la persona lo concede en la pantalla de privacidad o en Ajustes, y se retira en los mismos sitios. Retirarlo deja operativos el catálogo, las pautas, el panel, CIMA, el OCR y los recordatorios. Base jurídica del envío: consentimiento explícito, específico y revocable (RGPD 6.1.a, RGPD 7, LOPDGDD 6). La pantalla informa del proveedor, de las propiedades, del carácter opcional y de Ajustes para retirarlo (RGPD 13).
- **Orientación preventiva (CL-01):** las métricas no llevan texto sanitario ni identificadores de medicación. Por el contexto de la app y los metadatos que el SDK puede generar, no se descarta de antemano el art. 9 RGPD ni se declara un cumplimiento jurídico definitivo. El diseño aplica minimización, consentimiento explícito y medidas del art. 25 (RGPD 4, 5, 6, 7, 9 y 25).
- **Propiedades que pueden enviarse:** en Android y en iOS, con reconocimiento disponible, consentimiento `scan-telemetry-v2` concedido y `VITE_POSTHOG_KEY` más `VITE_POSTHOG_HOST` definidos. El host es el de la región EU (por ejemplo `https://eu.i.posthog.com`). Eventos: `session_started`, `attempt_failed`, `attempt_succeeded`, `session_cancelled`, `session_failed`, `session_completed`. Propiedades de la observación: `recognitionAvailable`, `attemptIndex`, `errorCode` (`scan.permission_denied`, `scan.unavailable`, `scan.text_missing`, `consent.required`, `technical.unexpected`), `ocrDurationMs` (duración del reconocimiento en el dispositivo: ML Kit en Android, Vision en iOS), `imageQualityDurationMs` (análisis local de calidad en el dispositivo), `flowDurationMs`, `recognizedFieldCount`, `expectedFieldCount` (5), `fieldFillRate`, `captureSource` (`camera` o `gallery` en intentos con imagen cuando aplique), `attemptCount`, `succeededAttemptCount` y, en intentos que ejecutan reconocimiento sobre una imagen, `attemptId` (UUID aleatorio por intento), `imageQualityMetricsSchemaVersion` (entero; 2 en el esquema actual), `imageQualityMeasurementStatus` (`validated` o `unavailable`; si es `unavailable`, no se envían puntuaciones ni dimensiones de imagen interpretables como medición) y, cuando el estado es `validated`, `imageWidthPx`, `imageHeightPx`, `imageBytes`, `sharpnessScore`, `brightnessScore`, `contrastScore`, `overexposureScore` (enteros 0–10 000, medidas locales sin enviar la imagen), más `ocrLineCount`. `fieldFillRate` cuenta campos del borrador que traen texto; no mide acierto clínico. Quedan fuera el texto OCR, los valores de campos, los nombres de medicamentos, las imágenes, las pautas, el catálogo y cualquier identificador de persona o de medicación de pauta+.
- **PostHog y conservación:** proveedor externo en alojamiento EU. El acuerdo de encargado (RGPD 28) y el canal para ejercer derechos sobre copias ya recibidas quedan pendientes antes de usuarios reales. En el proyecto PostHog el operador activa «Discard client IP data»; el adaptador añade `$geoip_disable: true` en cada evento aceptado por `before_send`. Pueden seguir viéndose otros metadatos de conexión, y no se afirma anonimización completa. El SDK puede generar en memoria de la carga del WebView `distinct_id`, `$device_id` y `$session_id`; `before_send` solo deja pasar esos metadatos y los imprescindibles de ingestión (`token`, `distinct_id`) además de `$lib`, `$lib_version`, `$window_id` y `$process_person_profile` cuando el SDK los incluye. El adaptador no llama a `identify`, deja `person_profiles` en `never`, desactiva autocaptura, grabación de sesión y pageviews, y descarta el resto de claves `$*`. Retirar el consentimiento detiene el envío, vacía la cola en memoria y no reintenta lo pendiente. Si `capture()` no confirma el evento, el adaptador no vacía la cola y devuelve error técnico. Borrar los datos locales borra la fila de `optional_consent` en el dispositivo y deja intactos los eventos ya recibidos en PostHog. Si se cierra el WebView, la cola pendiente se pierde. En desarrollo y en proyectos PostHog de prueba deben usarse **datos ficticios**; el operador del proyecto de prueba debe poder suprimir o retener eventos conforme a su política de conservación (RGPD 5.1.e). Detalle de proveedor: [THIRD_PARTY.md](THIRD_PARTY.md).
- **Consentimiento de imágenes de evaluación del escaneo:** finalidad distinta de `privacy-v2` y de `scan-telemetry-v2`. La clave es `scan-evaluation-image-v1`. Permanece retirado hasta concederlo en Privacidad o Ajustes. **Finalidad:** inspección visual del resultado del reconocimiento del envase en el proyecto PostHog, enlazada por `attemptId` al mismo intento que las métricas técnicas, para contrastar calidad de imagen y resultado del OCR **sin** enviar el texto leído. **Alcance por canal:** en el **canal público** (`releaseChannel` `production`, `plus.pauta.app`) el cliente **no** envía imágenes. iOS no envía estas imágenes y el interruptor permanece oculto. En el **canal interno** de mantenimiento de Android (`internal_evaluation`, `build:scan-evaluation` y Gradle alineados; [COMMANDS.md](COMMANDS.md)) pueden enviarse JPEG de prueba si además están activos los consentimientos `scan-telemetry-v2` y `scan-evaluation-image-v1` y `VITE_POSTHOG_KEY` / `VITE_POSTHOG_HOST` en la región EU. La variable `VITE_SCAN_EVALUATION_IMAGES` **no** habilita el envío por sí sola. **Tratamiento de la imagen:** re-encodado JPEG en el dispositivo (lado máximo 512 px, calidad acotada, sin EXIF), data URL acotado en dominio; la fotografía del intento no se guarda en SQLite. **Retirada:** desactivar el interruptor en Ajustes (o Privacidad) vacía la cola en memoria de imágenes pendientes y deja de enviar; no desactiva por sí sola las métricas técnicas. Retirar `scan-telemetry-v2` detiene también el SDK de métricas y vacía ambas colas. **Conservación y supresión fuera del dispositivo:** los eventos `scan_evaluation_image` ya aceptados por PostHog no se borran al retirar el consentimiento ni al borrar datos locales; la supresión en el proveedor depende del operador del proyecto PostHog y del acuerdo de encargado pendiente (RGPD 17). Detalle técnico: [THIRD_PARTY.md](THIRD_PARTY.md) y [ARCHITECTURE.md](ARCHITECTURE.md).

Un envío de datos personales a un servicio externo exige finalidad definida y decisión documentada en esta constitución. Los envíos descritos son la telemetría técnica del escaneo y, de forma opcional y separada, las imágenes de evaluación del mismo flujo.

## 9. Interfaz y experiencia de uso

9.1. **Tailwind CSS** y **daisyUI** constituyen el sistema de diseño del proyecto.

9.2. Reglas de interfaz:

- Diseño prioritario para dispositivos móviles y interacción táctil.
- Componentes reutilizables y navegación sencilla y coherente.
- Información legible; el color no es el único medio para identificar estados.
- El registro de una toma exige el menor número razonable de interacciones.
- La aplicación mantiene identidad visual propia.

9.3. Las decisiones visuales detalladas están en [STYLE.md](STYLE.md) (tema daisyUI `pauta`, paleta sanitaria y reglas de uso).

## 10. Desarrollo y verificación

10.1. El entorno principal de desarrollo acordado es **Windows** (requisitos y herramientas en [CONTRIBUTING.md](CONTRIBUTING.md)).

10.2. El **navegador** (Vite) sirve para desarrollar y comprobar interfaz y flujos funcionales. **Android Studio** y el emulador Android validan funcionalidades nativas de Android. Los adaptadores o mocks del navegador deben diferenciarse de comportamiento nativo real. Windows no abre ni ejecuta el proyecto iOS: eso corresponde a macOS con Xcode. Preparar `ios/` exige CocoaPods.

10.3. El proyecto iOS forma parte de esta fase con el alcance del apartado 1.4. La validación en simulador no consta. La validación del reconocimiento de envase en iPhone no consta hecha. La **validación sistemática en dispositivo Android físico** sigue **pendiente** como actividad de producto; no se documentan como garantizados comportamientos nativos no contrastados en hardware real.

10.4. **Vitest** cubre pruebas automatizadas de dominio y casos de uso. Las reglas de negocio deben poder probarse sin dispositivo móvil, base de datos de producción ni API externa real.

10.5. No se consideran comprobados comportamientos que no hayan sido probados según el plan de la tarea.

10.6. **Evaluación, observabilidad, guardrails y control de recursos de componentes con IA en el cliente:**

- **Evaluación obligatoria de IA en el cliente:** ML Kit en Android, Vision en iOS y la telemetría opcional del escaneo deben **medirse y evaluarse** en cada cambio que los afecte: pruebas automatizadas de guardrails y adaptadores, comprobación de límites de recurso, contraste en Android cuando el plan lo exija y revisión de riesgos en [security.md](security.md) y [system-card.md](system-card.md). **Integración continua (GitHub Actions):** Vitest, `check:boundaries`, `pnpm run build` y auditorías npm — sin `cap:sync` ni Gradle. **En local**, cuando el plan lo exija: `pnpm run cap:sync` y `assembleDebug` o release para empaquetar Android. Los comportamientos **nativos** (recordatorios en background, OCR real, modo avión, etc.) requieren contraste en **emulador o dispositivo** según [ARCHITECTURE.md](ARCHITECTURE.md); la validación sistemática en dispositivo físico sigue pendiente. No se documentan en el repositorio como garantizados los resultados puntuales de una campaña (recuentos de tests, métricas de sesión, tamaños de APK ni matrices fechadas); esa evidencia pertenece a informes de evaluación fuera del control de versiones del código.
- **Supervisión humana:** el reconocimiento del envase y el alta en catálogo exigen **revisión explícita** de la persona usuaria (§7.5). La aplicación no ejecuta decisiones automatizadas sobre medicación a partir del OCR.
- **Guardrails del OCR on-device:** el texto leído se trata como **dato de entrada**, no como instrucciones para un modelo generativo; no aplica el marco de *prompt injection* de un LLM integrado en el producto. Deben mantenerse límites de imagen y texto, **un reconocimiento en vuelo**, tiempo máximo de espera, tope de intentos por sesión y normalización del texto antes del borrador; implementación en [ARCHITECTURE.md](ARCHITECTURE.md) y [security.md](security.md).
- **Control del consumo de recursos:** la captura, la copia a caché, el plugin nativo y la sesión de escaneo deben acotar memoria, CPU y ficheros temporales; ante saturación o concurrencia, el cliente responde con códigos de dominio (`scan.busy`, `scan.image_too_large`, `scan.recognition_timeout`, `scan.attempts_exceeded`, etc.) sin ampliar el alcance funcional.
- **Observabilidad del escaneo (IA en cliente):** **PostHog** (región EU) es la herramienta de observabilidad del producto sobre el reconocimiento del envase (ML Kit en Android y Vision en iOS): **canal público** — métricas técnicas opcionales en Android e iOS (§8, `scan-telemetry-v2`); **canal interno** — además, imágenes de evaluación opcionales (`scan-evaluation-image-v1`) solo en el build Android `internal_evaluation`, nunca desde iOS ni en la APK pública. Ambos canales quedan **desactivados** por defecto; las métricas no llevan texto OCR ni medicación; las imágenes son JPEG de prueba re-encodadas. **Langfuse**, si está configurado, cubre solo el entorno de agentes de desarrollo y no recibe OCR, medicación ni eventos PostHog de la app.
- **Herramientas de prueba en producción:** no se exponen en la interfaz de la app paneles o acciones de prueba de notificación u otros sondajes orientados a la persona usuaria final.

## 11. Metodología de desarrollo

11.1. El proyecto sigue **Spec-Driven Development (SDD)** y el orquestador **delivery-workflow** (paquete APM). **APM** gestiona dependencias de skills y herramientas de agentes.

11.2. Reglas:

- Las funcionalidades se especifican antes de implementarse (spec, plan, tasks y criterios de aceptación en la issue).
- **Simple mode:** rama de integración `staging`, rama de release `main`, **una tarea a la vez**.
- Los cambios se integran mediante pull requests revisados.
- Las pruebas y comprobaciones deben corresponderse con los criterios de aceptación.
- La documentación versionada se mantiene alineada con el código.
- Los documentos versionados y los comentarios del código no incluyen referencias innecesarias a números de issues o pull requests.

11.3. El flujo operativo, requisitos locales y convenciones de commits están en [CONTRIBUTING.md](CONTRIBUTING.md).

## 12. Agentes de inteligencia artificial

12.1. Los agentes deben respetar esta constitución, [ARCHITECTURE.md](ARCHITECTURE.md) y las especificaciones aprobadas en cada issue.

12.2. Obligaciones:

- No ampliar el alcance del producto sin autorización documentada.
- No incorporar tecnologías fuera del stack aprobado sin justificación y aprobación.
- No modificar ni eludir las restricciones sanitarias (§7).
- No dar por ejecutadas pruebas no realizadas.
- No alterar decisiones aprobadas sin documentar el cambio en el repositorio.

12.3. Comandos, forge, ramas e idioma: [AGENTS.md](../AGENTS.md).

## 13. Gobierno de la constitución

13.1. Esta constitución es la referencia normativa del proyecto. Specs, planes e implementaciones deben ser coherentes con ella.

13.2. Modificar principios o decisiones aquí recogidas requiere aprobación de la responsable del proyecto y registro en el historial del repositorio.

13.3. Ante contradicción entre documentos, se resuelve la inconsistencia **antes** de implementar la funcionalidad afectada. En caso de duda sobre alcance funcional, prevalece [README.md](../README.md) para el producto y esta constitución para normas y restricciones.

## 14. Documentación relacionada

| Documento | Contenido |
| --- | --- |
| [README.md](../README.md) | Presentación, visión, MVP, stack resumido |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Capas, rutas, recordatorios técnicos, decisiones |
| [CONTRIBUTING.md](CONTRIBUTING.md) | SDD, delivery-workflow, simple mode, entorno |
| [THIRD_PARTY.md](THIRD_PARTY.md) | CIMA-AEMPS, ML Kit (texto y códigos), Vision en iOS, PostHog y licencia Apache del código propio |
| [AGENTS.md](../AGENTS.md) | Instrucciones para agentes de IA |
