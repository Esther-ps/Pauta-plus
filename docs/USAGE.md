# Uso de pauta+

Guía de uso de la aplicación: flujos en el cliente, plataformas y pruebas manuales. Arranque del proyecto: [README.md](../README.md). Detalle técnico: [ARCHITECTURE.md](ARCHITECTURE.md). Límites sanitarios y datos personales: [CONSTITUTION.md](CONSTITUTION.md).

## Navegación

Tras aceptar el consentimiento (`privacy-v2`), la app muestra la barra inferior fija:

| Pestaña | Uso |
| --- | --- |
| **Hoy** | Panel diario: tomas del día, progreso, posponer aviso (Android e iOS). |
| **Medicación** | Catálogo de medicamentos y suplementos; acceso a **Pautas**; escaneo de envase (Android e iOS). |
| **Vademécum** | Búsqueda y ficha **CIMA-AEMPS** (requiere red en esta pantalla). |
| **Historial** | Historial filtrado, resumen visual e **informe PDF** local. |
| **Ajustes** | Privacidad, recordatorios, borrado de datos y telemetría opcional del escaneo. |

Algunas pantallas secundarias (p. ej. editor de pautas) muestran **volver** hacia Medicación u otra pestaña; no hay una pantalla «Inicio» separada.

## Plataformas

- **Mobile first:** diseño orientado al móvil; cliente empaquetado con Capacitor.
- **Cliente objetivo:** **Android** en producción; **navegador** para desarrollo y pruebas funcionales.
- **iOS:** proyecto en el mismo repositorio (`@capacitor/ios` 9.1.1, `plus.pauta.app`). Abrir y ejecutar exige macOS y Xcode. Preparar el proyecto exige CocoaPods. En Windows se instala, se prueba, se compila la web y se sincroniza Android. Con **datos ficticios**, el recorrido manual incluye consentimiento, una pauta, cierre y reapertura, y la barra inferior. El diálogo de permiso solo sale desde **Ajustes**, con `requestPermission`. Alta y edición reconcilian sin pedirlo. Si se deniega el permiso, Ajustes explica que no quedan avisos y cómo activarlos en el sistema. Posponer está en **Hoy** también en iOS. Una pauta diaria o semanal sin fecha de fin, ya empezada, se repite en el calendario del iPhone aunque la aplicación no se abra. Una toma de una sola vez, una pauta con fecha de fin, un ciclo o el día aplazado ocupan avisos sueltos, como máximo los que caben en la cola de 64. Esos avisos no salen del dispositivo y no consultan CIMA ni PostHog. En un iPhone, el 2026-12-29, un aviso llegó con conexión y no en modo avión; tras pasar el aviso al calendario del dispositivo, la dosis única y la pauta diaria llegaron en modo avión con la pantalla bloqueada. Siguen sin contrastar la cola llena y varios días con la aplicación cerrada. El reconocimiento local del envase con Vision entra en el cliente; el contraste en iPhone de ese flujo está pendiente en [validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md). El PDF nativo queda fuera de ese recorrido. Desinstalar puede borrar la base. La base iOS queda fuera de la copia automática y no hay copia restaurable de SQLite.
- **Validación pendiente:** comprobación sistemática en **dispositivo Android físico** (recordatorios en background, OCR, modo avión, etc.).
- **Escritorio:** fuera de alcance como producto.

## Arranque en Android

En el emulador, el arranque en frío muestra el isotipo nativo y, mientras la aplicación carga, la pantalla con el logotipo completo y la frase «Tú decides cuándo registrar cada toma.», sobre el mismo lienzo `#070F1F`. Abrir de nuevo con un proceso nuevo repite ese arranque. Con la aplicación ya cargada, volver a primer plano no muestra la inicialización. Este procedimiento está descrito para contrastarlo; el contraste en emulador de esta entrega no consta como ejecutado.

## Estado del MVP (v1.0.0)

