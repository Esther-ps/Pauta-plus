<!-- setup-compliance sha256=980deca8258365248876cad82fd77ad697923eaea5b6f84da45a620e0fbc8f8b -->
# Threat model

Fecha: 2026-12-14.

## Activos

| Activo | Dónde está | Por qué importa |
| --- | --- | --- |
| Base SQLite de medicación y tomas | Dispositivo Android y, en iOS, `Library/CapacitorDatabase` (fuera de la copia automática; sin SQLCipher) | Datos de salud y rutinas personales |
| Imagen temporal del envase | Memoria del dispositivo durante escaneo | Puede contener nombres comerciales y dosificación |
| Lecturas de código de barras | Memoria durante el intento de escaneo | Puede incluir GTIN y, en el dispositivo, AIs GS1 descartados antes de persistir (lote, caducidad, serie) |
| Credenciales de desarrollo (`FORGE_TOKEN`, etc.) | `.env` local (gitignore) | Acceso al forge y servicios de agentes |
| Código y artefactos de build | Repositorio y CI | Integridad del producto |
| Consultas CIMA-AEMPS | Red HTTPS | Términos de búsqueda e IP visibles para el operador del servicio |
| Observaciones técnicas del escaneo | Red HTTPS hacia PostHog, si hay consentimiento y proyecto configurado | Payload acotado; un fallo de filtrado podría ampliar el dato que sale del dispositivo |
| JPEG de evaluación del intento (`scan_evaluation_image`) | PostHog EU, cola `/batch/` separada, solo build interno de Android | Puede mostrar el envase; requiere doble consentimiento y ese build. iOS no envía la imagen |

Fuente: docs/CONSTITUTION.md; docs/ARCHITECTURE.md; README.md

## Actores

| Actor | Acceso | Motivación |
| --- | --- | --- |
| Usuario legítimo | App en su dispositivo | Gestionar medicación |
| Atacante con acceso físico al móvil | SO / almacenamiento | Lectura o extracción de datos |
| Proveedor CIMA-AEMPS | Tráfico HTTP de búsqueda | Operación del servicio público |
| Google (ML Kit) | Posible telemetría documentada en términos, en Android | Operación del SDK |
| PostHog (región EU) | Métricas del escaneo desde Android e iOS y, en el build interno de Android, imágenes de evaluación | Observabilidad del reconocimiento del envase |

Fuente: docs/CONSTITUTION.md; docs/THIRD_PARTY.md

## Amenazas y mitigaciones

