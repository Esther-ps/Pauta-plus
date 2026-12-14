<!-- setup-compliance sha256=980deca8258365248876cad82fd77ad697923eaea5b6f84da45a620e0fbc8f8b -->
# Threat model

Fecha: 2026-12-14.

## Activos

| Activo | Dónde está | Por qué importa |
| --- | --- | --- |
| Base SQLite de medicación y tomas | Dispositivo (Capacitor / Android) | Datos de salud y rutinas personales |
| Imagen temporal del envase | Memoria del dispositivo durante OCR | Puede contener nombres comerciales y dosificación |
| Credenciales de desarrollo (`FORGE_TOKEN`, etc.) | `.env` local (gitignore) | Acceso al forge y servicios de agentes |
| Código y artefactos de build | Repositorio y CI | Integridad del producto |
| Consultas CIMA-AEMPS | Red HTTPS | Términos de búsqueda e IP visibles para el operador del servicio |

Fuente: docs/CONSTITUTION.md; docs/ARCHITECTURE.md; README.md

## Actores

| Actor | Acceso | Motivación |
| --- | --- | --- |
| Usuario legítimo | App en su dispositivo | Gestionar medicación |
| Atacante con acceso físico al móvil | SO / almacenamiento | Lectura o extracción de datos |
| Proveedor CIMA-AEMPS | Tráfico HTTP de búsqueda | Operación del servicio público |
| Google (ML Kit) | Posible telemetría documentada en términos | Operación del SDK |

Fuente: docs/CONSTITUTION.md; docs/THIRD_PARTY.md

## Amenazas y mitigaciones

| Id | Amenaza | Activo | Mitigación |
| --- | --- | --- | --- |
| T-01 | Inyección de instrucciones (prompt injection) | Flujos de IA | **No aplica al producto actual:** no hay LLM ni agente conversacional en la app; ML Kit realiza OCR, no ejecuta instrucciones de usuario como un modelo generativo. La persona revisa el texto extraído (docs/CONSTITUTION.md 7.5). |
| T-02 | Fuga de datos por respuestas de IA | Datos de salud | Sin IA generativa que devuelva texto al usuario; OCR acotado al envase y descartado tras procesamiento. |
| T-03 | Envenenamiento de datos de entrenamiento | Modelo | Sin entrenamiento ni datasets propios; modelo ML Kit empaquetado en APK (tercero). |
| T-04 | Robo o pérdida del dispositivo | SQLite | Almacenamiento local; sin cifrado de disco documentado como requisito MVP; aviso de desinstalación y backup desactivado en Android. |
| T-05 | Fuga en notificaciones | Pautas / nombres | Diseño mobile first; constitución exige evitar exposición innecesaria en avisos. |
| T-06 | Secreto en repositorio | Tokens | `.env` en gitignore; constitución prohíbe commitear credenciales. |
| T-OCR-01 | Reconocimiento incorrecto del medicamento (nombre comercial o principio activo) | Catálogo / pautas | Heurísticas en `buildMedicineBoxLabel` dejan campos en `null` si hay más de un candidato; pantalla «Revisa los datos leídos» con campos editables (`MedicineBoxScanSession`, `scan-content.ts`); búsqueda CIMA exige elegir fila (`SCAN_CIMA_RESULTS_HINT`). **Hueco:** no hay bloqueo automático si la persona guarda sin corregir. |
| T-OCR-02 | Error en la dosis o concentración | Pautas | `uniqueConcentration` solo rellena si hay una coincidencia única del patrón mg/ml/etc.; concentración editable en revisión. **Hueco:** sin validación clínica de rangos de dosis. |
| T-OCR-03 | Imagen de baja calidad (borrosa, reflejos) | OCR | Aviso en UI (`SCAN_INTRO_LIMITATIONS`); `scanTextMissing` si no hay líneas; repetir foto. **Hueco:** sin métrica de calidad de imagen antes de llamar a ML Kit. |
| T-OCR-04 | Identificación errónea del producto (código nacional o presentación) | Alta en catálogo | Código nacional y presentación solo si hay candidato único; elección manual en CIMA o «Registrar manualmente». **Hueco:** código nacional ambiguo o ausente no impide continuar con otros campos incorrectos. |

Fuente: docs/CONSTITUTION.md (7.5); docs/THIRD_PARTY.md; `src/domain/scan/build-medicine-box-label.ts`; `src/presentation/scan/scan-content.ts`; `src/presentation/scan/MedicineBoxScanSession.tsx`

> **Hueco:** cifrado SQLCipher o bloqueo biométrico de app si el bootcamp o el despliegue lo exigen.

## Riesgo residual

Telemetría ML Kit/Google no verificada con captura de tráfico en este repo; dependencia de seguridad del dispositivo y del usuario; CIMA registra búsquedas según sus políticas.

Fuente: docs/CONSTITUTION.md (reconocimiento del envase)

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.