| Estado | Ámbito |
| --- | --- |
| **Implementado y cubierto por pruebas automatizadas** | Dominio, aplicación, adaptadores web y reglas documentadas en [ARCHITECTURE.md](ARCHITECTURE.md): catálogo, tipos de pauta, **Hoy**, historial, resumen, PDF local, consentimientos, reconciliación offline en SQL.js/emulador, guardrails OCR, parseo/fusión de códigos de barras (EAN-13 / Data Matrix), PostHog acotado en tests. |
| **Implementado; contraste manual parcial** | En emulador **Pautaplus** (galería, `staging` @ `dda24f8`): OCR de **medicamentos** contrastado con mejora en CN, concentración y presentación; CIMA por CN y **modo avión** OK en los casos probados. **Pendiente:** cámara y hardware físico; matriz IMG completa y escenarios no ejecutados. **Suplementos y cabecera OCR partida:** heurísticas de borrador; el contraste en emulador o dispositivo sigue pendiente. Recordatorios en background en físico sin contrastar aquí. |
| **No iniciado en esta entrega** | Publicación en App Store y en Google Play (ver [system-card.md](system-card.md)). |
| **Fuera de alcance** | Backend, nube, auth; diario de síntomas; escritorio como producto. |

Comprobaciones automatizadas y build local: [COMMANDS.md](COMMANDS.md) y [README.md](../README.md#arranque).

## Privacidad y datos locales

### Tres consentimientos independientes

| Clave | Finalidad | Obligatorio para |
| --- | --- | --- |
| `privacy-v2` | Guardar medicación, pautas e historial en el dispositivo; recordatorios de pauta | Catálogo, panel, historial, PDF, CIMA tras el alta, OCR (salvo pantalla de privacidad) |
| `scan-telemetry-v2` | Métricas técnicas del escaneo hacia PostHog (UE) | Ninguna función de producto; solo envío opcional de observaciones acotadas en Android e iOS |
| `scan-evaluation-image-v1` | JPEG re-encodada del intento hacia PostHog (`scan_evaluation_image`) | Solo **canal interno** (`internal_evaluation`, APK `.scaneval`; véase [COMMANDS.md](COMMANDS.md)); requiere además métricas activas y PostHog EU; solo fotografías de prueba |

Retirar `privacy-v2` bloquea el uso de datos locales hasta volver a consentir o borrar. Retirar telemetría o evaluación visual detiene el envío correspondiente sin afectar al OCR ni al catálogo. Detalle normativo y de payload: [CONSTITUTION.md](CONSTITUTION.md) (§8), [THIRD_PARTY.md](THIRD_PARTY.md).

Tras el consentimiento de privacidad, la app abre **Hoy**. Los registros viven en SQLite en el dispositivo (IndexedDB/SQL.js en el navegador de desarrollo). Desde **Ajustes** puedes consultar la finalidad, retirar el consentimiento o borrar todos los datos. **Desinstalar** la aplicación en Android o en iOS puede **eliminar** esos datos locales. En iOS la base queda fuera de la copia automática. No hay copia restaurable de SQLite; no dependas de la app como única copia de tu historial.

La consulta a **CIMA-AEMPS** envía términos de búsqueda públicos; el servicio puede registrar también la **dirección IP** de la conexión (véase [THIRD_PARTY.md](THIRD_PARTY.md)).

En Android el escaneo con **ML Kit** (texto y códigos de barras) procesa la imagen en el dispositivo; pauta+ aplica medidas para limitar telemetría del SDK, pero **no** se garantiza ausencia total de tráfico de red hacia Google sin auditoría de red (véase [ARCHITECTURE.md](ARCHITECTURE.md)). En iOS el mismo flujo usa **Vision** en el dispositivo, sin ese SDK.

En **Privacidad** (primera vez) hay dos interruptores **independientes** entre sí y del consentimiento de datos locales: **Enviar métricas técnicas del escaneo** y **Compartir imágenes de evaluación del escaneo**. En **Ajustes** las mismas finalidades aparecen como **Compartir estadísticas del escaneo** (bloque «Estadísticas del escaneo del envase») y **Enviar fotos de prueba del escaneo** (bloque «Fotos para revisar el escaneo»). En iOS se muestra el de estadísticas y permanece oculto el de fotos de prueba. Por defecto están apagados. Retirar cualquiera de los dos detiene solo ese envío; el catálogo, las pautas, el panel, CIMA, el reconocimiento y los recordatorios siguen igual.

**Métricas técnicas (`scan-telemetry-v2`):** en Android y en iOS, con proyecto PostHog EU configurado y el interruptor activo, la app puede enviar a PostHog el curso **técnico** del escaneo vía `posthog-js`: cierre de sesión, campos del borrador con texto sobre cinco, duraciones, códigos de fallo y, por intento sobre foto, `attemptId` y **medidas numéricas** locales de calidad de imagen. **No se envían fotografías** ni el texto leído, los nombres ni las pautas. GeoIP desactivado en el evento (`$geoip_disable`). Borrar datos locales no borra copias ya recibidas en PostHog.

**Imágenes de evaluación (`scan-evaluation-image-v1`):** canal **distinto** de las métricas. En el **canal público** (`releaseChannel` `production`, `plus.pauta.app`) el cliente **no** envía imágenes, aunque el manifiesto lleve `VITE_SCAN_EVALUATION_IMAGES`. Solo en el **canal interno** de Android (`build:scan-evaluation`, manifiesto `internal_evaluation`, Gradle `PAUTA_INTERNAL_SCAN_EVAL=true`, `applicationId` `.scaneval`; [COMMANDS.md](COMMANDS.md)), con PostHog EU y **ambos** interruptores, Android puede enviar `scan_evaluation_image` (JPEG re-encodada; véase [Escanear el envase](#escanear-el-envase)). iOS no envía esas fotos y Ajustes no muestra ese interruptor. Activar solo métricas **no** sube fotos. Detalle: [THIRD_PARTY.md](THIRD_PARTY.md).

> **Aviso:** pauta+ organiza información personal; no diagnostica ni recomienda tratamientos. Ver [CONSTITUTION.md](CONSTITUTION.md).

## Consultar y registrar tomas

1. En **Hoy**, consulta las tomas por hora. La barra de progreso cuenta realizadas sobre las tomas programadas del día (incluidas futuras); las registradas **a demanda** aparecen en su bloque y no entran en el porcentaje de cumplimiento. Al volver al primer plano se actualizan las tomas del día; si pasó la medianoche mientras veías hoy, muestra el nuevo día. Todas las fechas visibles usan **DD/MM/AA** (por ejemplo, 19/12/26); la cabecera de **Hoy** añade el nombre del día de la semana. La hora real al rectificar un registro usa **DD/MM/AA, HH:mm**. Puedes escribir la fecha o abrir el calendario del campo.
2. **Marcar realizada** o **Marcar omitida**. En **Rectificar registro** puedes cambiar estado u hora real (no futuras). La hora prevista de la pauta no cambia.
3. En **Historial**, filtra por fechas y producto. Los cambios en pautas o productos conservan tomas ya vencidas o marcadas y ajustan las pendientes futuras.
4. Con el intervalo filtrado, **Exportar informe PDF** (máximo **366 días civiles**): generación solo en dispositivo, aviso de datos sanitarios; descarga en navegador o guardar/compartir en Android. Es un **informe legible**, no un volcado SQLite reimportable ni una copia de seguridad restaurable.
5. En **Resumen visual** (misma pestaña Historial), consulta día, semana y mes según las reglas del panel.

## Registrar medicamentos y pautas

1. **Medicación** → alta en catálogo o **Vademécum** → búsqueda CIMA (con red). En Android y en iOS, escaneo de envase desde catálogo o vademécum.
2. **Medicación** → **Pautas** → **Añadir pauta**: producto activo, dosis, unidad y horarios (la app no recomienda dosis).
3. Tipos de pauta visibles en la app: **Crónico** (sin fecha de fin al crear), **temporal**, **dosis única**, **a demanda** y **cíclico**. En pautas recurrentes nuevas, **Crónico** equivale a duración sin final definida; **temporal** exige fecha de fin.
4. Pauta puntual: fecha de la toma. Recurrente con fin: fechas de inicio y finalización, siempre en **DD/MM/AA** con calendario opcional.

Desde **Pautas**: editar, pausar, reanudar y eliminar. En pautas **crónicas** activas, **Finalizar pauta** (menú de cada fila) abre un diálogo con la misma entrada de fecha **DD/MM/AA**, fija el fin y deja de planificar tomas futuras, sin pausar ni borrar el historial. Desactivar un producto deja sus pautas; eliminar el producto elimina sus pautas.

## Escanear el envase

Desde **Medicación** o **Vademécum**, lectura **local** desde **cámara** o **galería**. En Android la hace **Google ML Kit**: **texto** (16.0.1) y, en la misma captura, **códigos de barras** EAN-13 y Data Matrix (17.3.0). En iOS la hace **Vision** (`VNRecognizeTextRequest` y `VNDetectBarcodesRequest`, EAN-13 y Data Matrix) sobre la imagen completa. Revisas el borrador, puedes buscar en CIMA (con red) y confirmas. La fotografía del intento se procesa en el dispositivo y **no** queda en SQLite; los valores del código tampoco se guardan como registro ni se envían a CIMA (solo el CN que confirmes tras revisión entra en la búsqueda). Por defecto la imagen se descarta al reconocer, repetir, cancelar o salir. La **única** salida opcional de píxeles hacia pauta+ es el envío de evaluación a PostHog del build interno de Android. No disponible en navegador. La pauta se crea después en **Pautas**. El contraste en iPhone está pendiente en [validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md).

**Código de barras y código nacional:** si el EAN-13 o el Data Matrix GS1 del envase es válido y encaja en las reglas españolas documentadas, el CN del borrador puede completarse desde el código con prioridad sobre un CN dudoso del OCR. En **Data Matrix**, la app usa solo identificadores de producto (GTIN); **no** conserva lote, caducidad ni número de serie del código.

**Conflicto OCR / código de barras:** si el texto y el código proponen **códigos nacionales distintos** (o varios CN barcode), el campo de código nacional llega vacío y ves los candidatos. **Buscar en CIMA-AEMPS** sigue bloqueado hasta que elijas uno. **Registrar manualmente** sin esa elección no lleva el CN dudoso al alta. Editar el campo a mano no desbloquea CIMA. **Data Matrix en Android:** si el símbolo queda fuera del centro de la foto, el plugin de ML Kit reintenta en recortes sin repetir el OCR sobre ellos. Vision en iOS no recorta por cuadrantes. En iPhone, el 2027-01-02, un Data Matrix NTIN propuso el código nacional y CIMA autocompletó la revisión. La telemetría y la regresión física de Android siguen pendientes. En builds de diagnóstico (`VITE_SCAN_EVALUATION_DIAG=true`, canal distinto de `production`), la revisión muestra banderas locales (detección, GS1, AI 01, AI 712, prefijo NTIN, dígito de control, separador GS y motivo de descarte) sin contenido del código; la APK de producción **no** muestra ese panel. Resultados manuales EAN-13, OCR NTIN y CIMA (2026-12-22): [validation/barcode-scan-matrix.md](validation/barcode-scan-matrix.md).

En **Revisa los datos leídos**, cada campo de texto solo se rellena si el OCR ofrece una evidencia clara. El **código nacional** admite etiquetas habituales (`CN`, `C.N.`, `Código nacional`) en la misma línea o en la siguiente; no se usa el número de **lote** o **caducidad** (aunque vayan en líneas separadas) ni un CN con caracteres ilegibles. Los seis dígitos sueltos en una línea propia pueden rellenar el CN si no hay otra evidencia contradictoria (y si un barcode válido no aporta ya un CN mejor).

La **concentración** del borrador no se toma de cantidades del envase (`20 gotas`, `30 grageas`, `30 comprimidos`); admite formas como `500 mg` o `100 mg/5 ml`.

Tras **Buscar en CIMA**, si la consulta fue por CN y AEMPS devuelve **un solo** resultado, la app puede completar **solo huecos** (datos marcados como CIMA, sin pisar lo que editaste ni el OCR). Si cambias el **código nacional**, se descartan los campos que venían de la búsqueda CIMA anterior antes de una nueva consulta. Si hay varias filas o no hay ficha (suplementos), revisa o **Registrar manualmente**. Siempre confirma fila o alta manual. Evidencia manual: galería **Pautaplus** con medicamentos de prueba (CN incl. formato `NNNNNN:d`, concentración/presentación y CIMA coherentes); **cámara física** y matriz IMG-01…20 completa siguen pendientes; el contraste de suplementos sigue pendiente.

Las **métricas técnicas** de ese flujo (sin fotografías ni texto leído) salen en Android y en iOS con `scan-telemetry-v2` activo y clave y host de PostHog; si no, el escaneo es el mismo.

Para **contrastar calidad de imagen y resultado del OCR**, repite el mismo conjunto de fotos de prueba (ficticias o de caja de medicamento de laboratorio) en el emulador o dispositivo con telemetría activada y revisa en PostHog los eventos `attempt_succeeded` y `attempt_failed` agrupados por `attemptId` y por las puntuaciones de imagen. La app no rechaza fotos por umbral de calidad.

**Evaluación visual del intento (opcional, solo build interno de Android):** no disponible en la APK de tienda ni en iOS. Con `pnpm run android:assemble:scan-evaluation`, PostHog EU, **Compartir estadísticas del escaneo** y **Enviar fotos de prueba del escaneo** activos en Ajustes, la APK interna puede enviar `scan_evaluation_image` (JPEG en `evaluationImageDataUrl`, sin EXIF ni texto leído). En PostHog, filtra por `scan_evaluation_image` y `attemptId`. Visor local: [tools/ocr-viewer/README.md](../tools/ocr-viewer/README.md). Solo fotografías de prueba. Límites: [THIRD_PARTY.md](THIRD_PARTY.md) y [ARCHITECTURE.md](ARCHITECTURE.md).

## Consultar CIMA-AEMPS

1. Pestaña **Vademécum**.
2. Búsqueda (conexión solo aquí; catálogo y panel siguen sin red).
3. Ficha documental oficial; **Añadir al catálogo personal** tras revisar campos.

## Recordatorios en Android

**Ajustes → Recordatorios**: permisos y, si Android lo ofrece, alarmas exactas.

La app programa horarios de pautas activas sin conexión. Aviso genérico «Recordatorio de pauta+»; al tocarlo, abre la toma correspondiente si el consentimiento sigue activo.

**Posponer** (5, 10, 15 o 30 min) desde la notificación o en **Hoy** con **Posponer aviso**: no cambia la hora prevista de la pauta. En navegador no hay avisos nativos.

## Probar recordatorios en el emulador

1. Consentimiento y permisos en **Ajustes → Recordatorios**.
2. Modo avión en el emulador; pauta puntual unos minutos después.
3. App en segundo plano; comprobar aviso y apertura de la toma.

## Probar tipos de pauta sin red (emulador Android)

La suite automatizada cubre migración, SQL.js y reconciliación en código; en dispositivo o emulador confirma lo siguiente **con modo avión** tras instalar un build actualizado:

1. Abrir la app (migración local si la base ya existía).
2. En **Hoy**, registrar una toma **a demanda** y comprobar que persiste al cerrar y reabrir.
3. Crear o editar una pauta **cíclica** y una **crónica**; en la crónica usar **Finalizar pauta** y comprobar que no quedan avisos fuera del periodo.
4. Pasar la app a segundo plano y volver al primer plano: tomas y avisos deben reconciliarse sin conexión.

## Notificación de prueba

El diálogo de permiso de notificación solo sale desde **Ajustes**, con `requestPermission`. Alta y edición reconcilian sin pedirlo.

## Stack (resumen)

Capacitor, React, TypeScript, Vite, Tailwind + daisyUI (tema `pauta`), Zustand, SQLite nativo / SQL.js, ML Kit en Android y Vision en iOS para el envase, API CIMA-AEMPS, `posthog-js` opcional para métricas del escaneo, Vitest. Detalle: [ARCHITECTURE.md](ARCHITECTURE.md) y [STYLE.md](STYLE.md).