| Id | Amenaza | Activo | Mitigación |
| --- | --- | --- | --- |
| T-01 | Inyección de instrucciones (prompt injection) | Flujos de IA | **No aplica al producto actual:** no hay LLM ni agente conversacional en la app; ML Kit en Android y Vision en iOS leen el envase y no ejecutan instrucciones de usuario como un modelo generativo. La persona revisa el texto extraído (docs/CONSTITUTION.md 7.5). |
| T-02 | Fuga de datos por respuestas de IA | Datos de salud | Sin IA generativa que devuelva texto al usuario; OCR acotado al envase y descartado tras procesamiento. |
| T-03 | Envenenamiento de datos de entrenamiento | Modelo | Sin entrenamiento ni datasets propios; modelo ML Kit empaquetado en APK (tercero). |
| T-04 | Robo o pérdida del dispositivo | SQLite | Almacenamiento local; sin SQLCipher. En Android, backup desactivado. En iOS la base queda fuera de la copia automática. Desinstalar puede borrar la base. No hay copia restaurable. Los registros técnicos siguen sin datos sanitarios innecesarios y sin un registro de accesos. |
| T-05 | Fuga en notificaciones | Pautas / nombres | El aviso de iOS usa el mismo texto genérico que Android. El payload lleva solo el token opaco; la regla de la pauta queda en SQLite del dispositivo. El disparo es local y no consulta CIMA ni PostHog. No añade otro dato de salud. |
| T-06 | Secreto en repositorio | Tokens | `.env` en gitignore; constitución prohíbe commitear credenciales. |
| T-OCR-01 | Reconocimiento incorrecto del medicamento (nombre comercial o principio activo) | Catálogo / pautas | Heurísticas en `buildMedicineBoxLabel` dejan campos en `null` si hay más de un candidato; pantalla «Revisa los datos leídos» con campos editables (`MedicineBoxScanSession`, `scan-content.ts`); búsqueda CIMA exige elegir fila (`SCAN_CIMA_RESULTS_HINT`). **Hueco:** no hay bloqueo automático si la persona guarda sin corregir. |
| T-OCR-02 | Error en la dosis o concentración | Pautas | `resolveMedicineBoxConcentration` delimita unidades (`g` ≠ `gotas`/`grageas`), admite `mg/ml` y excluye cantidad del envase; un solo candidato; editable en revisión. **Hueco:** sin validación clínica de rangos. |
| T-OCR-03 | Imagen de baja calidad (borrosa, reflejos) | OCR | Aviso en UI (`SCAN_INTRO_LIMITATIONS`); `scanTextMissing` si no hay líneas; repetir foto. Métricas técnicas locales (nitidez, luminosidad, contraste, sobreexposición) opcionales en PostHog con consentimiento `scan-telemetry-v2` para correlacionar con fallos; estado `unavailable` si la medición falla; **sin bloqueo** automático por umbral hasta validación. |
| T-OCR-04 | Identificación errónea del producto (código nacional o presentación) | Alta en catálogo | CN y presentación en `buildMedicineBoxLabel`; CN adicional vía `parse-medicine-box-barcodes` y `merge-medicine-box-label-from-sources` (EAN-13 / Data Matrix GS1, checksum y regla NTIN `847000` / AI `712`). Conflicto OCR vs barcode: aviso y bloqueo de CIMA hasta confirmación explícita de CN (`MedicineBoxScanFlow`). CIMA: procedencia `ocr`/`user`/`cima`/`barcode` en revisión; revierte CIMA al cambiar CN. **Contrastado en físico (2026-12-22):** EAN-13 NTIN, OCR NTIN impreso, CIMA por CN/nombre (matriz BC-MAN-*). **Contrastado en iPhone (2027-01-02):** Data Matrix NTIN propone el CN tras sumar la ponderación 27 del prefijo `847000` al dígito de control; CIMA consulta y autocompleta. **Pendiente:** decodificación directa Data Matrix en Android; GTIN comercial sin NTIN ni AI 712 (Nomenclátor); telemetría del escaneo en iPhone; suplementos. |
| T-BARCODE-01 | Tratamiento indebido de payload GS1 (lote, serie) o CN erróneo desde barcode | Alta en catálogo / privacidad | Dominio ignora AIs `10`/`17`/`21` para salida; no persiste cadena cruda; telemetría sin valores de código. **Hueco:** mapeo GTIN→CN solo con reglas cerradas; GTIN válido sin regla deja CN vacío. |
| T-07 | Inclusión de datos de salud o de texto OCR en la telemetría del escaneo | Observaciones hacia PostHog | Consentimiento `scan-telemetry-v2` desactivado por defecto e independiente de `privacy-v2`; validación de dominio y `before_send` con lista cerrada de propiedades; sin texto OCR, nombres ni pautas. Langfuse no recibe el OCR. **Hueco:** las copias ya recibidas en PostHog sobreviven al borrado local; el acuerdo de encargado queda pendiente antes de usuarios reales. |
| T-08 | Fuga de imagen identificable del envase en evaluación visual | JPEG hacia PostHog | Consentimiento `scan-evaluation-image-v1` separado; exige además `scan-telemetry-v2` y flag de build; **canal público** (`VITE_APP_RELEASE_CHANNEL` por defecto `production`) bloquea el envío en cualquier `vite build` de release; compilación interna explícita (`build:scan-evaluation`, `applicationIdSuffix` `.scaneval`); re-encodado y topes en dominio (`EVALUATION_IMAGE_*`); UI advierte fotos de prueba sin datos personales; retirada vacía cola en memoria. **Hueco:** en builds internos la persona puede activar el envío con una foto real; eventos ya recibidos no se borran al retirar consentimiento; supresión en PostHog depende del operador del proyecto. |

Fuente: docs/CONSTITUTION.md (7.5); docs/THIRD_PARTY.md; `src/domain/scan/build-medicine-box-label.ts`; `src/domain/scan/parse-medicine-box-barcodes.ts`; `src/domain/scan/merge-medicine-box-label-from-sources.ts`; `src/presentation/scan/scan-content.ts`; `src/presentation/scan/MedicineBoxScanSession.tsx`

## Guardrails de escaneo (reconocimiento on-device)

Constantes en `src/domain/scan/medicine-box-ocr-guardrails.ts`; aplicación en dominio (`normalizeMedicineBoxOcrText`, `buildMedicineBoxLabel`), adaptador (`create-medicine-box-image-adapter.ts`), cámara Capacitor y los plugins `MedicineBoxRecognizerPlugin` de Android y de iOS.

| Control | Límite / comportamiento | Motivo |
| --- | --- | --- |
| Texto OCR | Máx. 32 768 caracteres, 400 líneas, 512 caracteres por línea; sin caracteres de control salvo salto de línea | Evitar consumo de memoria y entradas anómalas; el texto no se ejecuta como instrucciones (no hay LLM) |
| Reconocimientos simultáneos | Uno en vuelo por adaptador y por plugin nativo (`scan.busy`) | Evitar saturar el reconocimiento (ML Kit en Android y Vision en iOS) |
| Tiempo de OCR | 45 s (`scan.recognition_timeout`); al vencer, el cliente JS llama a `cancelActiveRecognition` (marca cancelación; el mutex nativo se libera solo cuando el reconocimiento termina) y el adaptador espera el cierre del reconocimiento en curso antes de admitir otro | Evitar bloqueos indefinidos y solapamiento de reconocimientos |
| Intentos por sesión | 30 (`scan.attempts_exceeded`) en `MedicineBoxScanSession` | Limitar reintentos en un mismo flujo |
| Captura | Calidad 85, lado largo máx. 1920 px, `correctOrientation: true` vía `@capacitor/camera` | Reducir tamaño y corregir orientación antes del reconocimiento |
| Fichero imagen (Android e iOS) | Máx. 12 MiB y 4096 px por lado (`scan.image_too_large`) | Rechazar entradas desproporcionadas antes del reconocimiento |
| Supervisión humana | Pantalla de revisión editable; heurísticas conservadoras en `buildMedicineBoxLabel` | Mitigar errores de OCR (T-OCR-01–04) |
| Código nacional / CIMA en revisión | CN etiquetado; concentración delimitada en módulo aparte; CIMA `cn` único vía `medicine-box-review-state` sin mezclar medicamentos; conflicto OCR/barcode bloquea CIMA hasta edición del CN | T-OCR-02, T-OCR-04, T-BARCODE-01 |
| Códigos de barras | Formatos acotados (EAN-13, Data Matrix); fallo de barcode no aborta OCR; mutex de reconocimiento compartido con OCR | T-BARCODE-01 |

Los textos con apariencia de «instrucciones» (p. ej. prompt injection) se tratan como texto plano del envase; no hay modelo generativo que las interprete (T-01).

Pruebas automatizadas: `extract-medicine-box-concentration.test.ts`, `build-medicine-box-label.test.ts`, `parse-medicine-box-barcodes.test.ts`, `merge-medicine-box-label-from-sources.test.ts`, `validate-ean-13-check-digit.test.ts`, `medicine-box-review-state.test.ts`, `build-cima-search-from-label.test.ts`, `enrich-label-from-cima-page.test.ts`, `medicine-box-ocr-guardrails.test.ts`, calidad de imagen, adaptador y telemetría de escaneo. Matriz manual de dominio y de Android: [validation/barcode-scan-matrix.md](validation/barcode-scan-matrix.md). Contraste de iPhone, con filas pendientes: [validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md).

> **Hueco:** cifrado SQLCipher o bloqueo biométrico de app si un despliegue con usuarios reales lo exige.

## Riesgo residual

Telemetría ML Kit/Google no verificada con captura de tráfico en este repo; dependencia de seguridad del dispositivo y del usuario; CIMA registra búsquedas según sus políticas. PostHog puede conservar eventos ya aceptados y metadatos de conexión aunque el proyecto tenga «Discard client IP data»; esa opción no acredita anonimización completa. La orientación preventiva (CL-01) está en `docs/CONSTITUTION.md`.

No hay auditoría de accesos a la medicación, las pautas ni el historial. El riesgo residual es no poder reconstruir una consulta o una extracción local solo con lo que guarda el cliente, en Android y en iOS. Hay que evaluar esa carencia antes de una distribución con usuarios reales. DP-12 no queda cubierto: falta el registro de accesos. La auditoría de accesos y la gestión de incidentes que cubra las dos plataformas quedan para otro cambio.

Fuente: docs/CONSTITUTION.md (reconocimiento del envase)

## Incidentes y brechas

El procedimiento básico, mientras esa evaluación no exista, es este:

1. **Detección.** Quien mantiene el producto, o la persona que usa la app, advierte un acceso no previsto, la pérdida del dispositivo con la base local, un envío fuera de lo descrito (texto leído, código nacional, nombre de medicamento, o una foto desde iOS o desde el canal público) o un fallo que deja la base al alcance de un tercero.
2. **Registro.** Se anota la fecha, qué se observó, qué datos podían estar afectados y la plataforma. Ese apunte no sale de un registro de accesos de la app.
3. **Evaluación.** Se valora si hubo exposición de datos personales, si el riesgo para la persona es alto y si corresponde avisar a la autoridad de control en 72 horas y a la persona afectada cuando el riesgo sea alto (RGPD 33 y 34). Esta ficha no da por hecha esa evaluación.
4. **Gestión.** Se contiene el fallo: retirar el consentimiento afectado, dejar de enviar, corregir el cliente o indicar el borrado local. Se deja constancia de lo hecho y del resultado de la evaluación.

La telemetría sigue sin texto sanitario. El canal de imagen de evaluación no sale desde iOS. Los fallos del reconocimiento siguen en códigos `scan.*`, sin imagen, texto OCR, código nacional ni nombre de medicamento.

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.
